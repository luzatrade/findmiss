const sharp = require('sharp');

jest.mock('../src/services/ageVerificationOcr', () => ({
  readMrz: jest.fn(),
  readPrintedDates: jest.fn(),
}));

jest.mock('../src/services/ageVerificationFace', () => {
  const actual = jest.requireActual('../src/services/ageVerificationFace');
  return {
    ...actual,
    detectFaces: jest.fn(),
    frameThumb: jest.fn(),
    verifyFacePair: jest.fn(),
  };
});

const { readMrz, readPrintedDates } = require('../src/services/ageVerificationOcr');
const {
  detectFaces,
  frameThumb,
  verifyFacePair,
} = require('../src/services/ageVerificationFace');
const {
  verifyAgeInVolatileMemory,
  parseAgeFromBirthDate,
} = require('../src/services/verifyAgeInVolatileMemory');
const {
  extractBirthDatesFromOcrText,
  validateDocumentBirthDatesAgainstDeclared,
} = require('../src/services/ageVerificationDates');

async function solidPng(r, g, b, size = 640) {
  return sharp({
    create: { width: size, height: size, channels: 3, background: { r, g, b } },
  })
    .png()
    .toBuffer();
}

const allZero = (buffer) => buffer.every((byte) => byte === 0);

function snapshot({ areaRatio = 0.3, quality = 0.9, real = 0.9, live = 0.9 } = {}) {
  return {
    embedding: new Float32Array(1024).fill(0.5),
    box: [10, 10, 100, 100],
    quality,
    areaRatio,
    real,
    live,
  };
}

function mrzResult(overrides = {}) {
  return {
    mrz: {
      format: 'TD1',
      birthDate: '1990-05-01',
      expiryDate: '2035-01-01',
      checks: { birthDate: true, expiryDate: true, documentNumber: true, composite: true },
      ...overrides,
    },
    passes: 1,
  };
}

async function buildInput(overrides = {}) {
  const input = {
    documentFront: await solidPng(10, 10, 10),
    documentBack: await solidPng(20, 20, 20),
    documentType: 'id_card',
    selfieBuffer: await solidPng(30, 30, 30, 480),
    livenessFrames: [await solidPng(40, 40, 40, 320), await solidPng(50, 50, 50, 320)],
    ...overrides,
  };
  // Il servizio azzera anche gli array del chiamante: teniamo i riferimenti ai Buffer originali.
  const refs = [
    input.documentFront,
    input.documentBack,
    input.selfieBuffer,
    ...input.livenessFrames,
  ].filter(Boolean);
  return { input, refs };
}

async function runVerification(overrides) {
  const { input, refs } = await buildInput(overrides);
  const result = await verifyAgeInVolatileMemory(input);
  return { ...result, refs };
}

function expectAllZeroed(refs) {
  expect(refs.length).toBeGreaterThan(0);
  for (const buffer of refs) expect(allZero(buffer)).toBe(true);
}

describe('ageVerificationDates', () => {
  test('extractBirthDatesFromOcrText riconosce i formati stampati', () => {
    const dates = extractBirthDatesFromOcrText(
      'NATO IL 15/05/1990 A ROMA\nEMESSA 02.03.2021 SCADE 02-03-2031\n12 08 1974'
    );
    expect(dates).not.toContain('2031-03-02');
    expect(dates).toEqual(
      expect.arrayContaining(['1990-05-15', '2021-03-02', '1974-08-12'])
    );
  });

  test('validateDocumentBirthDatesAgainstDeclared rifiuta mismatch', () => {
    const result = validateDocumentBirthDatesAgainstDeclared(['1991-01-01'], '1990-05-01');
    expect(result.ok).toBe(false);
    expect(result.code).toBe('BIRTHDATE_MISMATCH');
  });

  test('parseAgeFromBirthDate rifiuta minorenni', () => {
    expect(parseAgeFromBirthDate('2010-01-01').ok).toBe(false);
  });
});

