/** Ruoli che possono pubblicare annunci, media, storie, reel. */
export function canPublishContent(role) {
  return role === 'advertiser' || role === 'admin'
}

export const PUBLISHER_DENIED_MESSAGE =
  'Solo gli inserzionisti possono pubblicare contenuti e caricare media. Registrati come inserzionista per continuare.'

export function readStoredUserRole() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return null
    return JSON.parse(raw)?.role ?? null
  } catch {
    return null
  }
}

export function assertCanPublishFromStorage() {
  const role = readStoredUserRole()
  if (!canPublishContent(role)) {
    throw new Error(PUBLISHER_DENIED_MESSAGE)
  }
}