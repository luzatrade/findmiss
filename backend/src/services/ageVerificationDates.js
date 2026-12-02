const CALENDAR_PATTERN =
  /\b(0?[1-9]|[12]\d|3[01])[./\-\s](0?[1-9]|1[0-2])[./\-\s]((19|20)\d{2})\b/g;

function isValidCalendarParts(day, month, year) {
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (y < 1900 || y > new Date().getFullYear()) return false;
  if (m < 1 || m > 12) return false;
  if (d < 1 || d > 31) return false;
  const probe = new Date(Date.UTC(y, m - 1, d));
  return (
    probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
  );
}

function toIsoDateString(year, month, day) {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Date `DD/MM/YYYY`, `DD.MM.YYYY`, `DD-MM-YYYY`, `DD MM YYYY` stampate sul documento. */
function extractBirthDatesFromOcrText(text) {
  const found = new Set();
  const body = String(text || '');
  let match;
  CALENDAR_PATTERN.lastIndex = 0;
  // eslint-disable-next-line no-cond-assign
  while ((match = CALENDAR_PATTERN.exec(body)) !== null) {
    const [, day, month, year] = match;
    if (isValidCalendarParts(day, month, year)) {
      found.add(toIsoDateString(Number(year), Number(month), Number(day)));
    }
  }
  return [...found];
}

/** Su un fronte la data di nascita è la più vecchia fra quelle stampate (emissione/scadenza sono successive). */
function earliestIsoDate(isoDates) {
  if (!Array.isArray(isoDates) || isoDates.length === 0) return null;
  return [...isoDates].sort()[0];
}

function normalizeDeclaredBirthDate(declared) {
  const raw = String(declared || '').trim();
  if (!raw) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    if (isValidCalendarParts(d, m, y)) return toIsoDateString(y, m, d);
    return null;
  }

  const slash = raw.match(/^(\d{1,2})[./\-](\d{1,2})[./\-](\d{4})$/);
  if (slash) {
    const d = Number(slash[1]);
    const m = Number(slash[2]);
    const y = Number(slash[3]);
    if (isValidCalendarParts(d, m, y)) return toIsoDateString(y, m, d);
  }
  return null;
}

function ageFromIsoDate(iso, now = new Date()) {
  const [y, m, d] = iso.split('-').map(Number);
  let age = now.getUTCFullYear() - y;
  const monthDiff = now.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d)) {
    age -= 1;
  }
  return age;
}

function validateAdultIsoDate(iso, now = new Date()) {
  const age = ageFromIsoDate(iso, now);
  if (age < 18) {
    return {
      ok: false,
      error: 'Il documento indica un\'età inferiore a 18 anni',
      code: 'UNDERAGE_DOCUMENT',
    };
  }
  if (age > 120) {
    return {
      ok: false,
      error: 'Data di nascita sul documento non plausibile',
      code: 'BIRTHDATE_IMPLAUSIBLE',
    };
  }
  return { ok: true, age };
}

function isPastIsoDate(iso, now = new Date()) {
  return Date.parse(`${iso}T23:59:59Z`) < now.getTime();
}

function validateDocumentBirthDatesAgainstDeclared(documentIsoDates, declaredBirthDate) {
  if (!Array.isArray(documentIsoDates) || documentIsoDates.length === 0) {
    return {
      ok: false,
      error: 'Impossibile rilevare una data di nascita sul documento',
      code: 'OCR_BIRTHDATE_MISSING',
    };
  }

  const declaredIso = normalizeDeclaredBirthDate(declaredBirthDate);
  if (!declaredIso) {
    return { ok: false, error: 'Data di nascita non valida', code: 'BIRTHDATE_INVALID' };
  }

  for (const iso of documentIsoDates) {
    const adultCheck = validateAdultIsoDate(iso);
    if (!adultCheck.ok) return adultCheck;
  }

  if (!documentIsoDates.includes(declaredIso)) {
    return {
      ok: false,
      error: 'La data sul documento non coincide con quella dichiarata',
      code: 'BIRTHDATE_MISMATCH',
    };
  }

  return { ok: true, matchedIso: declaredIso };
}

module.exports = {
  extractBirthDatesFromOcrText,
  earliestIsoDate,
  normalizeDeclaredBirthDate,
  validateDocumentBirthDatesAgainstDeclared,
  validateAdultIsoDate,
  ageFromIsoDate,
  isPastIsoDate,
  toIsoDateString,
};