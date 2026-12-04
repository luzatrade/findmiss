export const LEGAL_BRAND_NAME = 'Findmiss'
export const LEGAL_CONTACT_EMAIL = 'supportfindmiss@gmail.com'
export const TERMS_VERSION = '1.1'
export const LEGAL_LAST_UPDATED = 'Dicembre 2026'

/** Gestore del servizio (titolare del trattamento). */
export const LEGAL_OPERATOR_NAME = 'Fine Host'
export const LEGAL_VAT_ID = '03324910805'

export const LEGAL_ADDRESS = {
  street: 'Via Caprera 20',
  cap: '89125',
  city: 'Reggio Calabria',
  province: 'RC',
  country: 'Italia',
}

/** Abbonamenti a pagamento: attivare quando Stripe è in produzione. */
export const PAYMENTS_ENABLED = false

/** Punto di contatto unico DSA, abusi, privacy GDPR */
export const LEGAL_DSA_CONTACT_LABEL = 'Contatto & Segnalazioni (DSA / Abusi / Privacy)'

export const LEGAL_PAGES = {
  terms: '/termini-e-condizioni',
  privacy: '/privacy-policy',
  cookies: '/cookie-policy',
  contentCompliance: '/conformita-contenuti',
}

export function formatLegalOperatorAddress() {
  const { street, cap, city, province, country } = LEGAL_ADDRESS
  return `${street}, ${cap} ${city} (${province}), ${country}`
}

export function formatLegalOperatorLine() {
  return `${LEGAL_OPERATOR_NAME} — P.IVA ${LEGAL_VAT_ID} — ${formatLegalOperatorAddress()}`
}