describe('verifyAgeInVolatileMemory', () => {
  const envSnapshot = {
    facial: process.env.AGE_FACIAL_CONTROL_ENABLED,
    docMatch: process.env.AGE_DOCUMENT_FACE_MATCH_ENABLED,
  };

  afterAll(() => {
    for (const [key, val] of Object.entries({ AGE_FACIAL_CONTROL_ENABLED: envSnapshot.facial, AGE_DOCUMENT_FACE_MATCH_ENABLED: envSnapshot.docMatch })) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
  });

  beforeEach(() => {
    delete process.env.AGE_FACIAL_CONTROL_ENABLED;
    delete process.env.AGE_DOCUMENT_FACE_MATCH_ENABLED;
    jest.resetAllMocks();
    readMrz.mockResolvedValue(mrzResult());
    readPrintedDates.mockResolvedValue([]);
    verifyFacePair.mockReturnValue({ ok: true, similarity: 0.9 });
    let thumbCalls = 0;
    frameThumb.mockImplementation(async () => {
      thumbCalls += 1;
      return Buffer.alloc(1024, thumbCalls === 1 ? 20 : 120);
    });
    detectFaces.mockImplementation(async () => ({
      faces: [snapshot()],
      width: 640,
      height: 640,
    }));
  });

  test('carta d\'identità: successo solo documento, buffer azzerati, Human non usato', async () => {
    const { input, refs } = await buildInput();
    const result = await verifyAgeInVolatileMemory(input);

    expect(result.success).toBe(true);
    expect(result.ageVerificationRefHash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.documentType).toBe('id_card');
    expect(result.birthDateSource).toBe('mrz');
    expect(readMrz).toHaveBeenCalledTimes(1);
    expect(detectFaces).not.toHaveBeenCalled();
    expectAllZeroed(refs);
  });

  test('passaporto: MRZ letta dalla pagina dati, retro non richiesto', async () => {
    readMrz.mockResolvedValue(mrzResult({ format: 'TD3' }));

    const result = await runVerification({ documentType: 'passport', documentBack: null });

    expect(result.success).toBe(true);
    expect(result.documentType).toBe('passport');
    expect(readMrz.mock.calls[0][0]).toBe(result.refs[0]);
  });

  test('carta d\'identità senza retro: errore sullo step back', async () => {
    const result = await runVerification({ documentBack: null, documentType: 'id_card' });
    expect(result).toMatchObject({ success: false, code: 'IMAGE_MISSING', step: 'back' });
    expect(readMrz).not.toHaveBeenCalled();
  });

  test('MRZ e testo non leggibili: rifiuto con step retro (CIE) o fronte (passaporto)', async () => {
    readMrz.mockResolvedValue({ mrz: null, passes: 3 });

    const idResult = await runVerification();
    expect(idResult).toMatchObject({ success: false, code: 'OCR_BIRTHDATE_MISSING', step: 'back' });
    expectAllZeroed(idResult.refs);

    const passportResult = await runVerification({ documentType: 'passport', documentBack: null });
    expect(passportResult).toMatchObject({
      success: false,
      code: 'OCR_BIRTHDATE_MISSING',
      step: 'front',
    });
  });

  test('fallback: senza MRZ usa la data più vecchia stampata sul fronte', async () => {
    readMrz.mockResolvedValue({ mrz: null, passes: 3 });
    readPrintedDates.mockResolvedValue(['1990-05-15', '2021-03-02']);

    const result = await runVerification();

    expect(result.success).toBe(true);
    expect(result.birthDateSource).toBe('front_text');
  });

  test('rifiuta minorenne rilevato sul documento (step age)', async () => {
    readMrz.mockResolvedValue(mrzResult({ birthDate: '2015-06-01' }));
    const result = await runVerification();
    expect(result).toMatchObject({ success: false, code: 'UNDERAGE_DOCUMENT', step: 'age' });
    expect(detectFaces).not.toHaveBeenCalled();
    expectAllZeroed(result.refs);
  });

  test('rifiuta data dichiarata diversa da quella del documento', async () => {
    const result = await runVerification({ birthDate: '1992-08-20' });
    expect(result).toMatchObject({ success: false, code: 'BIRTHDATE_MISMATCH', step: 'age' });
  });

  test('accetta data dichiarata coincidente (compatibilità contratto precedente)', async () => {
    const result = await runVerification({ birthDate: '1990-05-01' });
    expect(result.success).toBe(true);
  });

  test('rifiuta documento scaduto con check digit valido', async () => {
    readMrz.mockResolvedValue(mrzResult({ expiryDate: '2019-01-01' }));
    const result = await runVerification();
    expect(result).toMatchObject({ success: false, code: 'DOCUMENT_EXPIRED', step: 'front' });
  });

  describe('con AGE_FACIAL_CONTROL_ENABLED=true', () => {
    beforeEach(() => {
      process.env.AGE_FACIAL_CONTROL_ENABLED = 'true';
    });

    test('carta d\'identità: embedding azzerati dopo Human', async () => {
      const { input, refs } = await buildInput();
      const snapshots = [];
      detectFaces.mockImplementation(async () => {
        const faces = [snapshot()];
        snapshots.push(...faces);
        return { faces, width: 640, height: 640 };
      });

      const result = await verifyAgeInVolatileMemory(input);
      expect(result.success).toBe(true);
      expectAllZeroed(refs);
      expect(snapshots.length).toBeGreaterThan(0);
      for (const item of snapshots) expect(item.embedding.every((value) => value === 0)).toBe(true);
    });

    test('nessun volto o più volti nel selfie: rifiuto sullo step selfie', async () => {
    detectFaces.mockResolvedValueOnce({ faces: [], width: 480, height: 480 });
    const noFace = await runVerification();
    expect(noFace).toMatchObject({ success: false, code: 'NO_FACE', step: 'selfie' });

    detectFaces.mockResolvedValueOnce({ faces: [snapshot(), snapshot()], width: 480, height: 480 });
    const many = await runVerification();
    expect(many).toMatchObject({ success: false, code: 'MULTIPLE_FACES', step: 'selfie' });
    });

    test('selfie diverso nei frame liveness: rifiuto', async () => {
    verifyFacePair.mockReturnValueOnce({ ok: true, similarity: 0.9 }).mockReturnValueOnce({
      ok: false,
      code: 'LIVENESS_FACE_MISMATCH',
      error: 'mismatch',
    });
    const result = await runVerification();
    expect(result).toMatchObject({ success: false, code: 'LIVENESS_FACE_MISMATCH', step: 'selfie' });
    expectAllZeroed(result.refs);
    });

    test('frame statici identici: rifiuto prima di analizzare i volti dei frame', async () => {
      frameThumb.mockImplementation(async () => Buffer.alloc(1024, 77));

      const result = await runVerification();

      expect(result).toMatchObject({ success: false, code: 'LIVENESS_STATIC_FRAME', step: 'selfie' });
      expect(detectFaces).toHaveBeenCalledTimes(1);
      expectAllZeroed(result.refs);
    });

    test('antispoof basso sui frame dal vivo: rifiuto liveness', async () => {
      detectFaces.mockImplementation(async (_buffer, options = {}) => ({
        faces: [snapshot(options.antispoof ? { real: 0.1, live: 0.2 } : {})],
        width: 640,
        height: 640,
      }));
      const result = await runVerification();
      expect(result).toMatchObject({ success: false, code: 'LIVENESS_FAILED', step: 'selfie' });
    });

    test('buffer azzerati anche se Human va in errore', async () => {
      detectFaces.mockRejectedValue(new Error('engine crash'));
      const { input, refs } = await buildInput();

      await expect(verifyAgeInVolatileMemory(input)).rejects.toThrow('engine crash');

      expectAllZeroed(refs);
    });

    describe('con AGE_DOCUMENT_FACE_MATCH_ENABLED=true', () => {
    beforeEach(() => {
      process.env.AGE_DOCUMENT_FACE_MATCH_ENABLED = 'true';
    });

    test('ritratto fantasma sul documento: usa il volto dominante', async () => {
      detectFaces
        .mockResolvedValueOnce({
          faces: [snapshot({ areaRatio: 0.02 }), snapshot({ areaRatio: 0.12 })],
          width: 1280,
          height: 800,
        })
        .mockImplementation(async () => ({ faces: [snapshot()], width: 640, height: 640 }));

      const result = await runVerification();
      expect(result.success).toBe(true);
    });

    test('due volti di dimensione simile sul documento: rifiuto', async () => {
      detectFaces.mockResolvedValueOnce({
        faces: [snapshot({ areaRatio: 0.1 }), snapshot({ areaRatio: 0.09 })],
        width: 1280,
        height: 800,
      });
      const result = await runVerification();
      expect(result).toMatchObject({ success: false, code: 'MULTIPLE_FACES', step: 'front' });
    });

    test('volti diversi tra documento e selfie: rifiuto', async () => {
      detectFaces.mockImplementation(async () => ({ faces: [snapshot()], width: 640, height: 640 }));
      verifyFacePair.mockReturnValueOnce({
        ok: false,
        code: 'FACE_MISMATCH',
        error: 'mismatch',
      });
      const result = await runVerification();
      expect(result).toMatchObject({ success: false, code: 'FACE_MISMATCH', step: 'selfie' });
      expectAllZeroed(result.refs);
    });
    });
  });
});