const { TERMS_VERSION } = require('../config/terms');
const { getClientIp } = require('../utils/clientIp');

async function recordListingSecurityLog(prisma, req, { announcementId, userId, termsAcceptedAt, termsVersion }) {
  if (!announcementId) return null;

  const acceptedAt = termsAcceptedAt
    ? new Date(termsAcceptedAt)
    : new Date();

  return prisma.listingSecurityLog.create({
    data: {
      announcement_id: announcementId,
      user_id: userId || null,
      uploader_ip: getClientIp(req),
      user_agent: req.get?.('user-agent') || req.headers?.['user-agent'] || null,
      terms_accepted_at: acceptedAt,
      terms_version: termsVersion || TERMS_VERSION,
    },
  });
}

module.exports = { recordListingSecurityLog };