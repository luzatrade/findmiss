const sharp = require('sharp');

jest.mock('../src/services/ageVerificationOcr', () => ({
  recognizeDocumentBirthDates: jest.fn(),
}));

jest.mock('../src/services/ageVerificationFace', () => ({
  detectPrimaryFaceInBuffer: jest.fn(),
  verifyFacePair: jest.fn(),
  assessSequentialLiveness: jest.fn(),
  disposeSnapshots: jest.fn(),
}));

const { recognizeDocumentBirthDates } = require('../src/services/ageVerificationOcr');
const {
  detectPrimaryFaceInBuffer,
  verifyFacePair,
  assessSequentialLiveness,
} = require('../src/services/ageVerificationFace');
const {
  verifyAgeInVolatileMemory,
  parseAgeFromBirthDate,
} = require('../src/services/verifyAgeInVolatileMemory');
const {
  extractBirthDatesFromOcrText,
  validateDocumentBirthDatesAgainstDeclared,
} = require('../src/services/ageVerificationDates');

async function solidPng(r, g, b, size = 240) {
  return sharp({
    create: { width: size, height: size, channels: 3, background: { r, g, b } },
  })
    .png()
    .toBuffer();
}

function mockEmbedding(seed = 1) {
  const emb = new Float32Array(128);
  for (let i = 0; i < emb.length; i += 1) emb[i] = seed * 0.01 + i * 0.001;
  return emb;
}

function mockSnapshot(seed, boxOffset = 0) {
  return {
    embedding: mockEmbedding(seed),
    box: [40 + boxOffset, 40 + boxOffset, 120, 120],
    rotation: { yaw: 0.1 + boxOffset * 0.01, pitch: 0.05, roll: 0.02 },
    area: 120 * 120,
    quality: 0.9,
  };
}

describe('ageVerificationDates', () => {
  test('extractBirthDatesFromOcrText riconosce formati e MRZ', () => {
    const text = 'NATO IL 15/05/1990 A ROMA\nP<ITAROSSI<<MARIO<<<<<<<<<<<<<\nCAA1234567ITA9005155M2501012<<<<<<<4';
    const dates = extractBirthDatesFromOcrText(text);
    expect(dates).toContain('1990-05-15');
  });

  test('validateDocumentBirthDatesAgainstDeclared rifiuta mismatch', () => {
    const result = validateDocumentBirthDatesAgainstDeclared(
      ['1991-01-01'],
      '1990-05-01'
    );
    expect(result.ok).toBe(false);
    expect(result.code).toBe('BIRTHDATE_MISMATCH');
  });
});

describe('verifyAgeInVolatileMemory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    recognizeDocumentBirthDates.mockResolvedValue(['1990-05-01']);
    verifyFacePair.mockReturnValue({ ok: true, similarity: 0.9 });
    assessSequentialLiveness.mockReturnValue({ ok: true });
  });

  test('parseAgeFromBirthDate rejects minors', () => {
    const minor = parseAgeFromBirthDate('2010-01-01');
    expect(minor.ok).toBe(false);
  });

  test('rifiuta OCR senza data di nascita', async () => {
    recognizeDocumentBirthDates.mockResolvedValueOnce([]);
    const documentBuffer = await solidPng(10, 10, 10);
    const selfieBuffer = await solidPng(20, 20, 20);
    const frame1 = await solidPng(30, 30, 30);
    const frame2 = await solidPng(40, 40, 40);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('OCR_BIRTHDATE_MISSING');
    expect(documentBuffer.every((byte) => byte === 0)).toBe(true);
  });

  test('rifiuta minore rilevato sul documento', async () => {
    recognizeDocumentBirthDates.mockResolvedValueOnce(['2015-06-01']);
    const documentBuffer = await solidPng(10, 10, 10);
    const selfieBuffer = await solidPng(20, 20, 20);
    const frame1 = await solidPng(30, 30, 30);
    const frame2 = await solidPng(40, 40, 40);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('UNDERAGE_DOCUMENT');
  });

  test('rifiuta mismatch data documento vs form', async () => {
    recognizeDocumentBirthDates.mockResolvedValueOnce(['1992-08-20']);
    const documentBuffer = await solidPng(10, 10, 10);
    const selfieBuffer = await solidPng(20, 20, 20);
    const frame1 = await solidPng(30, 30, 30);
    const frame2 = await solidPng(40, 40, 40);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('BIRTHDATE_MISMATCH');
  });

  test('rifiuta assenza volto documento', async () => {
    detectPrimaryFaceInBuffer.mockResolvedValueOnce({
      ok: false,
      code: 'NO_FACE',
      error: 'Documento: nessun volto rilevato',
    });

    const documentBuffer = await solidPng(10, 10, 10);
    const selfieBuffer = await solidPng(20, 20, 20);
    const frame1 = await solidPng(30, 30, 30);
    const frame2 = await solidPng(40, 40, 40);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('NO_FACE');
  });

  test('rifiuta volti diversi documento/selfie', async () => {
    detectPrimaryFaceInBuffer
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(2) });
    verifyFacePair.mockReturnValueOnce({
      ok: false,
      code: 'FACE_MISMATCH',
      error: 'mismatch',
    });

    const documentBuffer = await solidPng(10, 10, 10);
    const selfieBuffer = await solidPng(20, 20, 20);
    const frame1 = await solidPng(30, 30, 30);
    const frame2 = await solidPng(40, 40, 40);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('FACE_MISMATCH');
  });

  test('rifiuta frame liveness statici', async () => {
    detectPrimaryFaceInBuffer
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1, 5) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1, 5) });
    assessSequentialLiveness.mockReturnValueOnce({
      ok: false,
      code: 'LIVENESS_FAILED',
      error: 'movimento insufficiente',
    });

    const documentBuffer = await solidPng(10, 10, 10);
    const selfieBuffer = await solidPng(20, 20, 20);
    const frame1 = await solidPng(30, 30, 30);
    const frame2 = await solidPng(40, 40, 40);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(false);
    expect(result.code).toBe('LIVENESS_FAILED');
    expect(frame1.every((byte) => byte === 0)).toBe(true);
    expect(frame2.every((byte) => byte === 0)).toBe(true);
  });

  test('verifica positiva azzera i buffer', async () => {
    detectPrimaryFaceInBuffer
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1, 2) })
      .mockResolvedValueOnce({ ok: true, snapshot: mockSnapshot(1, 10) });

    const documentBuffer = await solidPng(11, 11, 11);
    const selfieBuffer = await solidPng(22, 22, 22);
    const frame1 = await solidPng(33, 33, 33);
    const frame2 = await solidPng(44, 44, 44);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(true);
    expect(result.ageVerificationRefHash).toMatch(/^[a-f0-9]{64}$/);
    expect(documentBuffer.every((byte) => byte === 0)).toBe(true);
    expect(selfieBuffer.every((byte) => byte === 0)).toBe(true);
  });
});