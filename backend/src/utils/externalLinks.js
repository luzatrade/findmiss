const MAX_LINKS = 3;
const MAX_URL_LENGTH = 2048;

function normalizeExternalLinksInput(raw) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return [];
  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'Link non validi (formato errato)' };
    }
  }
  if (!Array.isArray(list)) {
    return { ok: false, error: 'I link devono essere un elenco' };
  }
  const urls = [];
  for (const item of list) {
    if (item === null || item === undefined || item === '') continue;
    const url = String(item).trim();
    if (!url) continue;
    if (url.length > MAX_URL_LENGTH) {
      return { ok: false, error: 'Un link è troppo lungo' };
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, error: `Link non valido: ${url.slice(0, 80)}` };
    }
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Ogni link deve iniziare con https://' };
    }
    urls.push(parsed.toString());
    if (urls.length > MAX_LINKS) {
      return { ok: false, error: `Massimo ${MAX_LINKS} link` };
    }
  }
  return { ok: true, value: urls };
}

module.exports = { normalizeExternalLinksInput, MAX_LINKS };