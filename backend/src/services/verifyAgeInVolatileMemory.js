const crypto = require('crypto');
const sharp = require('sharp');
const { recognizeDocumentBirthDates } = require('./ageVerificationOcr');
const {
  detectPrimaryFaceInBuffer,
  verifyFacePair,
  assessSequentialLiveness,
  disposeSnapshots,
} = require('./ageVerificationFace');
const {
  normalizeDeclaredBirthDate,
  validateDocumentBirthDatesAgainstDeclared,
  validateAdultIsoDate,
} = require('./ageVerificationDates');
const {
  zeroBuffer,
  zeroBufferList,
  zeroEmbeddingList,
} = require('./ageVerificationZero');

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MIN_DIMENSION = 200;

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

async function assertImageBuffer(buffer, label) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error(`${label} mancante`);
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error(`${label} troppo grande`);
  }
  const meta = await sharp(buffer).metadata();
  if (!meta.width || !meta.height) {
    throw new Error(`${label} non è un'immagine valida`);
  }
  if (meta.width < MIN_DIMENSION || meta.height < MIN_DIMENSION) {
    throw new Error(`${label}: risoluzione troppo bassa`);
  }
}

/**
 * Verifica età in RAM: OCR Tesseract + face embedding Human. Nessun salvataggio biometrico.
 */
async function verifyAgeInVolatileMemory({
  documentBuffer,
  selfieBuffer,
  livenessFrames,
  birthDate,
}) {
  const embeddingsToPurge = [];
  const livenessSnapshots = [];
  let documentFace = null;
  let selfieFace = null;

  try {
    await assertImageBuffer(documentBuffer, 'Documento');
    await assertImageBuffer(selfieBuffer, 'Selfie');

    const declaredAge = parseAgeFromBirthDate(birthDate);
    if (!declaredAge.ok) {
      return {
        success: false,
        error: declaredAge.error,
        code: declaredAge.code || 'UNDERAGE',
      };
    }

    if (!Array.isArray(livenessFrames) || livenessFrames.length < 2) {
      return {
        success: false,
        error: 'Servono almeno due frame per il controllo dal vivo',
        code: 'LIVENESS_FRAMES',
      };
    }

    for (const frame of livenessFrames.slice(0, 5)) {
      await assertImageBuffer(frame, 'Frame liveness');
    }

    const documentBirthDates = await recognizeDocumentBirthDates(documentBuffer);
    const birthMatch = validateDocumentBirthDatesAgainstDeclared(
      documentBirthDates,
      birthDate
    );
    if (!birthMatch.ok) {
      return {
        success: false,
        error: birthMatch.error,
        code: birthMatch.code,
      };
    }

    documentFace = await detectPrimaryFaceInBuffer(documentBuffer, 'Documento');
    if (!documentFace.ok) {
      return {
        success: false,
        error: documentFace.error,
        code: documentFace.code,
      };
    }
    embeddingsToPurge.push(documentFace.snapshot.embedding);

    selfieFace = await detectPrimaryFaceInBuffer(selfieBuffer, 'Selfie');
    if (!selfieFace.ok) {
      return {
        success: false,
        error: selfieFace.error,
        code: selfieFace.code,
      };
    }
    embeddingsToPurge.push(selfieFace.snapshot.embedding);

    const facePair = verifyFacePair(documentFace.snapshot, selfieFace.snapshot);
    if (!facePair.ok) {
      return {
        success: false,
        error: facePair.error,
        code: facePair.code,
      };
    }

    for (const frame of livenessFrames.slice(0, 5)) {
      // eslint-disable-next-line no-await-in-loop
      const detected = await detectPrimaryFaceInBuffer(frame, 'Frame liveness');
      if (!detected.ok) {
        return {
          success: false,
          error: detected.error,
          code: detected.code,
        };
      }
      embeddingsToPurge.push(detected.snapshot.embedding);
      livenessSnapshots.push(detected.snapshot);
    }

    for (const snapshot of livenessSnapshots) {
      const liveMatch = verifyFacePair(selfieFace.snapshot, snapshot);
      if (!liveMatch.ok) {
        return {
          success: false,
          error: 'Il volto nei frame dal vivo non corrisponde al selfie',
          code: 'LIVENESS_FACE_MISMATCH',
        };
      }
    }

    const liveness = assessSequentialLiveness(livenessSnapshots);
    if (!liveness.ok) {
      return {
        success: false,
        error: liveness.error,
        code: liveness.code,
      };
    }

    const refHash = crypto
      .createHash('sha256')
      .update(
        `findmiss-age-v2:${Date.now()}:${crypto.randomBytes(16).toString('hex')}`
      )
      .digest('hex');

    return {
      success: true,
      verifiedAt: new Date(),
      ageVerificationRefHash: refHash,
    };
  } finally {
    zeroBuffer(documentBuffer);
    zeroBuffer(selfieBuffer);
    zeroBufferList(livenessFrames);
    disposeSnapshots(livenessSnapshots);
    if (documentFace?.snapshot?.embedding) {
      embeddingsToPurge.push(documentFace.snapshot.embedding);
    }
    if (selfieFace?.snapshot?.embedding) {
      embeddingsToPurge.push(selfieFace.snapshot.embedding);
    }
    zeroEmbeddingList(embeddingsToPurge);
    documentFace = null;
    selfieFace = null;
    livenessSnapshots.length = 0;
  }
}

module.exports = {
  verifyAgeInVolatileMemory,
  parseAgeFromBirthDate,
};