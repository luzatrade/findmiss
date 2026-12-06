import { SITE_URL } from '../lib/seo'

/** Route private o flussi autenticati — non indicizzare. */
const PRIVATE_PREFIXES = [
  '/admin',
  '/auth',
  '/settings',
  '/saved',
  '/my-announcements',
  '/payments',
  '/menu',
  '/profile/edit',
  '/verify-age',
  '/announcements/new',
  '/stories/create',
  '/api/',
]

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/profile/', '/citta/', '/announcements/'],
        disallow: [
          ...PRIVATE_PREFIXES,
          '/announcements/*/edit',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}