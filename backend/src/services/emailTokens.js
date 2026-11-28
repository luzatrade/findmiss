const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const PURPOSE_VERIFY = 'verify_email';
const PURPOSE_RESET = 'password_reset';

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function generateRawToken() {
  return crypto.randomBytes(32).toString('hex');
}

async function invalidatePurposeTokens(userId, purpose) {
  await prisma.emailToken.deleteMany({
    where: { user_id: userId, purpose, used_at: null },
  });
}

async function createEmailToken(userId, purpose, ttlMs) {
  const raw = generateRawToken();
  const token_hash = hashToken(raw);
  const expires_at = new Date(Date.now() + ttlMs);

  await invalidatePurposeTokens(userId, purpose);

  await prisma.emailToken.create({
    data: {
      user_id: userId,
      purpose,
      token_hash,
      expires_at,
    },
  });

  return raw;
}

async function consumeEmailToken(raw, purpose) {
  if (!raw || typeof raw !== 'string') {
    return { ok: false, error: 'Token mancante' };
  }

  const token_hash = hashToken(raw);
  const record = await prisma.emailToken.findUnique({
    where: { token_hash },
    include: { user: true },
  });

  if (!record || record.purpose !== purpose) {
    return { ok: false, error: 'Link non valido o scaduto' };
  }
  if (record.used_at) {
    return { ok: false, error: 'Link già utilizzato' };
  }
  if (record.expires_at < new Date()) {
    return { ok: false, error: 'Link scaduto' };
  }

  await prisma.emailToken.update({
    where: { id: record.id },
    data: { used_at: new Date() },
  });

  return { ok: true, user: record.user };
}

module.exports = {
  PURPOSE_VERIFY,
  PURPOSE_RESET,
  createEmailToken,
  consumeEmailToken,
  VERIFY_TTL_MS,
  RESET_TTL_MS,
};