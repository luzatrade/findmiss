const crypto = require('crypto');
const sharp = require('sharp');
const { getAgeVerificationConfig } = require('../config/ageVerification');
const { analyzeDocument, resolveDocumentType } = require('./ageVerificationDocument');
const {
  detectFaces,
  selectDocumentFace,
  selectLiveFace,
  verifyFacePair,
  frameThumb,
  assessPassiveLiveness,
  releaseSnapshots,
} = require('./ageVerificationFace');
const {
  normalizeDeclaredBirthDate,
  validateAdultIsoDate,
} = require('./ageVerificationDates');
const { zeroBuffer, zeroBufferList } = require('./ageVerificationZero');

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function failure(code, error, step) {
  return { success: false, code, error, step };
}

function parseAgeFromBirthDate(birthDateIso) {
  const iso = normalizeDeclaredBirthDate(birthDateIso);
  if (!iso) {
    return { ok: false, error: 'Data di nascita non valida' };
  }
  const adult = validateAdultIsoDate(iso);
  if (!adult.ok) {
    return { ok: false, error: adult.error, code: adult.code };
  }
  return { ok: true, age: adult.age };
}

async function checkImage(buffer, label, step, minSide) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    return failure('IMAGE_MISSING', `${label} mancante`, step);
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    return failure('IMAGE_TOO_LARGE', `${label} troppo grande`, step);
  }
  let meta;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    return failure('IMAGE_INVALID', `${label} non è un'immagine valida`, step);
  }
  if (!meta.width || !meta.height) {
    return failure('IMAGE_INVALID', `${label} non è un'immagine valida`, step);
  }
  if (Math.max(meta.width, meta.height) < minSide) {
    return failure('IMAGE_LOW_RESOLUTION', `${label}: risoluzione troppo bassa`, step);
  }
  return null;
}

/**
 * Verifica età in RAM: MRZ/OCR (Tesseract). Selfie/liveness Human in pausa (AGE_FACIAL_CONTROL_ENABLED).
 * Nessun buffer o embedding viene persistito: tutto viene azzerato nel `finally`.
 */
