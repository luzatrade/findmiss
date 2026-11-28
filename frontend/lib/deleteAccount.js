import { getApiUrl } from './runtime-api'

const API_URL = getApiUrl()

/**
 * Elimina l'account dell'utente loggato (richiede password).
 */
export async function deleteAccountWithPassword(token, password) {
  if (!token) throw new Error('Accesso richiesto')
  if (!password) throw new Error('Inserisci la password per confermare')

  const res = await fetch(`${API_URL}/users/account`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ password }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Eliminazione account non riuscita')
  }
  return data
}

export function clearLocalSession() {
  if (typeof window === 'undefined') return
  localStorage.removeItem('token')
  localStorage.removeItem('refreshToken')
  localStorage.removeItem('user')
  localStorage.removeItem('settings')
}