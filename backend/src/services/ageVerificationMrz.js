/**
 * Parser MRZ ICAO 9303 (TD1 carta d'identità, TD3 passaporto) con validazione dei check digit.
 * Lavora solo su stringhe già in RAM: nessuna I/O.
 */

const MRZ_CHARSET = /[^A-Z0-9<]/g;
const CHECK_WEIGHTS = [7, 3, 1];

const TO_DIGIT = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8' };
const TO_ALPHA = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 6: 'G', 8: 'B' };

function charValue(ch) {
  if (ch === '<') return 0;
  if (ch >= '0' && ch <= '9') return ch.charCodeAt(0) - 48;
  if (ch >= 'A' && ch <= 'Z') return ch.charCodeAt(0) - 55;
  return null;
}

function computeCheckDigit(field) {
  let sum = 0;
  for (let i = 0; i < field.length; i += 1) {
    const value = charValue(field[i]);
    if (value === null) return null;
    sum += value * CHECK_WEIGHTS[i % 3];
  }
  return sum % 10;
}

function isCheckDigitValid(field, checkChar) {
  if (!/^\d$/.test(checkChar || '')) return false;
  const expected = computeCheckDigit(field);
  return expected !== null && expected === Number(checkChar);
}

function cleanMrzLine(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[«‹›»]/g, '<')
    .replace(/\s+/g, '')
    .replace(MRZ_CHARSET, '');
}

function toDigits(value) {
  return String(value)
    .split('')
    .map((ch) => TO_DIGIT[ch] || ch)
    .join('');
}

function toAlpha(value) {
  return String(value)
    .split('')
    .map((ch) => TO_ALPHA[ch] || ch)
    .join('');
}

function parseYyMmDd(yyMmDd) {
  if (!/^\d{6}$/.test(yyMmDd)) return null;
  return {
    yy: Number(yyMmDd.slice(0, 2)),
    mm: Number(yyMmDd.slice(2, 4)),
    dd: Number(yyMmDd.slice(4, 6)),
  };
}

function isRealDate(year, month, day) {
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

function ageOn(year, month, day, now) {
  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) age -= 1;
  return age;
}

