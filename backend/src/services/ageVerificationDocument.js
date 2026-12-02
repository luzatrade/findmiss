const { getAgeVerificationConfig } = require('../config/ageVerification');
const {
  earliestIsoDate,
  normalizeDeclaredBirthDate,
  validateAdultIsoDate,
  isPastIsoDate,
} = require('./ageVerificationDates');
const { readMrz, readPrintedDates } = require('./ageVerificationOcr');

const DOCUMENT_TYPES = new Set(['id_card', 'passport']);

function failure(code, error, step) {
  return { ok: false, code, error, step };
}

/** `id_card` richiede il retro; senza `document_type` si deduce dalla presenza del retro. */
function resolveDocumentType(documentType, hasBack) {
  if (DOCUMENT_TYPES.has(documentType)) return documentType;
  return hasBack ? 'id_card' : 'passport';
}

/**
 * Estrae la data di nascita dal documento e verifica maggiore età.
 * Priorità: MRZ con check digit valido > MRZ non validata confermata dal testo stampato > solo testo stampato (fallback).
 */
async function analyzeDocument({ frontBuffer, backBuffer, documentType, declaredBirthDate }) {
  const cfg = getAgeVerificationConfig();
  const isIdCard = documentType === 'id_card';
  const mrzBuffer = isIdCard ? backBuffer : frontBuffer;
  const mrzStep = isIdCard ? 'back' : 'front';
  const missingMessage = isIdCard
    ? 'Impossibile leggere la data di nascita: riprova il retro del documento con più luce e senza riflessi'
    : 'Impossibile leggere la zona MRZ del passaporto: riprova con più luce e senza riflessi';

  const { mrz } = await readMrz(mrzBuffer);

  let birthDate = null;
  let source = null;

  if (mrz?.checks.birthDate) {
    birthDate = mrz.birthDate;
    source = 'mrz';
  } else {
    const printed = await readPrintedDates(frontBuffer);
    if (mrz?.birthDate && printed.includes(mrz.birthDate)) {
      birthDate = mrz.birthDate;
      source = 'mrz_confirmed_by_text';
    } else if (cfg.allowFrontOcrFallback && printed.length > 0) {
      birthDate = earliestIsoDate(printed);
      source = 'front_text';
    }
  }

  if (!birthDate) {
    return failure('OCR_BIRTHDATE_MISSING', missingMessage, mrzStep);
  }

  if (cfg.rejectExpiredDocument && mrz?.checks.expiryDate && isPastIsoDate(mrz.expiryDate)) {
    return failure('DOCUMENT_EXPIRED', 'Il documento risulta scaduto', 'front');
  }

  if (declaredBirthDate) {
    const declaredIso = normalizeDeclaredBirthDate(declaredBirthDate);
    if (!declaredIso) {
      return failure('BIRTHDATE_INVALID', 'Data di nascita non valida', 'age');
    }
    if (declaredIso !== birthDate) {
      return failure(
        'BIRTHDATE_MISMATCH',
        'La data sul documento non coincide con quella dichiarata',
        'age'
      );
    }
  }

  const adult = validateAdultIsoDate(birthDate);
  if (!adult.ok) {
    return failure(adult.code, adult.error, 'age');
  }

  return { ok: true, birthDate, source, age: adult.age };
}

module.exports = {
  analyzeDocument,
  resolveDocumentType,
  DOCUMENT_TYPES,
};