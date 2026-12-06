# Sicurezza FindMiss — checklist produzione

Documento operativo: cosa il codice fa già e cosa configurare su Railway/Vercel/DNS.

## Già nel codice

| Area | Dettaglio |
|------|-----------|
| HTTP | `helmet`, CORS domini FindMiss, `trust proxy` |
| Auth | JWT + refresh token; password bcrypt; verifica email (se abilitata); 2FA TOTP admin |
| Rate limit | `/api/auth` (sensibili + refresh/logout), `/api/upload`, verifica età |
| DB | Prisma (query parametrizzate) |
| Upload | Auth + ruolo inserzionista; MIME whitelist; max MB; URL remoti allowlist HTTPS |
| Annunci | Log IP/UA/termini; segnalazioni + admin; gate termini publisher |
| Segreti | Mai commitare `.env` / `RAILWAY_VARIABLES.txt` — vedi `RAILWAY_VARIABLES.example.txt` e `docs/RAILWAY_SECRET_ROTATION.md` |
| Cron SEO | `CRON_SECRET` su Vercel per `/api/cron/search-index` e `/api/cron/search-deindex` |
| Deindex su quarantena | Su Railway: `PUBLIC_SITE_URL` + stesso `CRON_SECRET` per webhook dopo DSA pending |

## Variabili consigliate (Railway backend)

```env
JWT_SECRET=          # openssl rand -base64 48
JWT_REFRESH_SECRET=  # openssl rand -base64 48
CORS_ORIGIN=https://findmiss.it,https://www.findmiss.it

# Rate limit (opzionali; default già sensati)
AUTH_RATE_LIMIT_MAX=12
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_GENERAL_RATE_LIMIT_MAX=80
UPLOAD_RATE_LIMIT_MAX=40
UPLOAD_RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_DISABLED=false

AGE_RATE_LIMIT_ATTEMPTS=8
UPLOAD_MAX_MB=80
MEDIA_URL_ALLOWLIST=blob.vercel-storage.com
```

Su Vercel: `CRON_SECRET`, `NEXT_PUBLIC_API_URL`, segreti indexing/blob.

## Checklist prima del go-live / dopo incidente

- [ ] `JWT_SECRET` e `JWT_REFRESH_SECRET` lunghi e unici (no default nel codice)
- [ ] Rotazione credenziali se un file con secret è finito su Git (`docs/RAILWAY_SECRET_ROTATION.md`)
- [ ] 2FA attivo per tutti gli account admin
- [ ] `EMAIL_VERIFICATION_REQUIRED=true` in produzione (se Resend configurato)
- [ ] Backup PostgreSQL Railway attivi e test di restore almeno annuale
- [ ] `npm audit` su backend e frontend; patch dipendenze critiche
- [ ] Log Railway: monitorare picchi 401/429 su `/api/auth/login`
- [ ] DNS: considerare Cloudflare (WAF, bot fight, DDoS) davanti a `www` e `api`

## Cosa non copre il solo codice

- DDoS volumetrici → CDN/WAF (Cloudflare, Vercel edge)
- Account takeover via phishing → formazione utenti/admin
- Pentest periodico → servizio esterno consigliato per siti adulti/advertiser

## Disabilitare rate limit (solo debug breve)

`RATE_LIMIT_DISABLED=true` sul backend — **non** lasciare così in produzione.