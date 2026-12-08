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
 * Crea l'utente e il record legal_consents in una singola transazione atomica.
 */
async function createUserWithLegalConsent(
  prisma,
  req,
  { userData, termsVersion, adultDeclarationAt, accepted1341_1342 = true }
) {
  const version = termsVersion || TERMS_VERSION;
  const now = new Date();
  const { ipAddress, userAgent } = getConsentRequestMetadata(req);
  const adultAt = adultDeclarationAt ? new Date(adultDeclarationAt) : now;

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: userData,
      select: USER_REGISTER_SELECT,
    });

    await tx.legalConsent.create({
      data: {
        user_id: user.id,
        terms_version: version,
        accepted_1341_1342: Boolean(accepted1341_1342),
        accepted_adult_declaration_at: adultAt,
        // DB legacy (user_legal_consents): colonne NOT NULL fino a migrazione di allineamento.
        accepted_terms_at: now,
        accepted_vexatious_clauses_at: now,
        ip_address: ipAddress,
        user_agent: userAgent,
      },
    });

    return user;
  });
}

/**
 * Nuovo consenso quando l'inserzionista accetta termini aggiornati (publish flow).
 */
async function recordLegalConsent(prisma, req, { userId, termsVersion, accepted1341_1342 = true }) {
  const { ipAddress, userAgent } = getConsentRequestMetadata(req);
  return prisma.legalConsent.create({
    data: {
      user_id: userId,
      terms_version: termsVersion || TERMS_VERSION,
      accepted_1341_1342: Boolean(accepted1341_1342),
      accepted_adult_declaration_at: new Date(),
      ip_address: ipAddress,
      user_agent: userAgent,
    },
  });
}

module.exports = {
  createUserWithLegalConsent,
  recordLegalConsent,
  getConsentRequestMetadata,
};