const sharp = require('sharp');
const { Human, match } = require('@vladmandic/human');
const { getAgeVerificationConfig } = require('../config/ageVerification');
const {
  zeroUint8Array,
  zeroEmbedding,
  zeroEmbeddingList,
} = require('./ageVerificationZero');

const DOCUMENT_MAX_SIDE = 1280;
const THUMB_SIZE = 32;

let humanPromise = null;

function buildHumanConfig(cfg) {
  return {
    backend: 'tensorflow',
    modelBasePath: `file://${cfg.humanModelsPath}/`,
    debug: false,
    cacheSensitivity: 0,
    filter: { enabled: false },
    face: {
      enabled: true,
      detector: { enabled: true, rotation: false, maxDetected: 4 },
      mesh: { enabled: false },
      description: { enabled: true },
      antispoof: { enabled: cfg.antispoofEnabled },
      liveness: { enabled: cfg.antispoofEnabled },
      iris: { enabled: false },
      emotion: { enabled: false },
    },
    body: { enabled: false },
    hand: { enabled: false },
    object: { enabled: false },
    gesture: { enabled: false },
    segmentation: { enabled: false },
  };
}

async function getHuman() {
  if (!humanPromise) {
    const cfg = getAgeVerificationConfig();
    humanPromise = (async () => {
      const human = new Human(buildHumanConfig(cfg));
      await human.tf.ready();
      await human.load();
      return human;
    })().catch((error) => {
      humanPromise = null;
      throw error;
    });
  }
  return humanPromise;
}

/** Decodifica in RAM (sharp raw RGB) senza file temporanei. */
async function decodeRgb(imageBuffer, maxSide) {
  const { data, info } = await sharp(imageBuffer)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = new Uint8Array(data);
  data.fill(0);
  return { data: pixels, width: info.width, height: info.height };
}

function toSnapshot(face, frame) {
  const box = face?.box;
  if (!box || box.length < 4) return null;
  const source = face.embedding || face.descriptor || null;
  return {
    embedding: source && source.length ? new Float32Array(source) : null,
    box: [box[0], box[1], box[2], box[3]],
    quality: face.boxScore || face.score || face.faceScore || 0,
    areaRatio: (box[2] * box[3]) / Math.max(1, frame.width * frame.height),
    real: typeof face.real === 'number' ? face.real : null,
    live: typeof face.live === 'number' ? face.live : null,
  };
}

/**
 * Rileva tutti i volti di un buffer immagine. Gli embedding restituiti sono copie in RAM da azzerare dal chiamante.
 * Le opzioni vengono passate esplicitamente a ogni chiamata (Human fonde la config in modo persistente).
 */
async function detectFaces(imageBuffer, { description = true, antispoof = false, maxSide = DOCUMENT_MAX_SIDE } = {}) {
  const cfg = getAgeVerificationConfig();
  const human = await getHuman();
  let rgb = null;
  let tensor = null;
  try {
    rgb = await decodeRgb(imageBuffer, maxSide);
    tensor = human.tf.tensor3d(rgb.data, [rgb.height, rgb.width, 3], 'int32');
    const result = await human.detect(tensor, {
      face: {
        detector: { enabled: true },
        mesh: { enabled: false },
        description: { enabled: description },
        antispoof: { enabled: cfg.antispoofEnabled && antispoof },
        liveness: { enabled: cfg.antispoofEnabled && antispoof },
      },
    });
    const faces = (result?.face || []).map((face) => toSnapshot(face, rgb)).filter(Boolean);
    return { faces, width: rgb.width, height: rgb.height };
  } finally {
    zeroUint8Array(rgb?.data);
    rgb = null;
    if (tensor) {
      tensor.dispose();
      tensor = null;
    }
  }
}

function releaseSnapshots(snapshots) {
  if (!Array.isArray(snapshots)) return;
  zeroEmbeddingList(snapshots.map((snapshot) => snapshot?.embedding).filter(Boolean));
}

/** Foto del titolare sul documento: sceglie il volto dominante ignorando il ritratto fantasma/ologramma. */
function selectDocumentFace(faces, label = 'Documento') {
  const cfg = getAgeVerificationConfig();
  if (!faces.length) {
    return { ok: false, code: 'NO_FACE', error: `${label}: nessun volto rilevato` };
  }
  const sorted = [...faces].sort((a, b) => b.areaRatio - a.areaRatio);
  const [primary, secondary] = sorted;
  if (secondary && primary.areaRatio < cfg.dominantFaceRatio * secondary.areaRatio) {
    return { ok: false, code: 'MULTIPLE_FACES', error: `${label}: più volti rilevati` };
  }
  if (!primary.embedding) {
    return {
      ok: false,
      code: 'NO_EMBEDDING',
      error: `${label}: impossibile calcolare il descrittore facciale`,
    };
  }
  if (primary.quality < cfg.faceQualityMin) {
    return { ok: false, code: 'LOW_FACE_QUALITY', error: `${label}: volto insufficientemente nitido` };
  }
  return { ok: true, snapshot: primary };
}

