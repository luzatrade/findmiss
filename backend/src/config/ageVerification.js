const path = require('path');

function isAgeVerificationRequired() {
  return process.env.AGE_VERIFICATION_REQUIRED !== 'false';
}

function numberFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function boolFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  return raw !== 'false' && raw !== '0';
}

function resolveHumanModelsPath() {
  if (process.env.AGE_HUMAN_MODELS_PATH) return process.env.AGE_HUMAN_MODELS_PATH;
  return path.resolve(path.dirname(require.resolve('@vladmandic/human')), '..', 'models');
}

function resolveTessdataPath() {
  return process.env.AGE_TESSDATA_PATH || path.resolve(__dirname, '..', '..', 'tessdata');
}

function getAgeVerificationConfig() {
  return {
    faceSimilarityMin: numberFromEnv('AGE_FACE_SIMILARITY_THRESHOLD', 0.55),
    faceQualityMin: numberFromEnv('AGE_FACE_QUALITY_MIN', 0.5),
    dominantFaceRatio: numberFromEnv('AGE_DOCUMENT_DOMINANT_FACE_RATIO', 1.8),
    antispoofEnabled: boolFromEnv('AGE_ANTISPOOF_ENABLED', true),
    antispoofMin: numberFromEnv('AGE_ANTISPOOF_MIN', 0.5),
    livenessModelMin: numberFromEnv('AGE_LIVENESS_MODEL_MIN', 0.5),
    livenessMinFrameDiff: numberFromEnv('AGE_LIVENESS_MIN_FRAME_DIFF', 0.5),
    livenessMaxFrames: numberFromEnv('AGE_LIVENESS_MAX_FRAMES', 4),
    rejectExpiredDocument: boolFromEnv('AGE_REJECT_EXPIRED_DOCUMENT', true),
    allowFrontOcrFallback: boolFromEnv('AGE_ALLOW_FRONT_OCR_FALLBACK', true),
    /**
     * Controllo facciale Human (selfie, liveness, eventuale match documento). In pausa di default:
     * solo OCR/MRZ sul documento per confermare i 18+.
     */
    facialControlEnabled: boolFromEnv('AGE_FACIAL_CONTROL_ENABLED', false),
    /** Confronto embedding foto CIE/passaporto ↔ selfie (solo se facialControlEnabled). Default off. */
    documentFaceMatchEnabled: boolFromEnv('AGE_DOCUMENT_FACE_MATCH_ENABLED', false),
    maxConcurrent: numberFromEnv('AGE_MAX_CONCURRENT', 1),
    maxQueue: numberFromEnv('AGE_MAX_QUEUE', 3),
    rateLimitAttempts: numberFromEnv('AGE_RATE_LIMIT_ATTEMPTS', 8),
    rateLimitWindowMs: numberFromEnv('AGE_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    engineIdleMs: numberFromEnv('AGE_ENGINE_IDLE_MS', 10 * 60 * 1000),
    warmupEnabled: boolFromEnv(
      'AGE_VERIFICATION_WARMUP',
      process.env.NODE_ENV === 'production'
    ),
    humanModelsPath: resolveHumanModelsPath(),
    tessdataPath: resolveTessdataPath(),
  };
}

module.exports = {
  isAgeVerificationRequired,
  getAgeVerificationConfig,
};