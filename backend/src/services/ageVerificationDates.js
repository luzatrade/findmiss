const CALENDAR_PATTERN =
  /\b(0?[1-9]|[12]\d|3[01])[./\-](0?[1-9]|1[0-2])[./\-]((19|20)\d{2})\b/g;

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

function parseMrzYyMmDd(yyMmDd) {
  if (!/^\d{6}$/.test(yyMmDd)) return null;
  const yy = Number(yyMmDd.slice(0, 2));
  const mm = Number(yyMmDd.slice(2, 4));
  const dd = Number(yyMmDd.slice(4, 6));
  const year = yy > 30 ? 1900 + yy : 2000 + yy;
  if (!isValidCalendarParts(dd, mm, year)) return null;
  return toIsoDateString(year, mm, dd);
}

function extractMrzBirthDates(text) {
  const lines = String(text || '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, '').toUpperCase());
  const found = new Set();
  for (const line of lines) {
    if (line.length < 18 || !line.includes('<')) continue;
    for (let i = 0; i <= line.length - 6; i += 1) {
      const segment = line.slice(i, i + 6);
      const iso = parseMrzYyMmDd(segment);
      if (iso) found.add(iso);
    }
  }
  return [...found];
}

function extractBirthDatesFromOcrText(text) {
  const found = new Set(extractMrzBirthDates(text));
  const body = String(text || '');
  let match;
  CALENDAR_PATTERN.lastIndex = 0;
  // eslint-disable-next-line no-cond-assign
  while ((match = CALENDAR_PATTERN.exec(body)) !== null) {
    const day = match[1];
    const month = match[2];
    const year = match[3];
    if (isValidCalendarParts(day, month, year)) {
      found.add(toIsoDateString(Number(year), Number(month), Number(day)));
    }
  }
  return [...found];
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

function ageFromIsoDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const birth = new Date(Date.UTC(y, m - 1, d));
  const now = new Date();
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age;
}

function validateAdultIsoDate(iso) {
  const age = ageFromIsoDate(iso);
  if (age < 18) {
    return { ok: false, error: 'Il documento indica un\'età inferiore a 18 anni', code: 'UNDERAGE_DOCUMENT' };
  }
  if (age > 120) {
    return { ok: false, error: 'Data di nascita sul documento non plausibile', code: 'BIRTHDATE_IMPLAUSIBLE' };
  }
  return { ok: true, age };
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

  const adultDates = [];
  for (const iso of documentIsoDates) {
    const adultCheck = validateAdultIsoDate(iso);
    if (!adultCheck.ok) {
      return adultCheck;
    }
    adultDates.push(iso);
  }

  if (!adultDates.includes(declaredIso)) {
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
  extractMrzBirthDates,
  normalizeDeclaredBirthDate,
  validateDocumentBirthDatesAgainstDeclared,
  validateAdultIsoDate,
  ageFromIsoDate,
  toIsoDateString,
};