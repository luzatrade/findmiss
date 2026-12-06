const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { validateAuthInput, sanitizeInput } = require('../middleware/validation');
const {
  issueAuthTokens,
  createTwoFactorChallenge,
  verifyTwoFactorChallenge,
} = require('../services/authTokens');
const { verifyTotpCode } = require('../services/totp');
const { mapAuthValidationErrors } = require('../utils/authValidationMessages');
const {
  createEmailToken,
  consumeEmailToken,
  PURPOSE_VERIFY,
  PURPOSE_RESET,
  VERIFY_TTL_MS,
  RESET_TTL_MS,
} = require('../services/emailTokens');
const {
  sendVerificationEmail,
  sendPasswordResetEmail,
  isEmailConfigured,
} = require('../services/resendEmail');

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

const router = express.Router();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret';

function isEmailVerificationRequired() {
  return process.env.EMAIL_VERIFICATION_REQUIRED !== 'false';
}

const { TERMS_VERSION } = require('../config/terms');
const { createUserWithLegalConsent } = require('../services/userLegalConsent');
const { authSensitiveLimiter, authGeneralLimiter } = require('../middleware/rateLimit');
const phoneVerificationRoutes = require('./phoneVerification');

function readBodyBoolean(body, camelKey, snakeKey) {
  if (body && body[camelKey] !== undefined) return body[camelKey];
  if (body && body[snakeKey] !== undefined) return body[snakeKey];
  return undefined;
}

