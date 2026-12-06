import { getApiUrl } from './runtime-api'

const API_URL = getApiUrl()

export const REPORT_REASONS = [
  {
    value: 'nudita_vietate',
    label: 'Presenza di nudità o contenuti espliciti vietati',
  },
  { value: 'contenuto_illecito', label: 'Contenuto illecito' },
  { value: 'violazione_diritti', label: 'Violazione diritti di terzi' },
  { value: 'spam_altro', label: 'Spam o altro' },
]

export async function submitListingReport({ listingId, reason, details }) {
  const res = await fetch(`${API_URL}/listing-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      listing_id: listingId,
      reason,
      details: details || undefined,
    }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Invio segnalazione non riuscito')
  }
  return data.data
}

import { TERMS_VERSION } from './legal'

export { TERMS_VERSION }

/** Payload inviato al backend quando l'inserzionista dichiara conformità contenuti. */
export function buildPublisherTermsPayload() {
  return {
    terms_accepted: true,
    terms_accepted_at: new Date().toISOString(),
    terms_version: TERMS_VERSION,
  }
}

export const REASON_LABELS = Object.fromEntries(
  REPORT_REASONS.map((r) => [r.value, r.label])
)

export const PUBLISHER_TERMS_LABEL =
  'Dichiaro di aver letto e accettato il Regolamento Annunci, confermo che i testi e le immagini non contengono nudità o materiale esplicito e mi assumo ogni responsabilità legale manlevando il gestore del sito.'

export { PUBLISHER_FORM_GUIDANCE } from './publisherFormGuidance'