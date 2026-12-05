# Pulizia database (senza terminale)

Serve **una sola volta** (o quando vuoi ripulire annunci di test).

## Passo 1 — Copia la connessione al database da Railway

1. Apri **https://railway.app** e fai login.
2. Apri il **progetto** dove gira l’API di Findmiss (`api.findmiss.it`).
3. Nella schermata del progetto vedi dei **blocchi** (servizi). Clicca sul blocco **PostgreSQL** (database), **non** sul blocco del server Node/backend.
4. Vai sulla scheda **Variables** (o **Connect** → **Postgres connection URL**).
5. Trova la variabile **`DATABASE_URL`** (o “Postgres connection URL”).
6. Clicca l’**icona dell’occhio** per mostrare il valore, poi **Copy** (copia tutta la stringa: inizia con `postgresql://`).

## Passo 2 — Incolla il secret su GitHub

1. Apri **https://github.com/luzatrade/findmiss**
2. Clicca **Settings** (Impostazioni del repository).
3. Menu a sinistra: **Secrets and variables** → **Actions**.
4. **New repository secret**
   - **Name:** `DATABASE_URL` (identico, maiuscole incluse)
   - **Secret:** incolla ciò che hai copiato da Railway
5. **Add secret**

## Passo 3 — Avvia la pulizia con un click

1. Su GitHub, scheda **Actions**
2. A sinistra clicca **DB maintenance**
3. A destra **Run workflow** → menu **Branch: main** → pulsante verde **Run workflow**
4. Attendi ~1–2 minuti: se tutto ok, le righe sono verdi.

Fatto. Non devi installare nulla sul computer.

## Se qualcosa va in rosso

- **Manca DATABASE_URL:** ripeti il passo 2.
- **Errore di connessione:** in Railway controlla di aver copiato l’URL dal Postgres **dello stesso progetto** del backend live.