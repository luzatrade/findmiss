import { collectIndexableUrls } from '../lib/indexableUrls'
import { SITE_URL } from '../lib/seo'

const staticMeta = {
  '/': { changeFrequency: 'daily', priority: 1 },
  '/citta': { changeFrequency: 'weekly', priority: 0.85 },
  '/filtri': { changeFrequency: 'weekly', priority: 0.7 },
  '/reels': { changeFrequency: 'daily', priority: 0.6 },
  '/stories': { changeFrequency: 'daily', priority: 0.6 },
  '/policy': { changeFrequency: 'monthly', priority: 0.4 },
  '/privacy-policy': { changeFrequency: 'monthly', priority: 0.5 },
  '/faq': { changeFrequency: 'monthly', priority: 0.55 },
  '/come-funziona': { changeFrequency: 'monthly', priority: 0.55 },
  '/conformita-contenuti': { changeFrequency: 'monthly', priority: 0.55 },
  '/sicurezza': { changeFrequency: 'monthly', priority: 0.55 },
  '/termini-e-condizioni': { changeFrequency: 'yearly', priority: 0.45 },
  '/cookie-policy': { changeFrequency: 'yearly', priority: 0.4 },
}

export default async function sitemap() {
  const fallbackDate = new Date()
  const entries = await collectIndexableUrls()

  return entries.map((entry) => {
    const path = entry.url.replace(SITE_URL, '') || '/'
    const meta = staticMeta[path] || {}
    const changeFrequency =
      meta.changeFrequency ||
      (entry.kind === 'profile' ? 'daily' : entry.kind === 'city' ? 'daily' : 'weekly')
    const priority =
      meta.priority ?? (entry.kind === 'profile' ? 0.9 : entry.kind === 'city' ? 0.8 : 0.5)

    return {
      url: entry.url,
      lastModified: entry.updatedAt ? new Date(entry.updatedAt) : fallbackDate,
      changeFrequency,
      priority,
    }
  })
}