const { recordListingSecurityLog } = require('../services/listingSecurityLog');
const { recordLegalConsent } = require('../services/userLegalConsent');

/**
 * Audit GDPR/DSA non deve far fallire la pubblicazione se il DB del log ha un problema temporaneo.
 */
async function safeRecordPublisherAnnouncementAudit(
  prisma,
  req,
  { announcementId, userId, termsAcceptedAt, termsVersion, recordLegal = true }
) {
  try {
    await recordListingSecurityLog(prisma, req, {
      announcementId,
      userId,
      termsAcceptedAt,
      termsVersion,
    });
  } catch (error) {
    console.error('recordListingSecurityLog failed (non-blocking):', error);
  }

  if (!recordLegal || !userId) return;

  try {
    await recordLegalConsent(prisma, req, {
      userId,
      termsVersion,
      accepted1341_1342: true,
    });
  } catch (error) {
    console.error('recordLegalConsent failed (non-blocking):', error);
  }
}

module.exports = { safeRecordPublisherAnnouncementAudit };