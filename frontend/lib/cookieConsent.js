export const COOKIE_CONSENT_KEY = 'cookie_consent_v1'

export function getCookieConsent() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function setCookieConsent(value) {
  if (typeof window === 'undefined') return
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ ...value, at: new Date().toISOString() }))
}