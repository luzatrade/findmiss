export const LEGAL_BRAND_NAME = 'Findmiss'
export const LEGAL_CONTACT_EMAIL = 'support@findmiss.it'
export const TERMS_VERSION = '1.3'
export const LEGAL_LAST_UPDATED = 'Dicembre 2026'

/** Gestore del servizio (titolare del trattamento). */
export const LEGAL_OPERATOR_NAME = 'Fine Host'
export const LEGAL_VAT_ID = '03324910805'

/** Sede: solo Stato (senza indirizzo stradale pubblico). */
export const LEGAL_COUNTRY = 'Italia'

/** Punto di contatto unico DSA, abusi, privacy GDPR */
export const LEGAL_DSA_CONTACT_LABEL = 'Contatto & Segnalazioni (DSA / Abusi / Privacy)'

export const LEGAL_PAGES = {
  terms: '/termini-e-condizioni',
  privacy: '/privacy-policy',
  cookies: '/cookie-policy',
  contentCompliance: '/conformita-contenuti',
  security: '/sicurezza',
}

export function formatLegalOperatorAddress() {
  return LEGAL_COUNTRY
}

export function formatLegalOperatorLine() {
  return `${LEGAL_OPERATOR_NAME} — P.IVA ${LEGAL_VAT_ID} — ${formatLegalOperatorAddress()}`
}