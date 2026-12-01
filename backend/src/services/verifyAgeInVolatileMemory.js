const crypto = require('crypto');
const sharp = require('sharp');

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MIN_DIMENSION = 200;
const LIVENESS_MIN_MEAN_DIFF = 6;
const FACE_SIMILARITY_MIN = 0.62;

async function toGrayscaleThumb(buffer) {
  return sharp(buffer)
    .rotate()
    .resize(48, 48, { fit: 'cover' })
    .grayscale()
    .raw()
    .toBuffer();
}

function meanAbsoluteDiff(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function parseAgeFromBirthDate(birthDateIso) {
  const d = new Date(String(birthDateIso));
  if (Number.isNaN(d.getTime())) {
    return { ok: false, error: 'Data di nascita non valida' };
  }
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  if (age < 18) {
    return { ok: false, error: 'Devi avere almeno 18 anni per usare Findmiss' };
  }
  if (age > 120) {
    return { ok: false, error: 'Data di nascita non plausibile' };
  }
  return { ok: true, age };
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
 * Elabora esclusivamente in RAM. I buffer vengono azzerati nel finally del chiamante.
 */
async function verifyAgeInVolatileMemory({
  documentBuffer,
  selfieBuffer,
  livenessFrames,
  birthDate,
}) {
  let docThumb = null;
  let selfieThumb = null;
  const livenessThumbs = [];

  try {
    await assertImageBuffer(documentBuffer, 'Documento');
    await assertImageBuffer(selfieBuffer, 'Selfie');

    const birth = parseAgeFromBirthDate(birthDate);
    if (!birth.ok) {
      return { success: false, error: birth.error, code: 'UNDERAGE' };
    }

    if (!Array.isArray(livenessFrames) || livenessFrames.length < 2) {
      return {
        success: false,
        error: 'Servono almeno due frame per il controllo dal vivo',
        code: 'LIVENESS_FRAMES',
      };
    }

    docThumb = await toGrayscaleThumb(documentBuffer);
    selfieThumb = await toGrayscaleThumb(selfieBuffer);

    const similarity = cosineSimilarity(docThumb, selfieThumb);
    if (similarity < FACE_SIMILARITY_MIN) {
      return {
        success: false,
        error: 'Il volto sul documento e nel selfie non risultano sufficientemente corrispondenti',
        code: 'FACE_MISMATCH',
      };
    }

    for (const frame of livenessFrames.slice(0, 5)) {
      await assertImageBuffer(frame, 'Frame liveness');
      // eslint-disable-next-line no-await-in-loop
      livenessThumbs.push(await toGrayscaleThumb(frame));
    }

    let maxDiff = 0;
    for (let i = 1; i < livenessThumbs.length; i += 1) {
      const diff = meanAbsoluteDiff(livenessThumbs[i - 1], livenessThumbs[i]);
      if (diff > maxDiff) maxDiff = diff;
    }

    if (maxDiff < LIVENESS_MIN_MEAN_DIFF) {
      return {
        success: false,
        error: 'Controllo dal vivo non superato: movimento insufficiente',
        code: 'LIVENESS_FAILED',
      };
    }

    const refHash = crypto
      .createHash('sha256')
      .update(
        `findmiss-age-v1:${Date.now()}:${crypto.randomBytes(16).toString('hex')}`
      )
      .digest('hex');

    return {
      success: true,
      verifiedAt: new Date(),
      ageVerificationRefHash: refHash,
    };
  } finally {
    documentBuffer = null;
    selfieBuffer = null;
    if (Array.isArray(livenessFrames)) {
      for (let i = 0; i < livenessFrames.length; i += 1) {
        livenessFrames[i] = null;
      }
    }
    livenessFrames = null;
    docThumb = null;
    selfieThumb = null;
    for (let i = 0; i < livenessThumbs.length; i += 1) {
      livenessThumbs[i] = null;
    }
  }
}

module.exports = {
  verifyAgeInVolatileMemory,
  parseAgeFromBirthDate,
};