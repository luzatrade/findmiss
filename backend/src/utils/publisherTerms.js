const { TERMS_VERSION } = require('../config/terms');

function parsePublisherTermsAccepted(body) {
  const raw =
    body?.terms_accepted ?? body?.termsAccepted ?? body?.publisher_terms_accepted;
  const accepted =
    raw === true ||
    raw === 'true' ||
    (typeof body?.terms_accepted_at === 'string' && body.terms_accepted_at.length > 0);
  return {
    accepted,
    termsAcceptedAt:
      typeof body?.terms_accepted_at === 'string' && body.terms_accepted_at.length > 0
        ? body.terms_accepted_at
        : new Date().toISOString(),
    termsVersion: body?.terms_version || body?.termsVersion || TERMS_VERSION,
  };
}

function rejectIfPublisherTermsMissing(body) {
  const { accepted } = parsePublisherTermsAccepted(body);
  if (!accepted) {
    return {
      ok: false,
      status: 400,
      error:
        'Devi accettare il Regolamento annunci e dichiarare l’assenza di contenuti pornografici o a nudità esplicita prima di pubblicare media',
    };
  }
  return { ok: true, ...parsePublisherTermsAccepted(body) };
}

module.exports = {
  parsePublisherTermsAccepted,
  rejectIfPublisherTermsMissing,
};