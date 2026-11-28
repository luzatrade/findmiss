import crypto from 'crypto'

const INDEXING_SCOPE = 'https://www.googleapis.com/auth/indexing'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const PUBLISH_URL = 'https://indexing.googleapis.com/v3/urlNotifications:publish'

function base64Url(input) {
  return Buffer.from(input).toString('base64url')
}

export function parseGoogleServiceAccountFromEnv() {
  const raw = process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON
  if (!raw || !String(raw).trim()) return null
  try {
    const json = JSON.parse(raw)
    if (!json.client_email || !json.private_key) return null
    return json
  } catch {
    return null
  }
}

export function isGoogleIndexingEnabled() {
  if (process.env.GOOGLE_INDEXING_ENABLED === 'false') return false
  return Boolean(parseGoogleServiceAccountFromEnv())
}

function signJwt(serviceAccount) {
  const now = Math.floor(Date.now() / 1000)
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = base64Url(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: INDEXING_SCOPE,
      aud: TOKEN_URL,
      exp: now + 3600,
      iat: now,
    })
  )
  const unsigned = `${header}.${payload}`
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(unsigned)
    .sign(serviceAccount.private_key, 'base64url')
  return `${unsigned}.${signature}`
}

export async function getGoogleIndexingAccessToken(serviceAccount) {
  const assertion = signJwt(serviceAccount)
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Token Google Indexing non ottenuto')
  }
  return data.access_token
}

/**
 * @param {'URL_UPDATED'|'URL_DELETED'} type
 */
export async function publishUrlToGoogleIndexing(url, type = 'URL_UPDATED', serviceAccount) {
  const account = serviceAccount || parseGoogleServiceAccountFromEnv()
  if (!account) {
    throw new Error('Service account Google Indexing non configurato')
  }
  const token = await getGoogleIndexingAccessToken(account)
  const res = await fetch(PUBLISH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url, type }),
  })
  const text = await res.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = { raw: text }
  }
  return { ok: res.ok, status: res.status, body }
}

export async function publishManyToGoogleIndexing(urls, type = 'URL_UPDATED') {
  const results = []
  for (const url of urls) {
    try {
      const result = await publishUrlToGoogleIndexing(url, type)
      results.push({ url, ...result })
    } catch (error) {
      results.push({ url, ok: false, status: 0, body: { error: error.message } })
    }
    // Evita burst: API quota ~200/giorno; pausa minima tra richieste
    await new Promise((r) => setTimeout(r, 250))
  }
  return results
}