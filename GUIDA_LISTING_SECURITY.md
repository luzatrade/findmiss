# Logging pubblicazione e segnalazioni annunci

## Stack attuale (produzione)

FindMiss usa **PostgreSQL su Railway** + **Prisma** (non Supabase live). Le stesse tabelle e regole sono implementate via API:

| Tabella Prisma | Uso |
|----------------|-----|
| `listing_security_logs` | IP, user-agent, termini alla creazione / attivazione annuncio |
| `listing_reports` | Segnalazioni pubbliche (`reason`, `status`) |
| `user_legal_consents` | Consensi registrazione (termini + artt. 1341-1342) |
| `announcements.uploader_*` | IP, user-agent e terms sulla riga annuncio |

### Creazione annuncio

`POST /api/announcements` (autenticato) accetta opzionale:

- `terms_accepted_at` (ISO o implicito `now`)
- `terms_version` (default env `TERMS_VERSION`, es. `1.0`)

IP da `x-forwarded-for` / `x-real-ip` (`trust proxy` attivo su Express).

### Segnalazioni (equivalente RLS INSERT pubblico)

`POST /api/listing-reports`

```json
{
  "listing_id": "<uuid annuncio>",
  "reason": "nudita_vietate | contenuto_illecito | altro",
  "details": "testo opzionale"
}
```

### Admin only

- `GET /api/admin/listing-reports?status=pending&limit=50`
- `PATCH /api/admin/listing-reports/:id` body `{ "status": "removed" | "dismissed" | "pending" }`
- `GET /api/admin/listing-security-logs?listing_id=...`

## Supabase (migrazione opzionale)

File: `supabase/migrations/20261201120000_listing_security_and_reports.sql`

- `listing_id` → FK su `announcements(id)`
- RLS: INSERT segnalazioni per `anon` + `authenticated`; SELECT/UPDATE reports solo admin (`is_findmiss_admin()` da JWT `app_metadata.role`)
- Security logs: INSERT auth/service_role; SELECT admin

Esegui nel SQL Editor Supabase solo se il DB annunci è lo stesso progetto Supabase.

## Migrazione Railway

Dopo deploy: `npx prisma migrate deploy` (cartella `backend`).