// Registrazione (anonima, solo email e password)
router.post('/register', authSensitiveLimiter, async (req, res) => {
  try {
    const { email, password, nickname, role } = req.body;
    const acceptedAdultDeclaration = readBodyBoolean(
      req.body,
      'acceptedAdultDeclaration',
      'accepted_adult_declaration'
    );
    const acceptedTerms = readBodyBoolean(req.body, 'acceptedTerms', 'accepted_terms');
    const acceptedVexatiousClauses = readBodyBoolean(
      req.body,
      'acceptedVexatiousClauses',
      'accepted_vexatious_clauses'
    );
    const termsVersion =
      req.body?.termsVersion ?? req.body?.terms_version ?? TERMS_VERSION;
    
    // Sanitize input
    const normalizedRole = ['user', 'advertiser'].includes(role) ? role : 'user';

    const sanitizedData = {
      email: normalizeEmail(sanitizeInput(email)),
      password: password, // Don't sanitize password
      nickname: nickname ? sanitizeInput(nickname) : null,
      role: normalizedRole
    };

    // Validate input
    const validationErrors = validateAuthInput(sanitizedData, true);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: mapAuthValidationErrors(validationErrors),
        details: validationErrors,
      });
    }

    if (acceptedAdultDeclaration !== true) {
      return res.status(400).json({
        success: false,
        error: 'Devi dichiarare di avere almeno 18 anni per registrarti',
      });
    }
    if (acceptedTerms !== true) {
      return res.status(400).json({
        success: false,
        error:
          'Devi accettare Termini e Condizioni, Regolamento Annunci e Informativa Privacy',
      });
    }
    if (acceptedVexatiousClauses !== true) {
      return res.status(400).json({
        success: false,
        error: 'Devi approvare le clausole ai sensi degli artt. 1341 e 1342 c.c.',
      });
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: sanitizedData.email, mode: 'insensitive' } },
    });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'Email già registrata' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(sanitizedData.password, 12);

    const user = await createUserWithLegalConsent(prisma, req, {
      userData: {
        email: sanitizedData.email,
        password_hash,
        nickname: sanitizedData.nickname,
        role: sanitizedData.role,
        is_active: true,
        is_verified: false,
      },
      termsVersion: String(termsVersion),
      adultDeclarationAt: new Date().toISOString(),
      accepted1341_1342: acceptedVexatiousClauses === true,
    });

    if (isEmailVerificationRequired()) {
      const rawToken = await createEmailToken(user.id, PURPOSE_VERIFY, VERIFY_TTL_MS);
      const mail = await sendVerificationEmail(user, rawToken);
      if (!mail.ok && process.env.NODE_ENV === 'production') {
        console.error('Invio email verifica fallito:', mail.error);
      }

      return res.json({
        success: true,
        data: {
          requiresEmailVerification: true,
          email: user.email,
          message:
            'Ti abbiamo inviato un\'email con il link di verifica. Controlla la posta (anche spam).',
          emailSent: Boolean(mail.ok),
        },
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { is_verified: true },
    });

    const authData = await issueAuthTokens({ ...user, is_verified: true });

    res.json({
      success: true,
      data: authData,
    });
  } catch (error) {
    console.error('Errore registrazione:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// Login
router.post('/login', authSensitiveLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email e password richiesti' });
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
    });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Credenziali non valide' });
    }

    if (!user.is_active) {
      return res.status(403).json({ success: false, error: 'Account disattivato' });
    }

    if (
      isEmailVerificationRequired() &&
      !user.is_verified &&
      user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        error: 'Verifica la tua email prima di accedere. Controlla la posta o richiedi un nuovo link.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ success: false, error: 'Credenziali non valide' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { last_login: new Date() },
    });

    if (user.role === 'admin' && user.totp_enabled && user.totp_secret) {
      return res.json({
        success: true,
        data: {
          requires2FA: true,
          challengeToken: createTwoFactorChallenge(user.id),
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
          },
        },
      });
    }

    const authData = await issueAuthTokens(user);

    res.json({
      success: true,
      data: authData,
    });
  } catch (error) {
    console.error('Errore login:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// Verifica codice Authenticator dopo login admin
router.post('/2fa/verify', authSensitiveLimiter, async (req, res) => {
  try {
    const { challengeToken, code } = req.body;

    if (!challengeToken || !code) {
      return res.status(400).json({ success: false, error: 'Codice Authenticator richiesto' });
    }

    let userId;
    try {
      userId = verifyTwoFactorChallenge(challengeToken);
    } catch {
      return res.status(401).json({ success: false, error: 'Sessione 2FA scaduta, rifai login' });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'admin' || !user.is_active) {
      return res.status(401).json({ success: false, error: 'Accesso non autorizzato' });
    }

    if (!user.totp_enabled || !user.totp_secret) {
      return res.status(400).json({ success: false, error: '2FA non attivo su questo account' });
    }

    if (!verifyTotpCode(user.totp_secret, code)) {
      return res.status(401).json({ success: false, error: 'Codice Authenticator non valido' });
    }

    const authData = await issueAuthTokens(user);

    res.json({
      success: true,
      data: authData,
    });
  } catch (error) {
    console.error('Errore verifica 2FA:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.post('/verify-email', authSensitiveLimiter, async (req, res) => {
  try {
    const { token } = req.body;
    const result = await consumeEmailToken(token, PURPOSE_VERIFY);
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }

    const user = await prisma.user.update({
      where: { id: result.user.id },
      data: { is_verified: true },
    });

    const authData = await issueAuthTokens(user);

    res.json({
      success: true,
      data: {
        ...authData,
        message: 'Email verificata. Accesso effettuato.',
      },
    });
  } catch (error) {
    console.error('Errore verify-email:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.post('/resend-verification', authSensitiveLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email richiesta' });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });

    if (!user || user.is_verified) {
      return res.json({
        success: true,
        message: 'Se l\'account esiste e non è verificato, riceverai un\'email a breve.',
      });
    }

    if (!isEmailConfigured() && process.env.NODE_ENV === 'production') {
      return res.status(503).json({ success: false, error: 'Servizio email non disponibile' });
    }

    const rawToken = await createEmailToken(user.id, PURPOSE_VERIFY, VERIFY_TTL_MS);
    await sendVerificationEmail(user, rawToken);

    res.json({
      success: true,
      message: 'Email di verifica inviata.',
    });
  } catch (error) {
    console.error('Errore resend-verification:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.post('/forgot-password', authSensitiveLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email richiesta' });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });

    const generic = {
      success: true,
      message: 'Se l\'email è registrata, riceverai le istruzioni per reimpostare la password.',
    };

    if (!user || !user.is_active) {
      return res.json(generic);
    }

    if (!isEmailConfigured() && process.env.NODE_ENV === 'production') {
      return res.status(503).json({ success: false, error: 'Servizio email non disponibile' });
    }

    const rawToken = await createEmailToken(user.id, PURPOSE_RESET, RESET_TTL_MS);
    await sendPasswordResetEmail(user, rawToken);

    res.json(generic);
  } catch (error) {
    console.error('Errore forgot-password:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.post('/reset-password', authSensitiveLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!password || String(password).length < 8) {
      return res.status(400).json({
        success: false,
        error: 'La password deve essere di almeno 8 caratteri',
      });
    }

    const result = await consumeEmailToken(token, PURPOSE_RESET);
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }

    const password_hash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: result.user.id },
      data: { password_hash },
    });

    res.json({
      success: true,
      message: 'Password aggiornata. Puoi accedere con la nuova password.',
    });
  } catch (error) {
    console.error('Errore reset-password:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

// Refresh token
router.post('/refresh', authGeneralLimiter, async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ success: false, error: 'Refresh token richiesto' });
    }

    const tokenData = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true }
    });

    if (!tokenData || tokenData.expires_at < new Date()) {
      return res.status(401).json({ success: false, error: 'Token non valido' });
    }

    const newToken = jwt.sign(
      { userId: tokenData.user_id, email: tokenData.user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ success: true, data: { token: newToken } });
  } catch (error) {
    console.error('Errore refresh token:', error);
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

router.use('/phone', phoneVerificationRoutes);

// Logout
router.post('/logout', authGeneralLimiter, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Errore server' });
  }
});

module.exports = router;




