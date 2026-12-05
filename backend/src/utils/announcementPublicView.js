/** Campi tariffa/incontro non esposti nelle API pubbliche (policy scenario A). */
const ANNOUNCEMENT_PRICE_FIELDS = [
  'price',
  'price_30min',
  'price_1hour',
  'price_2hour',
  'price_night',
  'price_videochat',
]

function stripAnnouncementPricing(entity) {
  if (entity == null || typeof entity !== 'object') return entity
  if (Array.isArray(entity)) return entity.map(stripAnnouncementPricing)
  const out = { ...entity }
  for (const key of ANNOUNCEMENT_PRICE_FIELDS) {
    delete out[key]
  }
  return out
}

/** Forza null su create/update indipendentemente dal body client. */
function nullAnnouncementPricingInData(data) {
  if (!data || typeof data !== 'object') return data
  const out = { ...data }
  for (const key of ANNOUNCEMENT_PRICE_FIELDS) {
    if (key !== 'price') out[key] = null
  }
  delete out.price
  return out
}

module.exports = {
  ANNOUNCEMENT_PRICE_FIELDS,
  stripAnnouncementPricing,
  nullAnnouncementPricingInData,
}