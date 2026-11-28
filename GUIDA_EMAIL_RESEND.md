# Email (Resend) — verifica account e reset password

## Railway (obbligatorio in produzione)

| Variabile | Esempio |
|-----------|---------|
| `RESEND_API_KEY` | `re_...` |
| `RESEND_FROM_EMAIL` | `Find Miss <noreply@findmiss.it>` |
| `FRONTEND_URL` | `https://www.findmiss.it` |
| `EMAIL_VERIFICATION_REQUIRED` | `true` (default) |

Dopo il deploy eseguire le migrazioni (`email_tokens`).

## Locale

`backend/.env.local` con le stesse variabili (vedi `.env.local.example`).

Senza chiave in dev le email vengono solo loggate in console.

## Flusso

1. **Registrazione** → email con link `/auth/verify-email?token=...`
2. **Login** bloccato finché `is_verified` (admin esclusi)
3. **Password dimenticata** → `/auth/forgot-password` → link reset 1h
4. **Rinvio verifica** → `POST /api/auth/resend-verification`

## Resend dashboard

Verificare il dominio `findmiss.it` per usare `noreply@findmiss.it`. In sandbox usare `onboarding@resend.dev` come mittente.