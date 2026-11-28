import { SITE_URL } from './seo'

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'

export function indexNowConfig() {
  const key = process.env.INDEXNOW_KEY
  if (!key || !String(key).trim()) return null
  let host
  try {
    host = new URL(SITE_URL).host
  } catch {
    host = 'www.findmiss.it'
  }
  return {
    key: key.trim(),
    host,
    keyLocation: `${SITE_URL.replace(/\/$/, '')}/${encodeURIComponent(key.trim())}.txt`,
  }
}

export function isIndexNowEnabled() {
  if (process.env.INDEXNOW_ENABLED === 'false') return false
  return Boolean(indexNowConfig())
}

export async function submitUrlsToIndexNow(urls) {
  const config = indexNowConfig()
  if (!config) {
    throw new Error('IndexNow non configurato (INDEXNOW_KEY mancante)')
  }
  const urlList = (urls || []).filter((u) => typeof u === 'string' && u.startsWith('https://'))
  if (urlList.length === 0) {
    return { ok: true, status: 204, submitted: 0 }
  }

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: config.host,
      key: config.key,
      keyLocation: config.keyLocation,
      urlList: urlList.slice(0, 10_000),
    }),
  })

  return {
    ok: res.ok,
    status: res.status,
    submitted: urlList.length,
  }
}