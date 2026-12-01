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

export async function submitAgeVerification({ token, birthDate, documentFile, selfieFile, livenessFiles }) {
  const form = new FormData()
  form.append('birth_date', birthDate)
  form.append('document', documentFile)
  form.append('selfie', selfieFile)
  for (const file of livenessFiles) {
    form.append('liveness', file)
  }

  const res = await fetch(`${API_URL}/age-verification`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    const err = new Error(data.error || 'Verifica non riuscita')
    err.code = data.code
    throw err
  }
  return data.data
}

export function isAdultVerified(user) {
  return Boolean(user?.is_adult_verified)
}