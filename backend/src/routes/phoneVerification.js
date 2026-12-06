const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireAdvertiser } = require('../middleware/auth');
const { authSensitiveLimiter } = require('../middleware/rateLimit');
const { normalizePhoneE164 } = require('../utils/phoneE164');
const {
  isTwilioVerifyConfigured,
  startPhoneVerification,
  checkPhoneVerification,
} = require('../services/twilioVerify');

const router = express.Router();
const prisma = new PrismaClient();

function twilioNotReady(res) {
  return res.status(503).json({
    success: false,
    error: 'Verifica SMS non disponibile. Riprova più tardi o contatta supporto.',
    code: 'TWILIO_NOT_CONFIGURED',
  });
}

// POST /api/phone-verification/send
router.post('/send', authenticate, requireAdvertiser, authSensitiveLimiter, async (req, res) => {
  try {
    if (!isTwilioVerifyConfigured()) return twilioNotReady(res);

    const e164 = normalizePhoneE164(req.body?.phone);
    if (!e164) {
      return res.status(400).json({ success: false, error: 'Numero non valido (usa +39…)' });
    }

    const verification = await startPhoneVerification(e164);

    res.json({
      success: true,
      data: {
        to: e164,
        status: verification.status,
      },
    });
  } catch (error) {
    console.error('phone-verification/send:', error.message || error);
    const status = error.code === 'TWILIO_NOT_CONFIGURED' ? 503 : 400;
    res.status(status).json({
      success: false,
      error: 'Impossibile inviare il codice SMS. Controlla il numero e riprova.',
    });
  }
});

// POST /api/phone-verification/check
router.post('/check', authenticate, requireAdvertiser, authSensitiveLimiter, async (req, res) => {
  try {
    if (!isTwilioVerifyConfigured()) return twilioNotReady(res);

    const e164 = normalizePhoneE164(req.body?.phone);
    const code = req.body?.code;
    if (!e164) {
      return res.status(400).json({ success: false, error: 'Numero non valido' });
    }
    if (!code || String(code).replace(/\D/g, '').length < 4) {
      return res.status(400).json({ success: false, error: 'Codice non valido' });
    }

    const check = await checkPhoneVerification(e164, code);
    if (check.status !== 'approved') {
      return res.status(400).json({ success: false, error: 'Codice errato o scaduto' });
    }

    const now = new Date();
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        phone: e164,
        phone_verified_at: now,
        phone_verified_e164: e164,
      },
      select: {
        phone: true,
        phone_verified_at: true,
        phone_verified_e164: true,
      },
    });

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('phone-verification/check:', error.message || error);
    res.status(400).json({
      success: false,
      error: 'Verifica non riuscita. Controlla il codice e riprova.',
    });
  }
});

module.exports = router;