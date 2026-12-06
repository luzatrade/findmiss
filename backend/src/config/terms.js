const TERMS_VERSION = process.env.TERMS_VERSION || '1.3';

const LISTING_REPORT_REASONS = new Set([
  'nudita_vietate',
  'contenuto_illecito',
  'violazione_diritti',
  'spam_altro',
  'altro', // legacy
]);

const LISTING_REPORT_STATUSES = new Set(['pending', 'removed', 'dismissed']);

module.exports = {
  TERMS_VERSION,
  LISTING_REPORT_REASONS,
  LISTING_REPORT_STATUSES,
};