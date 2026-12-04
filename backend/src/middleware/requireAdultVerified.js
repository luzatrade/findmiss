const { isAgeVerificationRequired } = require('../config/ageVerification');

/**
 * Richiede verifica maggiore età documentale per inserzionisti (salta admin e se disabilitato in env).
 */
function requireAdultVerified(req, res, next) {
  if (!isAgeVerificationRequired()) {
    return next();
  }
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Non autenticato' });
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (!req.user.is_adult_verified) {
    return res.status(403).json({
      success: false,
      error: 'Verifica della maggiore età richiesta prima di pubblicare o caricare contenuti',
      code: 'AGE_VERIFICATION_REQUIRED',
    });
  }
  return next();
}

module.exports = { requireAdultVerified };