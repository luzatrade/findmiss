import { getApiUrl } from './runtime-api'

const API_URL = getApiUrl()

export async function fetchAgeVerificationStatus(token) {
  const res = await fetch(`${API_URL}/age-verification/status`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Impossibile leggere lo stato verifica')
  }
  return data.data
}

function appendFile(form, field, file, filename) {
  if (!file) return
  form.append(field, file, filename)
}

/**
 * Invia i frame già validati e ritagliati dal client. Compatibile con la firma precedente
 * (`documentFile`, `selfieFile`, `livenessFiles`, `birthDate`).
 */
export async function submitAgeVerification({
  token,
  documentType = 'id_card',
  documentFront,
  documentBack = null,
  selfie,
  livenessFrames,
  birthDate,
  documentFile,
  selfieFile,
  livenessFiles,
}) {
  const front = documentFront || documentFile
  const selfieImage = selfie || selfieFile
  const frames = livenessFrames || livenessFiles || []

  const form = new FormData()
  form.append('document_type', documentType)
  if (birthDate) form.append('birth_date', birthDate)
  appendFile(form, 'document', front, 'document-front.jpg')
  appendFile(form, 'document_back', documentBack, 'document-back.jpg')
  appendFile(form, 'selfie', selfieImage, 'selfie.jpg')
  frames.forEach((frame, index) => appendFile(form, 'liveness', frame, `frame-${index}.jpg`))

  const res = await fetch(`${API_URL}/age-verification`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok || !data?.success) {
    const err = new Error(data?.error || 'Verifica non riuscita')
    err.code = data?.code
    err.step = data?.step
    err.status = res.status
    err.retryAfter = data?.retry_after
    throw err
  }
  return data.data
}

export function isAdultVerified(user) {
  return Boolean(user?.is_adult_verified)
}
