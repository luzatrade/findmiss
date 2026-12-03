jest.mock('../src/services/ageVerificationOcr', () => ({
  warmUpOcr: jest.fn(() => Promise.resolve()),
  shutdownOcr: jest.fn(() => Promise.resolve()),
  isOcrReady: jest.fn(() => true),
}));

jest.mock('../src/services/ageVerificationFace', () => ({
  warmUpFace: jest.fn(() => Promise.resolve()),
  shutdownFace: jest.fn(() => Promise.resolve()),
  isFaceReady: jest.fn(() => true),
}));

const ocr = require('../src/services/ageVerificationOcr');
const face = require('../src/services/ageVerificationFace');
const {
  runExclusive,
  warmUpAgeVerificationEngines,
  shutdownAgeVerificationEngines,
  getEngineStatus,
  EngineBusyError,
} = require('../src/services/ageVerificationEngines');
const { consumeAttempt, clearAttempts, resetRateLimit } = require('../src/services/ageVerificationRateLimit');

function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('ageVerificationEngines', () => {
  const facialEnv = process.env.AGE_FACIAL_CONTROL_ENABLED;

  afterAll(() => {
    if (facialEnv === undefined) delete process.env.AGE_FACIAL_CONTROL_ENABLED;
    else process.env.AGE_FACIAL_CONTROL_ENABLED = facialEnv;
  });

  beforeEach(async () => {
    await shutdownAgeVerificationEngines();
    jest.clearAllMocks();
    delete process.env.AGE_FACIAL_CONTROL_ENABLED;
  });

  test('warm-up senza controllo facciale: solo OCR', async () => {
    await warmUpAgeVerificationEngines();
    expect(ocr.warmUpOcr).toHaveBeenCalledTimes(1);
    expect(face.warmUpFace).not.toHaveBeenCalled();
    expect(getEngineStatus()).toMatchObject({ facial_control_enabled: false, face_loaded: false });
  });

  test('warm-up con controllo facciale: OCR e Human una sola volta', async () => {
    process.env.AGE_FACIAL_CONTROL_ENABLED = 'true';
    await Promise.all([warmUpAgeVerificationEngines(), warmUpAgeVerificationEngines()]);
    expect(face.warmUpFace).toHaveBeenCalledTimes(1);
    expect(ocr.warmUpOcr).toHaveBeenCalledTimes(1);
    expect(getEngineStatus()).toMatchObject({ state: 'ready', ready: true, active: 0, queued: 0 });
  });

  test('esegue una verifica alla volta e accoda la successiva', async () => {
    const gate = deferred();
    const order = [];

    const first = runExclusive(async () => {
      order.push('first:start');
      await gate.promise;
      order.push('first:end');
    });
    await new Promise((resolve) => setImmediate(resolve));
    const second = runExclusive(async () => {
      order.push('second');
    });
    await new Promise((resolve) => setImmediate(resolve));

    expect(order).toEqual(['first:start']);
    expect(getEngineStatus().queued).toBe(1);

    gate.resolve();
    await Promise.all([first, second]);
    expect(order).toEqual(['first:start', 'first:end', 'second']);
  });

  test('coda piena: ENGINE_BUSY', async () => {
    const gate = deferred();
    const running = [runExclusive(() => gate.promise)];
    await new Promise((resolve) => setImmediate(resolve));
    for (let i = 0; i < 3; i += 1) running.push(runExclusive(async () => {}));
    await new Promise((resolve) => setImmediate(resolve));

    await expect(runExclusive(async () => {})).rejects.toBeInstanceOf(EngineBusyError);

    gate.resolve();
    await Promise.all(running);
  });

  test('il semaforo viene rilasciato anche se il task fallisce', async () => {
    await expect(runExclusive(async () => { throw new Error('boom'); })).rejects.toThrow('boom');
    expect(getEngineStatus().active).toBe(0);
    await expect(runExclusive(async () => 'ok')).resolves.toBe('ok');
  });

  test('shutdown rilascia i motori', async () => {
    await warmUpAgeVerificationEngines();
    await shutdownAgeVerificationEngines();
    expect(face.shutdownFace).toHaveBeenCalled();
    expect(ocr.shutdownOcr).toHaveBeenCalled();
    expect(getEngineStatus().state).toBe('cold');
  });

  test('warm-up fallito: stato cold, errore riportato e nuovo tentativo possibile', async () => {
    process.env.AGE_FACIAL_CONTROL_ENABLED = 'true';
    face.warmUpFace.mockRejectedValueOnce(new Error('modelli mancanti'));
    await expect(warmUpAgeVerificationEngines()).rejects.toThrow('modelli mancanti');
    expect(getEngineStatus()).toMatchObject({ state: 'cold', last_error: 'modelli mancanti' });

    await warmUpAgeVerificationEngines();
    expect(getEngineStatus()).toMatchObject({ state: 'ready', last_error: null });
  });
});

describe('ageVerificationRateLimit', () => {
  beforeEach(() => resetRateLimit());

  test('blocca dopo il numero massimo di tentativi nella finestra e poi si libera', () => {
    const start = 1_000_000;
    for (let i = 0; i < 8; i += 1) expect(consumeAttempt('u', start + i).allowed).toBe(true);
    const blocked = consumeAttempt('u', start + 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    expect(consumeAttempt('u', start + 15 * 60 * 1000 + 100).allowed).toBe(true);
  });

  test('clearAttempts azzera il contatore dopo un successo', () => {
    for (let i = 0; i < 8; i += 1) consumeAttempt('u2');
    clearAttempts('u2');
    expect(consumeAttempt('u2').allowed).toBe(true);
  });

  test('utenti diversi hanno contatori indipendenti', () => {
    for (let i = 0; i < 8; i += 1) consumeAttempt('a');
    expect(consumeAttempt('a').allowed).toBe(false);
    expect(consumeAttempt('b').allowed).toBe(true);
  });
});
