const { normalizePhoneE164, phonesMatchStored } = require('../utils/phoneE164');
const { isTwilioVerifyConfigured } = require('./twilioVerify');

/**
 * Per pubblicare con contatto telefonico serve numero verificato via Twilio.
 * @param {{ phone?: string|null, phone_visible?: boolean, phone_verified_at?: Date|null, phone_verified_e164?: string|null }} user
 * @param {{ phone_visible?: boolean, telegram_visible?: boolean }} body
 */
function assertPhoneVerifiedForPublish(user, body = {}) {
  if (!isTwilioVerifyConfigured()) {
    return { ok: true };
  }

  const showPhone = body.phone_visible !== undefined ? Boolean(body.phone_visible) : user.phone_visible !== false;
  const showTelegram =
    body.telegram_visible !== undefined ? Boolean(body.telegram_visible) : Boolean(user.telegram_visible);
  const contactPhone = user.phone || null;
  const needsVerification = showPhone || showTelegram || Boolean(contactPhone?.trim());

  if (!needsVerification) {
    return { ok: true };
  }

  if (!contactPhone?.trim()) {
    return {
      ok: false,
      error: 'Inserisci e verifica il numero di telefono per il contatto WhatsApp/chiamate.',
      code: 'PHONE_REQUIRED',
    };
  }

  if (!user.phone_verified_at || !user.phone_verified_e164) {
    return {
      ok: false,
      error: 'Verifica il numero con il codice SMS prima di pubblicare.',
      code: 'PHONE_NOT_VERIFIED',
    };
  }

  if (!phonesMatchStored(user.phone_verified_e164, contactPhone)) {
    return {
      ok: false,
      error: 'Il numero non corrisponde a quello verificato. Invia un nuovo codice SMS.',
      code: 'PHONE_MISMATCH',
    };
  }

  const e164 = normalizePhoneE164(contactPhone);
  if (!e164 || e164 !== user.phone_verified_e164) {
    return {
      ok: false,
      error: 'Numero non valido o non verificato.',
      code: 'PHONE_INVALID',
    };
  }

  return { ok: true };
}

module.exports = { assertPhoneVerifiedForPublish };