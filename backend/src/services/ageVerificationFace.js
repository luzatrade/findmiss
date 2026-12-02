const sharp = require('sharp');
const { Human, match } = require('@vladmandic/human');
const { zeroUint8Array, zeroEmbedding, zeroEmbeddingList } = require('./ageVerificationZero');

const FACE_SIMILARITY_MIN = Number(process.env.AGE_FACE_SIMILARITY_THRESHOLD) || 0.55;
const FACE_QUALITY_MIN = Number(process.env.AGE_FACE_QUALITY_MIN) || 0.5;
const LIVENESS_MIN_BOX_SHIFT = Number(process.env.AGE_LIVENESS_MIN_BOX_SHIFT) || 8;
const LIVENESS_MIN_ROTATION_DELTA = Number(process.env.AGE_LIVENESS_MIN_ROTATION_DELTA) || 0.06;
const LIVENESS_MIN_AREA_DELTA = Number(process.env.AGE_LIVENESS_MIN_AREA_DELTA) || 0.04;

let humanInstancePromise = null;

async function getHuman() {
  if (!humanInstancePromise) {
    humanInstancePromise = (async () => {
      const human = new Human({
        modelBasePath: 'https://vladmandic.github.io/human/models/',
        cacheSensitivity: 0,
        face: {
          enabled: true,
          detector: { enabled: true, rotation: false },
          description: { enabled: true },
          mesh: { enabled: true },
          iris: { enabled: false },
          emotion: { enabled: false },
          antispoof: { enabled: false },
        },
        body: { enabled: false },
        hand: { enabled: false },
        object: { enabled: false },
        gesture: { enabled: false },
      });
      await human.tf.ready();
      return human;
    })();
  }
  return humanInstancePromise;
}

async function decodeRgbFromBuffer(imageBuffer) {
  const { data, info } = await sharp(imageBuffer)
    .rotate()
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data: new Uint8Array(data),
    width: info.width,
    height: info.height,
  };
}

function pickPrimaryFace(faces) {
  if (!Array.isArray(faces) || faces.length === 0) return null;
  return [...faces].sort((a, b) => (b.faceScore || b.score || 0) - (a.faceScore || a.score || 0))[0];
}

function faceQuality(face) {
  return face?.faceScore ?? face?.score ?? face?.boxScore ?? 0;
}

function extractFaceSnapshot(face) {
  const box = face?.box;
  if (!box || box.length < 4) return null;
  const rotation = face?.rotation?.angle
    ? { ...face.rotation.angle }
  : {
      yaw: face?.rotation?.yaw ?? 0,
      pitch: face?.rotation?.pitch ?? 0,
      roll: face?.rotation?.roll ?? 0,
    };
  const embeddingSource =
    face?.embedding || face?.descriptor || face?.tensor || null;
  const embedding = embeddingSource
    ? new Float32Array(embeddingSource)
    : null;
  return {
    embedding,
    box: [box[0], box[1], box[2], box[3]],
    rotation,
    quality: faceQuality(face),
    area: Math.max(1, box[2] * box[3]),
  };
}

/**
 * Rileva esattamente un volto nitido. L'embedding restituito è una copia in RAM.
 */
