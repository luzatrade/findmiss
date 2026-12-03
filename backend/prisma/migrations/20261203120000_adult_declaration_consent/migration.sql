-- Dichiarazione 18+ distinta (registrazione)
ALTER TABLE "user_legal_consents" ADD COLUMN IF NOT EXISTS "accepted_adult_declaration_at" TIMESTAMPTZ;