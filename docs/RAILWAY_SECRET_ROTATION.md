# Rotazione secret dopo rimozione da Git

Il file `RAILWAY_VARIABLES.txt` conteneva credenziali reali ed è stato **rimosso dal repository**.

## Azioni obbligatorie su Railway (tuo account)

1. **Postgres** → Reset password oppure nuovo utente → aggiorna `DATABASE_URL` sul servizio **backend**.
2. **JWT_SECRET** e **JWT_REFRESH_SECRET** → genera nuove stringhe lunghe (es. `openssl rand -base64 48`) e sostituiscile nelle Variables del backend.
3. **Redeploy** del servizio backend dopo ogni cambio.
4. Gli utenti con sessioni attive dovranno **ri-accedere** dopo rotazione JWT.

## Verifica

- `https://api.findmiss.it/api/test` → `ok`
- Login e registrazione su produzione

## Mai più in Git

Usa solo `RAILWAY_VARIABLES.example.txt` come elenco nomi variabili.