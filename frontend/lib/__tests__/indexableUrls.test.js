import { prioritizeUrlsForIndexing } from '../indexableUrls'

describe('prioritizeUrlsForIndexing', () => {
  test('prefers recent profiles then static', () => {
    const now = new Date().toISOString()
    const old = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    const entries = [
      { url: 'https://www.findmiss.it/', kind: 'static' },
      { url: 'https://www.findmiss.it/profile/1', kind: 'profile', updatedAt: now },
      { url: 'https://www.findmiss.it/profile/2', kind: 'profile', updatedAt: old },
    ]
    const urls = prioritizeUrlsForIndexing(entries, { maxUrls: 10, recentHours: 48 })
    expect(urls[0]).toContain('/profile/1')
    expect(urls).toContain('https://www.findmiss.it/')
  })
})