async function detectPrimaryFaceInBuffer(imageBuffer, label) {
  const human = await getHuman();
  let rgb = null;
  let tensor = null;
  try {
    rgb = await decodeRgbFromBuffer(imageBuffer);
    tensor = human.tf.tensor3d(rgb.data, [rgb.height, rgb.width, 3]);
    const result = await human.detect(tensor, { face: { description: true, mesh: true } });
    const faces = result?.face || [];
    if (faces.length === 0) {
      return {
        ok: false,
        code: 'NO_FACE',
        error: `${label}: nessun volto rilevato`,
      };
    }
    if (faces.length > 1) {
      return {
        ok: false,
        code: 'MULTIPLE_FACES',
        error: `${label}: più volti rilevati`,
      };
    }
    const primary = pickPrimaryFace(faces);
    const snapshot = extractFaceSnapshot(primary);
    if (!snapshot?.embedding) {
      return {
        ok: false,
        code: 'NO_EMBEDDING',
        error: `${label}: impossibile calcolare il descrittore facciale`,
      };
    }
    if (snapshot.quality < FACE_QUALITY_MIN) {
      zeroEmbedding(snapshot.embedding);
      return {
        ok: false,
        code: 'LOW_FACE_QUALITY',
        error: `${label}: volto insufficientemente nitido`,
      };
    }
    return { ok: true, snapshot };
  } finally {
    zeroUint8Array(rgb?.data);
    rgb = null;
    if (tensor) {
      tensor.dispose();
      tensor = null;
    }
  }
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
  const similarity = compareFaceEmbeddings(
    docSnapshot.embedding,
    liveSnapshot.embedding
  );
  if (similarity < FACE_SIMILARITY_MIN) {
    return {
      ok: false,
      code: 'FACE_MISMATCH',
      error:
        'Il volto sul documento e nel selfie non risultano sufficientemente corrispondenti',
      similarity,
    };
  }
  return { ok: true, similarity };
}

function boxCenter(box) {
  return { x: box[0] + box[2] / 2, y: box[1] + box[3] / 2 };
}

function rotationMagnitude(rot) {
  if (!rot) return 0;
  const yaw = Math.abs(rot.yaw || 0);
  const pitch = Math.abs(rot.pitch || 0);
  const roll = Math.abs(rot.roll || 0);
  return yaw + pitch + roll;
}

/**
 * Liveness: movimento reale tra frame (box, area, rotazione); rifiuta copie statiche identiche.
 */
function assessSequentialLiveness(snapshots) {
  if (!Array.isArray(snapshots) || snapshots.length < 2) {
    return {
      ok: false,
      code: 'LIVENESS_FRAMES',
      error: 'Servono almeno due frame per il controllo dal vivo',
    };
  }

  let maxCenterShift = 0;
  let maxRotationDelta = 0;
  let maxAreaRelativeDelta = 0;

  for (let i = 1; i < snapshots.length; i += 1) {
    const prev = snapshots[i - 1];
    const curr = snapshots[i];
    const c0 = boxCenter(prev.box);
    const c1 = boxCenter(curr.box);
    const shift = Math.hypot(c1.x - c0.x, c1.y - c0.y);
    maxCenterShift = Math.max(maxCenterShift, shift);

    const rotDelta = Math.abs(rotationMagnitude(curr.rotation) - rotationMagnitude(prev.rotation));
    maxRotationDelta = Math.max(maxRotationDelta, rotDelta);

    const areaDelta = Math.abs(curr.area - prev.area) / Math.max(prev.area, 1);
    maxAreaRelativeDelta = Math.max(maxAreaRelativeDelta, areaDelta);

    const sameBox =
      shift < 0.5 &&
      areaDelta < 0.005 &&
      rotDelta < 0.005 &&
      compareFaceEmbeddings(prev.embedding, curr.embedding) > 0.995;

    if (sameBox) {
      return {
        ok: false,
        code: 'LIVENESS_STATIC_FRAME',
        error: 'Frame dal vivo identici o statici: movimento naturale non rilevato',
      };
    }
  }

  const moved =
    maxCenterShift >= LIVENESS_MIN_BOX_SHIFT ||
    maxRotationDelta >= LIVENESS_MIN_ROTATION_DELTA ||
    maxAreaRelativeDelta >= LIVENESS_MIN_AREA_DELTA;

  if (!moved) {
    return {
      ok: false,
      code: 'LIVENESS_FAILED',
      error: 'Controllo dal vivo non superato: movimento del volto insufficiente',
    };
  }

  return { ok: true };
}

function disposeSnapshots(snapshots) {
  if (!Array.isArray(snapshots)) return;
  const embeddings = snapshots.map((s) => s?.embedding).filter(Boolean);
  zeroEmbeddingList(embeddings);
}

module.exports = {
  detectPrimaryFaceInBuffer,
  compareFaceEmbeddings,
  verifyFacePair,
  assessSequentialLiveness,
  disposeSnapshots,
  FACE_SIMILARITY_MIN,
};