/** Selfie / frame dal vivo: esattamente un volto, grande abbastanza e nitido. */
function selectLiveFace(faces, label = 'Selfie', { requireEmbedding = true } = {}) {
  const cfg = getAgeVerificationConfig();
  if (!faces.length) {
    return { ok: false, code: 'NO_FACE', error: `${label}: nessun volto rilevato` };
  }
  if (faces.length > 1) {
    return { ok: false, code: 'MULTIPLE_FACES', error: `${label}: più volti rilevati` };
  }
  const [face] = faces;
  if (face.areaRatio < 0.06) {
    return { ok: false, code: 'FACE_TOO_SMALL', error: `${label}: avvicinati alla fotocamera` };
  }
  if (face.quality < cfg.faceQualityMin) {
    return { ok: false, code: 'LOW_FACE_QUALITY', error: `${label}: volto insufficientemente nitido` };
  }
  if (requireEmbedding && !face.embedding) {
    return {
      ok: false,
      code: 'NO_EMBEDDING',
      error: `${label}: impossibile calcolare il descrittore facciale`,
    };
  }
  return { ok: true, snapshot: face };
}

function compareFaceEmbeddings(embeddingA, embeddingB) {
  if (!embeddingA || !embeddingB) return 0;
  try {
    return match.similarity(embeddingA, embeddingB);
  } catch {
    return 0;
  }
}

function verifyFacePair(docSnapshot, liveSnapshot) {
  const { faceSimilarityMin } = getAgeVerificationConfig();
  const similarity = compareFaceEmbeddings(docSnapshot.embedding, liveSnapshot.embedding);
  if (similarity < faceSimilarityMin) {
    return {
      ok: false,
      code: 'FACE_MISMATCH',
      error: 'Il volto sul documento e nel selfie non risultano sufficientemente corrispondenti',
      similarity,
    };
  }
  return { ok: true, similarity };
}

/** Miniatura 32x32 in scala di grigi per riconoscere frame identici (replay di un'unica immagine). */
async function frameThumb(imageBuffer) {
  return sharp(imageBuffer)
    .rotate()
    .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover' })
    .greyscale()
    .raw()
    .toBuffer();
}

function meanAbsoluteDiff(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

function average(values) {
  const valid = values.filter((value) => typeof value === 'number');
  if (!valid.length) return null;
  return valid.reduce((acc, value) => acc + value, 0) / valid.length;
}

/**
 * Liveness passiva (restare fermi): rifiuta frame identici e, se i modelli sono attivi,
 * punteggi antispoof/liveness troppo bassi su selfie e frame dal vivo.
 */
function assessPassiveLiveness({ thumbs, snapshots }) {
  const cfg = getAgeVerificationConfig();
  if (!Array.isArray(thumbs) || thumbs.length < 2) {
    return {
      ok: false,
      code: 'LIVENESS_FRAMES',
      error: 'Servono almeno due frame per il controllo dal vivo',
    };
  }

  let maxDiff = 0;
  for (let i = 1; i < thumbs.length; i += 1) {
    maxDiff = Math.max(maxDiff, meanAbsoluteDiff(thumbs[i - 1], thumbs[i]));
  }
  if (maxDiff < cfg.livenessMinFrameDiff) {
    return {
      ok: false,
      code: 'LIVENESS_STATIC_FRAME',
      error: 'Frame dal vivo identici: ripeti lo scatto restando davanti alla fotocamera',
    };
  }

  if (cfg.antispoofEnabled) {
    const real = average(snapshots.map((snapshot) => snapshot.real));
    const live = average(snapshots.map((snapshot) => snapshot.live));
    if ((real !== null && real < cfg.antispoofMin) || (live !== null && live < cfg.livenessModelMin)) {
      return {
        ok: false,
        code: 'LIVENESS_FAILED',
        error: 'Controllo dal vivo non superato: usa il volto reale, non una foto o uno schermo',
      };
    }
  }

  return { ok: true };
}

async function warmUpFace() {
  const human = await getHuman();
  const blank = human.tf.zeros([160, 160, 3], 'int32');
  try {
    await human.detect(blank, {
      face: {
        detector: { enabled: true },
        mesh: { enabled: false },
        description: { enabled: true },
        antispoof: { enabled: getAgeVerificationConfig().antispoofEnabled },
        liveness: { enabled: getAgeVerificationConfig().antispoofEnabled },
      },
    });
  } finally {
    blank.dispose();
  }
}

function isFaceReady() {
  return humanPromise !== null;
}

/** Tensori vivi in memoria: dopo ogni detect deve restare costante (solo pesi dei modelli). */
async function getTensorCount() {
  if (!humanPromise) return 0;
  const human = await humanPromise;
  return human.tf.memory().numTensors;
}

async function shutdownFace() {
  const pending = humanPromise;
  humanPromise = null;
  if (!pending) return;
  try {
    const human = await pending;
    const loaded = human.models?.models || {};
    for (const entry of Object.values(loaded)) {
      const resolved = await Promise.resolve(entry).catch(() => null);
      const model = resolved?.model || resolved;
      if (model && typeof model.dispose === 'function') model.dispose();
    }
    human.models?.reset?.();
  } catch {
    // istanza già rilasciata
  }
}

module.exports = {
  detectFaces,
  selectDocumentFace,
  selectLiveFace,
  verifyFacePair,
  compareFaceEmbeddings,
  frameThumb,
  assessPassiveLiveness,
  releaseSnapshots,
  zeroEmbedding,
  warmUpFace,
  shutdownFace,
  isFaceReady,
  getTensorCount,
};