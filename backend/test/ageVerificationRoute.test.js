const express = require('express');
const request = require('supertest');

const mockUserUpdate = jest.fn();
const mockUserFindUnique = jest.fn();

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => ({
    user: { update: mockUserUpdate, findUnique: mockUserFindUnique },
  })),
}));

let mockRole = 'advertiser';
jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, _res, next) => {
    req.user = { id: 'user-1', role: mockRole };
    next();
  },
}));

jest.mock('../src/services/verifyAgeInVolatileMemory', () => ({
  verifyAgeInVolatileMemory: jest.fn(),
}));

jest.mock('../src/services/ageVerificationEngines', () => {
  class EngineBusyError extends Error {
    constructor() {
      super('busy');
      this.code = 'ENGINE_BUSY';
    }
  }
  return {
    EngineBusyError,
    runExclusive: jest.fn((task) => task()),
    getEngineStatus: jest.fn(() => ({ state: 'ready', ready: true })),
  };
});

const { verifyAgeInVolatileMemory } = require('../src/services/verifyAgeInVolatileMemory');
const engines = require('../src/services/ageVerificationEngines');
const { resetRateLimit } = require('../src/services/ageVerificationRateLimit');
const ageVerificationRoutes = require('../src/routes/ageVerification');

const image = () => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);

function post(app, { withBack = true, extra = {} } = {}) {
  const req = request(app)
    .post('/api/age-verification')
    .attach('document', image(), 'front.jpg')
    .attach('selfie', image(), 'selfie.jpg')
    .attach('liveness', image(), 'f1.jpg')
    .attach('liveness', image(), 'f2.jpg')
    .field('document_type', extra.document_type || 'id_card');
  if (withBack) req.attach('document_back', image(), 'back.jpg');
  return req;
}

describe('POST /api/age-verification', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/age-verification', ageVerificationRoutes);

  beforeEach(() => {
    jest.clearAllMocks();
    resetRateLimit();
    mockRole = 'advertiser';
    engines.runExclusive.mockImplementation((task) => task());
    mockUserUpdate.mockResolvedValue({
      id: 'user-1',
      role: 'advertiser',
      is_adult_verified: true,
      age_verified_at: new Date(),
    });
  });

  test('visitatori non possono verificare', async () => {
    mockRole = 'user';
    const res = await post(app);
    expect(res.status).toBe(403);
    expect(verifyAgeInVolatileMemory).not.toHaveBeenCalled();
  });

  test('successo: aggiorna il profilo e azzera i buffer ricevuti (nessuna copia)', async () => {
    const received = [];
    verifyAgeInVolatileMemory.mockImplementation(async (input) => {
      received.push(input.documentFront, input.documentBack, input.selfieBuffer, ...input.livenessFrames);
      expect(input.documentType).toBe('id_card');
      expect(input.livenessFrames).toHaveLength(2);
      return {
        success: true,
        verifiedAt: new Date(),
        ageVerificationRefHash: 'a'.repeat(64),
      };
    });

    const res = await post(app);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          is_adult_verified: true,
          age_verification_ref_hash: 'a'.repeat(64),
        }),
      })
    );
    expect(received).toHaveLength(5);
    for (const buffer of received) {
      expect(buffer.every((byte) => byte === 0)).toBe(true);
    }
  });

  test('fallimento di verifica: 400 con code e step, nessun aggiornamento DB', async () => {
    verifyAgeInVolatileMemory.mockResolvedValue({
      success: false,
      code: 'FACE_MISMATCH',
      error: 'Il volto non corrisponde',
      step: 'selfie',
    });

    const res = await post(app);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: 'FACE_MISMATCH', step: 'selfie' });
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });

  test('motori occupati: 503 con retry_after', async () => {
    engines.runExclusive.mockRejectedValue(new engines.EngineBusyError());
    const res = await post(app);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('ENGINE_BUSY');
    expect(res.headers['retry-after']).toBe('5');
  });

  test('errore imprevisto: 400 generico senza dettagli interni, buffer azzerati', async () => {
    const received = [];
    verifyAgeInVolatileMemory.mockImplementation(async (input) => {
      received.push(input.documentFront, input.selfieBuffer);
      throw new Error('tensor shape mismatch interno');
    });

    const res = await post(app);

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VERIFICATION_FAILED');
    expect(JSON.stringify(res.body)).not.toContain('tensor');
    for (const buffer of received) expect(buffer.every((byte) => byte === 0)).toBe(true);
  });

  test('rate limit: dopo 8 tentativi falliti risponde 429', async () => {
    verifyAgeInVolatileMemory.mockResolvedValue({
      success: false,
      code: 'NO_FACE',
      error: 'x',
      step: 'selfie',
    });

    for (let i = 0; i < 8; i += 1) {
      const res = await post(app);
      expect(res.status).toBe(400);
    }
    const blocked = await post(app);
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('RATE_LIMITED');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });
});

describe('GET /api/age-verification/status', () => {
  const app = express();
  app.use('/api/age-verification', ageVerificationRoutes);

  test('espone stato utente e dei motori', async () => {
    mockUserFindUnique.mockResolvedValue({
      is_adult_verified: false,
      age_verified_at: null,
      role: 'advertiser',
    });
    const res = await request(app).get('/api/age-verification/status');
    expect(res.status).toBe(200);
    expect(res.body.data.engines.ready).toBe(true);
    expect(res.body.data.is_adult_verified).toBe(false);
  });
});
