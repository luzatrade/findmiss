import { getApiUrl } from './runtime-api'
import { fetchCitiesForSeo, SITE_URL, absoluteUrl } from './seo'
import { getItalianCities } from './italianCities'
import { isListingPubliclyIndexable } from './publicListingSeo'

/** URL pubbliche in sitemap (stesso set usato per ping indicizzazione). */
export const STATIC_INDEX_PATHS = [
  '/',
  '/citta',
  '/filtri',
  '/reels',
  '/stories',
  '/policy',
  '/privacy-policy',
  '/faq',
  '/sicurezza',
  '/come-funziona',
  '/termini-e-condizioni',
  '/cookie-policy',
  '/conformita-contenuti',
]

export async function fetchActiveAnnouncementsForIndex() {
  const items = []
  const limit = 100
  let page = 1
  let pages = 1

  try {
    while (page <= pages && page <= 50) {
      const res = await fetch(`${getApiUrl()}/announcements?page=${page}&limit=${limit}&sort=recent`, {
        cache: 'no-store',
      })
      if (!res.ok) break
      const data = await res.json()
      if (!data?.success || !Array.isArray(data.data)) break

      for (const item of data.data) {
        if (item?.id == null) continue
        if (item.status != null && !isListingPubliclyIndexable(item.status)) continue
        items.push({
          id: item.id,
          updatedAt: item.updated_at || item.created_at || null,
        })
      }

      pages = Number(data.pagination?.pages) || 1
      page += 1
    }
  } catch {
    // API non disponibile
  }

  const seen = new Set()
  return items.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export function profileUrl(id) {
  return absoluteUrl(`/profile/${id}`)
}

export function cityUrl(slug) {
  return absoluteUrl(`/citta/${slug}`)
}

/**
 * Elenco URL indicizzabili con metadati leggeri.
 * @returns {Promise<Array<{ url: string, kind: 'static'|'city'|'profile', updatedAt?: string|null }>>}
 */
export async function collectIndexableUrls() {
  const out = []

  for (const path of STATIC_INDEX_PATHS) {
    out.push({ url: absoluteUrl(path), kind: 'static', updatedAt: null })
  }

  const citiesFromApi = await fetchCitiesForSeo(200)
  const cities = citiesFromApi.length > 0 ? citiesFromApi : getItalianCities()
  for (const city of cities) {
    if (!city?.slug) continue
    out.push({ url: cityUrl(city.slug), kind: 'city', updatedAt: null })
  }

  const announcements = await fetchActiveAnnouncementsForIndex()
  for (const item of announcements) {
    out.push({
      url: profileUrl(item.id),
      kind: 'profile',
      updatedAt: item.updatedAt,
    })
  }

  return out
}

/**
 * Priorità per Indexing API (quota giornaliera limitata).
 */
/** Slot UTC nel giorno corrente (es. ogni 15 min → 0..95). */
export function getUtcDaySlot(intervalMinutes = 14) {
  const pace = Math.max(1, Number(intervalMinutes) || 15)
  const now = new Date()
  const dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const minutesSinceMidnight = (now.getTime() - dayStart) / 60000
  return Math.floor(minutesSinceMidnight / pace)
}

export function indexingSlotsPerUtcDay(intervalMinutes = 15) {
  const pace = Math.max(1, Number(intervalMinutes) || 15)
  return Math.floor((24 * 60) / pace)
}

/**
 * Sceglie un URL casuale (pesato: profili > città > statiche).
 */
export function pickRandomIndexableUrl(entries) {
  if (!entries?.length) return null
  const weights = entries.map((e) => {
    if (e.kind === 'profile') return 5
    if (e.kind === 'city') return 2
    return 1
  })
  const total = weights.reduce((sum, w) => sum + w, 0)
  let ticket = Math.floor(Math.random() * total)
  for (let i = 0; i < entries.length; i += 1) {
    ticket -= weights[i]
    if (ticket < 0) return entries[i].url
  }
  return entries[entries.length - 1].url
}

export function prioritizeUrlsForIndexing(entries, { maxUrls = 80, recentHours = 48 } = {}) {
  const cutoff = Date.now() - recentHours * 60 * 60 * 1000
  const staticAndHub = entries.filter((e) => e.kind === 'static' || e.kind === 'city')
  const recentProfiles = entries.filter((e) => {
    if (e.kind !== 'profile') return false
    if (!e.updatedAt) return true
    const t = new Date(e.updatedAt).getTime()
    return !Number.isNaN(t) && t >= cutoff
  })
  const olderProfiles = entries.filter(
    (e) => e.kind === 'profile' && !recentProfiles.includes(e)
  )

  const ordered = [
    ...recentProfiles,
    ...staticAndHub.filter((e) => e.kind === 'static'),
    ...staticAndHub.filter((e) => e.kind === 'city').slice(0, 40),
    ...olderProfiles,
  ]

  const seen = new Set()
  const urls = []
  for (const entry of ordered) {
    if (seen.has(entry.url)) continue
    seen.add(entry.url)
    urls.push(entry.url)
    if (urls.length >= maxUrls) break
  }
  return urls
}

export { SITE_URL }