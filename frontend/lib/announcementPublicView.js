const ANNOUNCEMENT_PRICE_FIELDS = [
  'price',
  'price_30min',
  'price_1hour',
  'price_2hour',
  'price_night',
  'price_videochat',
]

export function stripAnnouncementPricing(entity) {
  if (entity == null || typeof entity !== 'object') return entity
  if (Array.isArray(entity)) return entity.map(stripAnnouncementPricing)
  const out = { ...entity }
  for (const key of ANNOUNCEMENT_PRICE_FIELDS) {
    delete out[key]
  }
  return out
}