function toIso(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Secolo di nascita: 19yy se l'età risultante è <= 100, altrimenti 20yy. */
function resolveBirthDate(yyMmDd, now = new Date()) {
  const parts = parseYyMmDd(yyMmDd);
  if (!parts) return null;
  const { yy, mm, dd } = parts;
  const century1900 = 1900 + yy;
  const year = isRealDate(century1900, mm, dd) && ageOn(century1900, mm, dd, now) <= 100
    ? century1900
    : 2000 + yy;
  if (!isRealDate(year, mm, dd)) return null;
  if (Date.UTC(year, mm - 1, dd) > now.getTime()) return null;
  return toIso(year, mm, dd);
}

function resolveExpiryDate(yyMmDd) {
  const parts = parseYyMmDd(yyMmDd);
  if (!parts) return null;
  const year = 2000 + parts.yy;
  if (!isRealDate(year, parts.mm, parts.dd)) return null;
  return toIso(year, parts.mm, parts.dd);
}

/** Valida un campo numerico + check digit provando le correzioni di confusione OCR. */
function readCheckedField(rawField, rawCheck) {
  const field = toDigits(rawField);
  const check = toDigits(rawCheck);
  if (/^\d+$/.test(field) && isCheckDigitValid(field, check)) {
    return { value: field, valid: true };
  }
  return { value: /^\d+$/.test(field) ? field : null, valid: false };
}

function readDocumentNumber(rawNumber, rawCheck) {
  const check = toDigits(rawCheck);
  const direct = rawNumber;
  if (isCheckDigitValid(direct, check)) return { value: direct.replace(/</g, ''), valid: true };
  const numeric = toDigits(direct);
  if (isCheckDigitValid(numeric, check)) return { value: numeric.replace(/</g, ''), valid: true };
  return { value: direct.replace(/</g, ''), valid: false };
}

function parseNames(rawLine) {
  const cleaned = toAlpha(rawLine || '');
  const [surnamePart, givenPart = ''] = cleaned.split('<<');
  const normalize = (part) => part.replace(/</g, ' ').replace(/\s+/g, ' ').trim();
  return { surname: normalize(surnamePart || ''), givenNames: normalize(givenPart) };
}

function buildResult(format, fields, extras) {
  const dobPieces = readCheckedField(fields.dob, fields.dobCheck);
  const expiryPieces = readCheckedField(fields.expiry, fields.expiryCheck);
  const docNumber = readDocumentNumber(fields.docNumber, fields.docNumberCheck);
  const birthDate = dobPieces.value ? resolveBirthDate(dobPieces.value) : null;
  const expiryDate = expiryPieces.value ? resolveExpiryDate(expiryPieces.value) : null;

  return {
    format,
    birthDate,
    expiryDate,
    documentNumber: docNumber.value,
    sex: ['M', 'F'].includes(fields.sex) ? fields.sex : null,
    issuingCountry: toAlpha(fields.issuing || '').replace(/</g, ''),
    checks: {
      birthDate: dobPieces.valid && Boolean(birthDate),
      expiryDate: expiryPieces.valid && Boolean(expiryDate),
      documentNumber: docNumber.valid,
      composite: extras.compositeValid,
    },
    ...extras.names,
  };
}

function scoreResult(result) {
  const { checks } = result;
  return (
    (checks.birthDate ? 8 : 0) +
    (checks.documentNumber ? 3 : 0) +
    (checks.expiryDate ? 2 : 0) +
    (checks.composite ? 4 : 0) +
    (result.birthDate ? 1 : 0)
  );
}

function parseTd3(line1, line2) {
  const l2 = line2;
  const compositeValid =
    l2.length === 44 &&
    isCheckDigitValid(
      l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43),
      toDigits(l2[43])
    );
  const names = line1 && /^P/.test(line1) ? parseNames(line1.slice(5)) : {};
  return buildResult(
    'TD3',
    {
      docNumber: l2.slice(0, 9),
      docNumberCheck: l2[9],
      issuing: l2.slice(10, 13),
      dob: l2.slice(13, 19),
      dobCheck: l2[19],
      sex: l2[20],
      expiry: l2.slice(21, 27),
      expiryCheck: l2[27],
    },
    { compositeValid, names }
  );
}

function parseTd1(line1, line2, line3) {
  let compositeValid = false;
  if (line1 && line1.length === 30 && line2.length === 30) {
    const composite =
      line1.slice(5, 30) + line2.slice(0, 7) + line2.slice(8, 15) + line2.slice(18, 29);
    compositeValid = isCheckDigitValid(composite, toDigits(line2[29]));
  }
  const names = line3 ? parseNames(line3) : {};
  return buildResult(
    'TD1',
    {
      docNumber: line1 ? line1.slice(5, 14) : '',
      docNumberCheck: line1 ? line1[14] : '',
      issuing: line1 ? line1.slice(2, 5) : '',
      dob: line2.slice(0, 6),
      dobCheck: line2[6],
      sex: line2[7],
      expiry: line2.slice(8, 14),
      expiryCheck: line2[14],
    },
    { compositeValid, names }
  );
}

/**
 * Cerca nel testo OCR le righe MRZ e restituisce il miglior risultato interpretabile.
 * @returns {null | object} oggetto con `checks.birthDate === true` solo se la data è validata dal check digit.
 */
function parseMrzFromText(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map(cleanMrzLine)
    .filter((line) => line.length >= 26);

  let best = null;
  const consider = (candidate) => {
    if (!candidate || !candidate.birthDate) return;
    if (!best || scoreResult(candidate) > scoreResult(best)) best = candidate;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.length >= 40 && line.length <= 48) {
      consider(parseTd3(lines[i - 1] || '', line));
    }
    if (line.length >= 27 && line.length <= 33) {
      consider(parseTd1(lines[i - 1] || '', line, lines[i + 1] || ''));
    }
  }

  return best;
}

module.exports = {
  computeCheckDigit,
  isCheckDigitValid,
  cleanMrzLine,
  resolveBirthDate,
  resolveExpiryDate,
  parseMrzFromText,
};