/**
 * Normalizza un numero in E.164 (best effort, default Italia +39).
 * @returns {string|null}
 */
function normalizePhoneE164(raw) {
  if (raw == null || String(raw).trim() === '') return null;
  let s = String(raw).trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (!s.startsWith('+')) {
    const digits = s.replace(/\D/g, '');
    if (digits.length === 0) return null;
    if (digits.startsWith('39') && digits.length >= 10) return `+${digits}`;
    if (digits.startsWith('3') && digits.length >= 9 && digits.length <= 11) return `+39${digits}`;
    if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
    return null;
  }
  const plusDigits = `+${s.slice(1).replace(/\D/g, '')}`;
  if (plusDigits.length < 9 || plusDigits.length > 16) return null;
  return plusDigits;
}

function phonesMatchStored(storedE164, rawPhone) {
  if (!storedE164) return false;
  const normalized = normalizePhoneE164(rawPhone);
  return Boolean(normalized && normalized === storedE164);
}

module.exports = { normalizePhoneE164, phonesMatchStored };