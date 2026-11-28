# Indicizzazione automatica Find Miss

Pipeline per notificare Google (Indexing API), IndexNow (Bing/Yandex) e ping sitemap, senza modificare auth, annunci o API backend.

## Componenti

| Pezzo | Percorso |
|-------|----------|
| Raccolta URL (stesso set della sitemap) | `frontend/lib/indexableUrls.js` |
| Google Indexing API | `frontend/lib/googleIndexing.js` |
| IndexNow | `frontend/lib/indexNow.js` |
| Cron HTTP (Vercel, **~ogni 14 min**) | `GET /api/cron/search-index` — **1 URL random**/run, max **100/giorno** |
| Script manuale | `frontend/scripts/run-search-index.mjs` |

## 1. Google Search Console + service account

Il file JSON che hai (es. `findmiss-aea1f8c42beb.json`) è un **account di servizio**:

- **Email:** `indexfindmiss@findmiss.iam.gserviceaccount.com`
- **Non committare mai** il JSON nel repository (chiave privata).

### Passi

1. [Google Search Console](https://search.google.com/search-console) → proprietà **https://www.findmiss.it**
2. Impostazioni → **Utenti e autorizzazioni** → Aggiungi utente → incolla l’email del service account → ruolo **Proprietario** (o almeno autorizzato all’Indexing API).
3. Su Vercel → progetto `findmiss` → Environment Variables (Production):
   - `GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON` = contenuto **intero** del file JSON (una riga, valid JSON)
   - `GOOGLE_INDEXING_ENABLED` = `true`
   - `CRON_SECRET` = stringa casuale lunga (es. `openssl rand -hex 32`)
   - `INDEXING_PACE_MINUTES` = `15` (allineato al cron)
   - `INDEXING_DAILY_MAX` = `100` (con 15 min → max effettivo **96** invii/24h; per 100 usa pace `14` e cron `*/14 * * * *`)

### Sicurezza

Se il JSON è stato condiviso in chat o in repository, **ruota la chiave** in Google Cloud Console (IAM → service account → nuova chiave) e aggiorna la variabile su Vercel. Elimina le chiavi vecchie.

## 2. IndexNow (opzionale, Bing / Yandex)

1. Genera una chiave es. `openssl rand -hex 16`
2. Crea `frontend/public/<chiave>.txt` con **solo** il testo della chiave (es. `public/a1b2c3....txt` → contenuto `a1b2c3...`)
3. Vercel:
   - `INDEXNOW_KEY` = la stessa chiave
   - `INDEXNOW_ENABLED` = `true`

Verifica: `https://www.findmiss.it/<chiave>.txt` deve essere leggibile.

## 3. Cron Vercel

In `frontend/vercel.json`:

```json
"crons": [{ "path": "/api/cron/search-index", "schedule": "*/14 * * * *" }]
```

Vercel invia `Authorization: Bearer <CRON_SECRET>`. Senza `CRON_SECRET` in produzione il cron risponde 401.

## 4. Cosa invia ogni run (~ogni 14 minuti, ≈15 min “a ore”)

1. Calcolo slot UTC del giorno; se ≥ `INDEXING_DAILY_MAX` → skip
2. Raccolta URL (come sitemap)
3. **Un URL scelto a caso** (peso maggiore su profili)
4. Google `URL_UPDATED` + IndexNow (se attivi) solo per quell’URL
5. Ping sitemap **solo al primo slot** del giorno (00:00–00:14 UTC)

## 5. Test manuale

Dopo deploy e variabili:

```bash
cd frontend
CRON_SECRET='...' BASE_URL=https://www.findmiss.it node scripts/run-search-index.mjs
```

Risposta JSON con `google.okCount`, `indexNow`, `sitemapPing`.

## 6. Yandex

File di verifica già in `public/yandex_12b50a11e7b658ca.html`. In Yandex Webmaster: aggiungi sito e sitemap `https://www.findmiss.it/sitemap.xml`. IndexNow copre anche Yandex se abilitato.

## Limiti e aspettative

- L’Indexing API **non garantisce** l’indicizzazione; accelera la scoperta per URL consentiti dalla proprietà GSC.
- I profili nuovi finiscono in cima grazie a `updated_at` dall’API annunci.
- `robots.txt` blocca `/api/cron/` ai crawler pubblici.