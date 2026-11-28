import { canPublishContent, PUBLISHER_DENIED_MESSAGE } from '../lib/roles'

describe('canPublishContent', () => {
  it('consente advertiser e admin', () => {
    expect(canPublishContent('advertiser')).toBe(true)
    expect(canPublishContent('admin')).toBe(true)
  })

  it('nega utenti visitatori', () => {
    expect(canPublishContent('user')).toBe(false)
    expect(canPublishContent(undefined)).toBe(false)
  })

  it('messaggio di errore localizzato', () => {
    expect(PUBLISHER_DENIED_MESSAGE).toMatch(/inserzionist/i)
  })
})