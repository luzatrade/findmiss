const { getAgeVerificationConfig } = require('../config/ageVerification');
const { warmUpOcr, shutdownOcr, isOcrReady } = require('./ageVerificationOcr');
const { warmUpFace, shutdownFace, isFaceReady } = require('./ageVerificationFace');

class EngineBusyError extends Error {
  constructor() {
    super('Server occupato con altre verifiche, riprova tra qualche secondo');
    this.code = 'ENGINE_BUSY';
  }
}

const state = {
  phase: 'cold',
  warmPromise: null,
  releasing: null,
  idleTimer: null,
  active: 0,
  waiters: [],
  lastError: null,
};

function clearIdleTimer() {
  if (state.idleTimer) {
    clearTimeout(state.idleTimer);
    state.idleTimer = null;
  }
}

function warmEngineTasks() {
  const { facialControlEnabled } = getAgeVerificationConfig();
  const tasks = [warmUpOcr()];
  if (facialControlEnabled) tasks.push(warmUpFace());
  return tasks;
}

function shutdownEngineTasks() {
  const { facialControlEnabled } = getAgeVerificationConfig();
  const tasks = [shutdownOcr()];
  if (facialControlEnabled || isFaceReady()) tasks.push(shutdownFace());
  return tasks;
}

function ensureWarm() {
  if (state.phase === 'ready') return Promise.resolve();
  if (!state.warmPromise) {
    state.phase = 'warming';
    state.warmPromise = Promise.all(warmEngineTasks())
      .then(() => {
        state.phase = 'ready';
        state.lastError = null;
      })
      .catch(async (error) => {
        state.phase = 'cold';
        state.lastError = error.message;
        await Promise.all(shutdownEngineTasks());
        throw error;
      })
      .finally(() => {
        state.warmPromise = null;
      });
  }
  return state.warmPromise;
}

async function releaseEngines() {
  if (state.active > 0 || state.waiters.length > 0 || state.phase === 'warming') return;
  state.releasing = (async () => {
    await Promise.all(shutdownEngineTasks());
    state.phase = 'cold';
  })().finally(() => {
    state.releasing = null;
  });
  await state.releasing;
}

function scheduleIdleRelease() {
  clearIdleTimer();
  const { engineIdleMs } = getAgeVerificationConfig();
  if (engineIdleMs <= 0 || state.phase !== 'ready') return;
  state.idleTimer = setTimeout(() => {
    state.idleTimer = null;
    releaseEngines().catch(() => {});
  }, engineIdleMs);
  if (typeof state.idleTimer.unref === 'function') state.idleTimer.unref();
}

function acquire() {
  const { maxConcurrent, maxQueue } = getAgeVerificationConfig();
  if (state.active < maxConcurrent) {
    state.active += 1;
    return Promise.resolve();
  }
  if (state.waiters.length >= maxQueue) {
    return Promise.reject(new EngineBusyError());
  }
  return new Promise((resolve) => {
    state.waiters.push(resolve);
  });
}

function release() {
  const next = state.waiters.shift();
  if (next) {
    next();
    return;
  }
  state.active -= 1;
}

/**
 * Esegue una verifica alla volta (CPU/RAM limitate): coda breve, poi errore ENGINE_BUSY.
 * I motori vengono caricati al primo uso (o dal warm-up) e rilasciati dopo un periodo di inattività.
 */
async function runExclusive(task) {
  await acquire();
  clearIdleTimer();
  try {
    if (state.releasing) await state.releasing;
    await ensureWarm();
    return await task();
  } finally {
    release();
    if (state.active === 0) scheduleIdleRelease();
  }
}

async function warmUpAgeVerificationEngines() {
  await ensureWarm();
  scheduleIdleRelease();
}

async function shutdownAgeVerificationEngines() {
  clearIdleTimer();
  state.waiters.length = 0;
  await Promise.all(shutdownEngineTasks());
  state.phase = 'cold';
}

function getEngineStatus() {
  const { facialControlEnabled } = getAgeVerificationConfig();
  return {
    state: state.phase,
    ready: state.phase === 'ready',
    ocr_loaded: isOcrReady(),
    face_loaded: facialControlEnabled ? isFaceReady() : false,
    facial_control_enabled: facialControlEnabled,
    active: state.active,
    queued: state.waiters.length,
    last_error: state.lastError,
  };
}

module.exports = {
  EngineBusyError,
  runExclusive,
  warmUpAgeVerificationEngines,
  shutdownAgeVerificationEngines,
  getEngineStatus,
};