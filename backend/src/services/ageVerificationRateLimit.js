const { getAgeVerificationConfig } = require('../config/ageVerification');

const attemptsByUser = new Map();

function prune(timestamps, now, windowMs) {
  return timestamps.filter((timestamp) => now - timestamp < windowMs);
}

/** Limite di tentativi per utente (in memoria, nessun dato persistito). */
function consumeAttempt(userId, now = Date.now()) {
  const { rateLimitAttempts, rateLimitWindowMs } = getAgeVerificationConfig();
  const recent = prune(attemptsByUser.get(userId) || [], now, rateLimitWindowMs);

  if (recent.length >= rateLimitAttempts) {
    attemptsByUser.set(userId, recent);
    const retryAfterSec = Math.ceil((recent[0] + rateLimitWindowMs - now) / 1000);
    return { allowed: false, retryAfterSec: Math.max(1, retryAfterSec) };
  }

  recent.push(now);
  attemptsByUser.set(userId, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function clearAttempts(userId) {
  attemptsByUser.delete(userId);
}

function resetRateLimit() {
  attemptsByUser.clear();
}

module.exports = { consumeAttempt, clearAttempts, resetRateLimit };