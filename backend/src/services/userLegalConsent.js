const { TERMS_VERSION } = require('../config/terms');
const { getClientIp } = require('../utils/clientIp');

async function recordUserLegalConsent(
  prisma,
  req,
  { userId, acceptedTermsAt, acceptedVexatiousAt, termsVersion }
) {
  if (!userId) return null;

  return prisma.userLegalConsent.create({
    data: {
      user_id: userId,
      terms_version: termsVersion || TERMS_VERSION,
      accepted_terms_at: new Date(acceptedTermsAt || Date.now()),
      accepted_vexatious_clauses_at: new Date(acceptedVexatiousAt || Date.now()),
      ip_address: getClientIp(req),
      user_agent: req.headers['user-agent']
        ? String(req.headers['user-agent']).slice(0, 512)
        : null,
    },
  });
}

module.exports = { recordUserLegalConsent };