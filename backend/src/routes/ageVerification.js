const express = require('express');
const multer = require('multer');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { verifyAgeInVolatileMemory } = require('../services/verifyAgeInVolatileMemory');
const { zeroBuffer } = require('../services/ageVerificationZero');
const {
  runExclusive,
  getEngineStatus,
  EngineBusyError,
} = require('../services/ageVerificationEngines');
const {
  consumeAttempt,
  clearAttempts,
} = require('../services/ageVerificationRateLimit');
const { isAgeVerificationRequired, getAgeVerificationConfig } = require('../config/ageVerification');

const router = express.Router();
const prisma = new PrismaClient();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 8,
  },
});

const uploadFields = upload.fields([
  { name: 'document', maxCount: 1 },
  { name: 'document_back', maxCount: 1 },
  { name: 'selfie', maxCount: 1 },
  { name: 'liveness', maxCount: 5 },
]);

/** I buffer multer vengono usati direttamente (nessuna copia) così il fill(0) azzera l'unica istanza in RAM. */
function buffersFromRequest(files) {
  return {
    documentFront: files?.document?.[0]?.buffer || null,
    documentBack: files?.document_back?.[0]?.buffer || null,
    selfieBuffer: files?.selfie?.[0]?.buffer || null,
    livenessFrames: (files?.liveness || []).map((file) => file.buffer).filter(Boolean),
  };
}

function clearUploadBuffers(files) {
  if (!files) return;
  const all = [
    ...(files.document || []),
    ...(files.document_back || []),
    ...(files.selfie || []),
    ...(files.liveness || []),
  ];
  for (const file of all) {
    zeroBuffer(file?.buffer);
    if (file) file.buffer = null;
  }
}

// GET /api/age-verification/status
router.get('/status', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        is_adult_verified: true,
        age_verified_at: true,
        role: true,
      },
    });
    if (!user) {
      return res.status(404).json({ success: false, error: 'Utente non trovato' });
    }
    const ageCfg = getAgeVerificationConfig();
    res.json({
      success: true,
      data: {
        is_adult_verified: user.is_adult_verified,
        age_verified_at: user.age_verified_at,
        required: isAgeVerificationRequired() && user.role === 'advertiser',
        facial_control_enabled: ageCfg.facialControlEnabled,
        document_face_match_enabled: ageCfg.documentFaceMatchEnabled,
        engines: getEngineStatus(),
      },
    });
  } catch (error) {
    console.error('Errore age verification status:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/age-verification — solo RAM, nessun salvataggio immagini
router.post('/', authenticate, uploadFields, async (req, res) => {
  let buffers = null;

  try {
    if (req.user.role !== 'advertiser' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'La verifica maggiore età è richiesta per gli inserzionisti',
      });
    }

    const attempt = consumeAttempt(req.user.id);
    if (!attempt.allowed) {
      res.set('Retry-After', String(attempt.retryAfterSec));
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Troppi tentativi di verifica. Riprova più tardi.',
        retry_after: attempt.retryAfterSec,
      });
    }

    buffers = buffersFromRequest(req.files);

    const result = await runExclusive(() =>
      verifyAgeInVolatileMemory({
        documentFront: buffers.documentFront,
        documentBack: buffers.documentBack,
        documentType: req.body?.document_type || req.body?.documentType,
        selfieBuffer: buffers.selfieBuffer,
        livenessFrames: buffers.livenessFrames,
        birthDate: req.body?.birth_date || req.body?.birthDate || null,
      })
    );

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
        code: result.code,
        step: result.step,
      });
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        is_adult_verified: true,
        age_verified_at: result.verifiedAt,
        age_verification_ref_hash: result.ageVerificationRefHash,
      },
      select: {
        id: true,
        email: true,
        nickname: true,
        role: true,
        is_adult_verified: true,
        age_verified_at: true,
      },
    });

    clearAttempts(req.user.id);
    res.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    if (error instanceof EngineBusyError) {
      res.set('Retry-After', '5');
      return res.status(503).json({
        success: false,
        code: error.code,
        error: error.message,
        retry_after: 5,
      });
    }
    console.error('Errore age verification:', error.message);
    res.status(400).json({
      success: false,
      code: 'VERIFICATION_FAILED',
      error: 'Verifica non completata. Riprova.',
    });
  } finally {
    if (buffers) {
      zeroBuffer(buffers.documentFront);
      zeroBuffer(buffers.documentBack);
      zeroBuffer(buffers.selfieBuffer);
      for (const frame of buffers.livenessFrames) zeroBuffer(frame);
      buffers.livenessFrames.length = 0;
      buffers = null;
    }
    clearUploadBuffers(req.files);
  }
});

module.exports = router;