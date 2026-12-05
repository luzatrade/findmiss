import { buildLoggedInMenuItems } from '../lib/loggedInMenuItems'

describe('buildLoggedInMenuItems', () => {
  it('non mostra voci da inserzionista ai visitatori', () => {
    const items = buildLoggedInMenuItems({ role: 'user' })
    const labels = items.map((i) => i.label)
    expect(labels).not.toContain('I miei annunci')
    expect(labels).not.toContain('Pubblica storia')
    expect(labels).not.toContain('Carica reel')
    expect(labels).toContain('Preferiti')
    expect(labels).not.toContain('Messaggi')
  })

  it('mostra pubblicazione agli inserzionisti', () => {
    const items = buildLoggedInMenuItems({ role: 'advertiser' })
    const labels = items.map((i) => i.label)
    expect(labels).toContain('I miei annunci')
    expect(labels).toContain('Pubblica storia')
    expect(labels).toContain('Carica reel')
  })
})