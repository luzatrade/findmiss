const rateLimit = require('express-rate-limit');

function numberFromEnv(name, fallback) {
  const parsed = Number.parseInt(process.env[name], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function skipRateLimit() {
  if (process.env.NODE_ENV === 'test') return true;
  if (process.env.RATE_LIMIT_DISABLED === 'true') return true;
  return false;
}

function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function standardHandler(req, res) {
  res.status(429).json({
    success: false,
    error: 'Troppe richieste. Riprova tra qualche minuto.',
    code: 'RATE_LIMITED',
  });
}

/**
 * Login, registrazione, reset password, 2FA: limite stretto per IP.
 */
const authSensitiveLimiter = rateLimit({
  windowMs: numberFromEnv('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  max: numberFromEnv('AUTH_RATE_LIMIT_MAX', 12),
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipRateLimit,
  keyGenerator: clientIp,
  handler: standardHandler,
});

/**
 * Altri endpoint /api/auth (refresh, logout, ecc.).
 */
const authGeneralLimiter = rateLimit({
  windowMs: numberFromEnv('AUTH_GENERAL_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  max: numberFromEnv('AUTH_GENERAL_RATE_LIMIT_MAX', 80),
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipRateLimit,
  keyGenerator: clientIp,
  handler: standardHandler,
});

/**
 * Upload multipart e register media (costosi).
 */
const uploadLimiter = rateLimit({
  windowMs: numberFromEnv('UPLOAD_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  max: numberFromEnv('UPLOAD_RATE_LIMIT_MAX', 40),
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipRateLimit,
  keyGenerator: clientIp,
  handler: standardHandler,
});

module.exports = {
  authSensitiveLimiter,
  authGeneralLimiter,
  uploadLimiter,
};