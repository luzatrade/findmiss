/**
 * Validazione server-side: niente tariffe/compensi né testo esplicito vietato.
 */

const PRICE_PATTERNS = [
  /\b\d+\s*€/i,
  /€\s*\d+/i,
  /\b\d+\s*(euro|eur)\b/i,
  /\b(euro|eur)\s*\d+/i,
  /\/\s*h\b/i,
  /\b(l'|all')?ora\b/i,
  /\bora\b.*\b\d+/i,
  /\btariff[aeo]?\b/i,
  /\bcompens[oi]\b/i,
  /\blistino\b/i,
  /\bprezz[oi]\b.*\b(ora|h|incontro|servizio)/i,
  /\b\d+\s*vu\b/i,
  /\b[12]\s*vu\b/i,
  /\brose\b.*\b\d+/i,
  /\b\d+\s*rose\b/i,
];

const EXPLICIT_KEYWORDS = [
  'pompino',
  'sesso anale',
  'sesso orale',
  'fisting',
  'scopata',
  'scopare',
  'pornograf',
  'hardcore',
  'cumshot',
  'orgia',
  'escort a pagamento',
  'prestazione sessuale',
  'servizio sessuale',
  'massaggio completo',
  'massaggio fino',
  'happy ending',
  'full service',
  'gfe a pagamento',
];

function normalizeText(value) {
  if (value == null) return '';
  return String(value)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAny(text, patterns) {
  return patterns.some((re) => re.test(text));
}

function matchesKeyword(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

/**
 * @param {{ title?: string, description?: string, stage_name?: string, bio?: string }} fields
 * @returns {{ ok: true } | { ok: false, error: string, field?: string }}
 */
function validatePublisherContent(fields = {}) {
  const entries = [
    ['titolo', fields.title],
    ['nome d\'arte', fields.stage_name],
    ['descrizione', fields.description],
    ['bio', fields.bio],
  ];

  for (const [label, raw] of entries) {
    const text = normalizeText(raw);
    if (!text) continue;

    if (matchesAny(text, PRICE_PATTERNS)) {
      return {
        ok: false,
        field: label,
        error:
          'Non è consentito indicare tariffe, compensi o listini (€, /h, VU, rose, ecc.). Il servizio è solo hosting di annunci.',
      };
    }

    if (matchesKeyword(text, EXPLICIT_KEYWORDS)) {
      return {
        ok: false,
        field: label,
        error:
          'Il testo contiene termini non consentiti dal Regolamento annunci (niente contenuti pornografici espliciti né prestazioni a pagamento).',
      };
    }
  }

  return { ok: true };
}

module.exports = {
  validatePublisherContent,
  PRICE_PATTERNS,
  EXPLICIT_KEYWORDS,
};