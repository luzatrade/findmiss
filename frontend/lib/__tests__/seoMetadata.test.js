import {
  faqJsonLd,
  filtriMetadataFromSearchParams,
  resolveListingCity,
  webPageJsonLd,
} from '../seo'
import { SITE_FAQ } from '../siteFaq'

describe('faqJsonLd', () => {
  test('builds FAQPage schema from site faq', () => {
    const ld = faqJsonLd(SITE_FAQ)
    expect(ld['@type']).toBe('FAQPage')
    expect(ld.mainEntity.length).toBe(SITE_FAQ.length)
  })
})

describe('resolveListingCity', () => {
  test('uses Online for virtual without city', () => {
    expect(
      resolveListingCity({ category: { slug: 'virtual' }, city: null })
    ).toBe('Online')
  })

  test('prefers API city name', () => {
    expect(
      resolveListingCity({
        category: { slug: 'virtual' },
        city: { name: 'Milano' },
      })
    ).toBe('Milano')
  })
})

describe('webPageJsonLd', () => {
  test('links to website and organization ids', () => {
    const ld = webPageJsonLd({
      title: 'Test',
      description: 'Desc',
      path: '/faq',
    })
    expect(ld['@type']).toBe('WebPage')
    expect(ld.isPartOf['@id']).toContain('#website')
    expect(ld.publisher['@id']).toContain('#organization')
  })
})

describe('filtriMetadataFromSearchParams', () => {
  test('indexes clean /filtri', () => {
    const meta = filtriMetadataFromSearchParams({})
    expect(meta.robots.index).toBe(true)
    expect(meta.alternates.canonical).toContain('/filtri')
  })

  test('noindexes faceted city search', () => {
    const meta = filtriMetadataFromSearchParams({ city: 'Milano' })
    expect(meta.robots.index).toBe(false)
    expect(meta.title).toMatch(/Milano/)
  })
})