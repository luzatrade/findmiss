const { TERMS_VERSION } = require('../config/terms');
const { getClientIp } = require('../utils/clientIp');

const USER_REGISTER_SELECT = {
  id: true,
  email: true,
  nickname: true,
  role: true,
  created_at: true,
};

function getConsentUserAgent(req) {
  if (!req?.headers['user-agent']) return null;
  return String(req.headers['user-agent']).slice(0, 512);
}

function getConsentRequestMetadata(req) {
  return {
    ipAddress: getClientIp(req),
    userAgent: getConsentUserAgent(req),
  };
}

/**
 * Crea l'utente e il record UserLegalConsent in una singola transazione atomica.
 */
async function createUserWithLegalConsent(prisma, req, { userData, termsVersion, adultDeclarationAt }) {
  const version = termsVersion || TERMS_VERSION;
  const now = new Date();
  const { ipAddress, userAgent } = getConsentRequestMetadata(req);
  const adultAt = adultDeclarationAt ? new Date(adultDeclarationAt) : now;

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: userData,
      select: USER_REGISTER_SELECT,
    });

    await tx.userLegalConsent.create({
      data: {
        user_id: user.id,
        terms_version: version,
        accepted_adult_declaration_at: adultAt,
        accepted_terms_at: now,
        accepted_vexatious_clauses_at: now,
        ip_address: ipAddress,
        user_agent: userAgent,
      },
    });

    return user;
  });
}

module.exports = {
  createUserWithLegalConsent,
  getConsentRequestMetadata,
};