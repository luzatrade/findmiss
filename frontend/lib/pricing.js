const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Codici tecnici salvati nel DB (seed) → testo mostrato in admin e in /payments */
export const PREMIUM_FEATURE_LABELS_IT = {
  boost: 'Boost visibilità annunci',
  priority: 'Priorità in elenco e ricerca',
  analytics: 'Statistiche avanzate',
  top_page: 'Posizionamento in prima pagina',
  badge_vip: 'Badge VIP sul profilo',
  support_priority: 'Supporto prioritario',
  visibility: 'Visibilità aumentata',
  stats: 'Statistiche di base',
}

/** Inserimento rapido in admin (chiave interna + etichetta italiana) */
export const PREMIUM_FEATURE_CATALOG = [
  { key: 'boost', label: PREMIUM_FEATURE_LABELS_IT.boost },
  { key: 'priority', label: PREMIUM_FEATURE_LABELS_IT.priority },
  { key: 'analytics', label: PREMIUM_FEATURE_LABELS_IT.analytics },
  { key: 'top_page', label: PREMIUM_FEATURE_LABELS_IT.top_page },
  { key: 'badge_vip', label: PREMIUM_FEATURE_LABELS_IT.badge_vip },
  { key: 'support_priority', label: PREMIUM_FEATURE_LABELS_IT.support_priority },
]

const ITALIAN_TO_KEY = Object.fromEntries(
  Object.entries(PREMIUM_FEATURE_LABELS_IT).map(([key, label]) => [label.toLowerCase(), key])
)

export function featureLabelItalian(feature) {
  const raw = String(feature || '').trim()
  if (!raw) return ''
  const asKey = raw.toLowerCase()
  if (PREMIUM_FEATURE_LABELS_IT[asKey]) return PREMIUM_FEATURE_LABELS_IT[asKey]
  return raw
}

/** Per textarea admin: mostra sempre italiano */
export function featuresToDisplayLines(features) {
  return parsePlanFeatures(features).map(featureLabelItalian)
}

/** Salva nel DB le etichette italiane (leggibili ovunque) */
export function featuresFromDisplayInput(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function appendCatalogFeature(currentFeatures, catalogKey) {
  const label = PREMIUM_FEATURE_LABELS_IT[catalogKey]
  if (!label) return currentFeatures
  const lines = featuresToDisplayLines(currentFeatures)
  if (lines.some((line) => line.toLowerCase() === label.toLowerCase())) {
    return lines
  }
  return [...lines, label]
}

export function isPersistedId(id) {
  return typeof id === 'string' && UUID_RE.test(id)
}

export function parsePlanFeatures(raw) {
  if (Array.isArray(raw)) return raw.map(String)
  if (!raw) return []
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {
      return raw.split('\n').map((line) => line.trim()).filter(Boolean)
    }
  }
  return []
}

export function normalizeAdminPlan(plan) {
  const name = plan?.name || 'Piano'
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  return {
    id: plan.id,
    name,
    slug,
    price: Number(plan.price) || 0,
    duration_days: Number(plan.duration ?? plan.duration_days) || 30,
    features: parsePlanFeatures(plan.features),
    is_active: plan.is_active !== false,
    plan_type: plan.plan_type || 'monthly',
    daily_exits: Number(plan.daily_exits) || 0,
  }
}

export function normalizeAdminBoost(boost) {
  return {
    id: boost.id,
    slug: boost.slug,
    name: boost.name || 'Boost',
    description: boost.description || '',
    price: Number(boost.price) || 0,
    duration_hours: Number(boost.duration_hours) || 24,
    multiplier: Number(boost.multiplier) || 1.5,
    icon: boost.icon || '⚡',
    is_active: boost.is_active !== false,
    sort_order: Number(boost.sort_order) || 0,
  }
}

export function normalizePublicPlan(plan, index) {
  const features = parsePlanFeatures(plan.features)
  const name = plan.name || 'Piano'
  const level = name.toLowerCase()
  let color = 'gray'
  if (level.includes('vip')) color = 'amber'
  else if (level.includes('premium') || level.includes('mensile')) color = 'purple'

  const period =
    Number(plan.duration) >= 28 ? '/mese' : plan.duration ? `/${plan.duration} giorni` : ''

  return {
    id: plan.id,
    name,
    price: Number(plan.price) || 0,
    period,
    color,
    popular: index === 1,
    features: features.map((item) => ({
      text: featureLabelItalian(item),
      included: true,
    })),
  }
}