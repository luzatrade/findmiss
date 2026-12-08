import { isListingPubliclyIndexable } from '../publicListingSeo'

describe('isListingPubliclyIndexable', () => {
  test('only active is indexable', () => {
    expect(isListingPubliclyIndexable('active')).toBe(true)
    expect(isListingPubliclyIndexable('pending')).toBe(false)
    expect(isListingPubliclyIndexable('suspended')).toBe(false)
    expect(isListingPubliclyIndexable('draft')).toBe(false)
  })
})