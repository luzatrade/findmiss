const express = require('express');
const multer = require('multer');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { verifyAgeInVolatileMemory } = require('../services/verifyAgeInVolatileMemory');
const { zeroBuffer } = require('../services/ageVerificationZero');
const { isAgeVerificationRequired } = require('../config/ageVerification');

const router = express.Router();
const prisma = new PrismaClient();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 8,
  },
});

function buffersFromRequest(files) {
  const documentFile = files?.document?.[0];
  const selfieFile = files?.selfie?.[0];
  const livenessFiles = files?.liveness || [];

  return {
    documentBuffer: documentFile?.buffer ? Buffer.from(documentFile.buffer) : null,
    selfieBuffer: selfieFile?.buffer ? Buffer.from(selfieFile.buffer) : null,
    livenessFrames: livenessFiles.map((f) => (f.buffer ? Buffer.from(f.buffer) : null)).filter(Boolean),
  };
}

function clearUploadBuffers(files) {
  if (!files) return;
  const all = [
    ...(files.document || []),
    ...(files.selfie || []),
    ...(files.liveness || []),
  ];
  for (const file of all) {
    if (file?.buffer) file.buffer = null;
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
    res.json({
      success: true,
      data: {
        is_adult_verified: user.is_adult_verified,
        age_verified_at: user.age_verified_at,
        required: isAgeVerificationRequired() && user.role === 'advertiser',
      },
    });
  } catch (error) {
    console.error('Errore age verification status:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// POST /api/age-verification — solo RAM, nessun salvataggio immagini
router.post(
  '/',
  authenticate,
  upload.fields([
    { name: 'document', maxCount: 1 },
    { name: 'selfie', maxCount: 1 },
    { name: 'liveness', maxCount: 5 },
  ]),
  async (req, res) => {
    let documentBuffer = null;
    let selfieBuffer = null;
    let livenessFrames = null;

    try {
      if (req.user.role !== 'advertiser' && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          error: 'La verifica maggiore età è richiesta per gli inserzionisti',
        });
      }

      const birthDate = req.body?.birth_date || req.body?.birthDate;
      if (!birthDate) {
        return res.status(400).json({ success: false, error: 'Data di nascita richiesta' });
      }

      const extracted = buffersFromRequest(req.files);
      documentBuffer = extracted.documentBuffer;
      selfieBuffer = extracted.selfieBuffer;
      livenessFrames = extracted.livenessFrames;

      const result = await verifyAgeInVolatileMemory({
        documentBuffer,
        selfieBuffer,
        livenessFrames,
        birthDate,
      });

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: result.error,
          code: result.code,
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

      res.json({
        success: true,
        data: updated,
      });
    } catch (error) {
      console.error('Errore age verification:', error.message);
      res.status(400).json({
        success: false,
        error: error.message || 'Verifica non completata',
      });
    } finally {
      zeroBuffer(documentBuffer);
      zeroBuffer(selfieBuffer);
      if (Array.isArray(livenessFrames)) {
        for (let i = 0; i < livenessFrames.length; i += 1) {
          zeroBuffer(livenessFrames[i]);
          livenessFrames[i] = null;
        }
      }
      livenessFrames = null;
      documentBuffer = null;
      selfieBuffer = null;
      clearUploadBuffers(req.files);
    }
  }
);

module.exports = router;