import {
  featureLabelItalian,
  featuresToDisplayLines,
  PREMIUM_FEATURE_CATALOG,
} from '../lib/pricing'

describe('pricing feature labels', () => {
  test('maps seed keys to Italian', () => {
    expect(featureLabelItalian('boost')).toBe('Boost visibilità annunci')
    expect(featureLabelItalian('top_page')).toBe('Posizionamento in prima pagina')
    expect(featureLabelItalian('support_priority')).toBe('Supporto prioritario')
  })

  test('catalog covers main premium keys', () => {
    const keys = PREMIUM_FEATURE_CATALOG.map((row) => row.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'boost',
        'priority',
        'analytics',
        'top_page',
        'badge_vip',
        'support_priority',
      ])
    )
  })

  test('featuresToDisplayLines translates JSON array', () => {
    const lines = featuresToDisplayLines(
      JSON.stringify(['boost', 'priority', 'badge_vip'])
    )
    expect(lines[0]).toContain('Boost')
    expect(lines[1]).toContain('Priorità')
    expect(lines[2]).toContain('Badge VIP')
  })
})