async function verifyAgeInVolatileMemory({
  documentFront,
  documentBuffer,
  documentBack,
  documentType,
  selfieBuffer,
  livenessFrames,
  birthDate,
}) {
  const cfg = getAgeVerificationConfig();
  const snapshots = [];
  const thumbs = [];
  let frontBuffer = documentFront || documentBuffer;
  let backBuffer = documentBack || null;
  let selfie = selfieBuffer;
  let frames = Array.isArray(livenessFrames) ? livenessFrames : null;

  try {
    const type = resolveDocumentType(documentType, Boolean(backBuffer));

    const inputProblem =
      (await checkImage(frontBuffer, type === 'passport' ? 'Pagina dati del passaporto' : 'Fronte del documento', 'front', 400)) ||
      (type === 'id_card' &&
        (await checkImage(backBuffer, 'Retro del documento', 'back', 400)));
    if (inputProblem) return inputProblem;

    if (cfg.facialControlEnabled) {
      const selfieProblem = await checkImage(selfie, 'Selfie', 'selfie', 240);
      if (selfieProblem) return selfieProblem;

      if (!frames || frames.length < 2) {
        return failure('LIVENESS_FRAMES', 'Servono almeno due frame per il controllo dal vivo', 'selfie');
      }
      frames = frames.slice(0, cfg.livenessMaxFrames);
      for (const frame of frames) {
        // eslint-disable-next-line no-await-in-loop
        const frameProblem = await checkImage(frame, 'Frame liveness', 'selfie', 160);
        if (frameProblem) return frameProblem;
      }
    }

    const document = await analyzeDocument({
      frontBuffer,
      backBuffer,
      documentType: type,
      declaredBirthDate: birthDate,
    });
    if (!document.ok) return failure(document.code, document.error, document.step);

    if (!cfg.facialControlEnabled) {
      const refHash = crypto
        .createHash('sha256')
        .update(`findmiss-age-v4-doc:${Date.now()}:${crypto.randomBytes(16).toString('hex')}`)
        .digest('hex');
      return {
        success: true,
        verifiedAt: new Date(),
        ageVerificationRefHash: refHash,
        documentType: type,
        birthDateSource: document.source,
      };
    }

    let documentFaceSnapshot = null;
    if (cfg.documentFaceMatchEnabled) {
      const documentFaces = await detectFaces(frontBuffer, { description: true });
      snapshots.push(...documentFaces.faces);
      const documentFace = selectDocumentFace(documentFaces.faces, 'Documento');
      if (!documentFace.ok) return failure(documentFace.code, documentFace.error, 'front');
      documentFaceSnapshot = documentFace.snapshot;
    }

    const selfieFaces = await detectFaces(selfie, { description: true, antispoof: true, maxSide: 720 });
    snapshots.push(...selfieFaces.faces);
    const selfieFace = selectLiveFace(selfieFaces.faces, 'Selfie');
    if (!selfieFace.ok) return failure(selfieFace.code, selfieFace.error, 'selfie');

    if (cfg.documentFaceMatchEnabled) {
      const pair = verifyFacePair(documentFaceSnapshot, selfieFace.snapshot);
      if (!pair.ok) return failure(pair.code, pair.error, 'selfie');
    }

    for (const frame of frames) {
      // eslint-disable-next-line no-await-in-loop
      thumbs.push(await frameThumb(frame));
    }

    const staticCheck = assessPassiveLiveness({ thumbs, snapshots: [] });
    if (!staticCheck.ok) return failure(staticCheck.code, staticCheck.error, 'selfie');

    const lastIndex = frames.length - 1;
    const middleIndex = Math.floor(frames.length / 2);
    const liveSnapshots = [selfieFace.snapshot];
    for (let i = 0; i < frames.length; i += 1) {
      const needsEmbedding = i === 0 || i === lastIndex;
      // eslint-disable-next-line no-await-in-loop
      const detected = await detectFaces(frames[i], {
        description: needsEmbedding,
        antispoof: i === middleIndex,
        maxSide: 480,
      });
      snapshots.push(...detected.faces);
      const liveFace = selectLiveFace(detected.faces, 'Frame liveness', {
        requireEmbedding: needsEmbedding,
      });
      if (!liveFace.ok) return failure(liveFace.code, liveFace.error, 'selfie');
      liveSnapshots.push(liveFace.snapshot);
      if (needsEmbedding) {
        const sameSubject = verifyFacePair(selfieFace.snapshot, liveFace.snapshot);
        if (!sameSubject.ok) {
          return failure(
            'LIVENESS_FACE_MISMATCH',
            'Il volto nei frame dal vivo non corrisponde al selfie',
            'selfie'
          );
        }
      }
    }

    const liveness = assessPassiveLiveness({ thumbs, snapshots: liveSnapshots });
    if (!liveness.ok) return failure(liveness.code, liveness.error, 'selfie');

    const refHash = crypto
      .createHash('sha256')
      .update(`findmiss-age-v3:${Date.now()}:${crypto.randomBytes(16).toString('hex')}`)
      .digest('hex');

    return {
      success: true,
      verifiedAt: new Date(),
      ageVerificationRefHash: refHash,
      documentType: type,
      birthDateSource: document.source,
    };
  } finally {
    zeroBuffer(frontBuffer);
    zeroBuffer(backBuffer);
    zeroBuffer(selfie);
    zeroBufferList(frames);
    zeroBufferList(livenessFrames);
    zeroBufferList(thumbs);
    releaseSnapshots(snapshots);
    snapshots.length = 0;
    frontBuffer = null;
    backBuffer = null;
    selfie = null;
    frames = null;
  }
}

module.exports = {
  verifyAgeInVolatileMemory,
  parseAgeFromBirthDate,
};