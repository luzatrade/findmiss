/** Stati annuncio indicizzabili / visibili nel feed pubblico. */
export const INDEXABLE_LISTING_STATUS = 'active'

const NON_PUBLIC_STATUSES = new Set([
  'pending',
  'suspended',
  'removed',
  'expired',
  'draft',
  'paused',
])

export function isListingPubliclyIndexable(status) {
  return status === INDEXABLE_LISTING_STATUS
}

export function isListingHiddenFromPublic(status) {
  if (!status) return true
  return status !== INDEXABLE_LISTING_STATUS
}

export function isListingNonPublicStatus(status) {
  return NON_PUBLIC_STATUSES.has(status)
}