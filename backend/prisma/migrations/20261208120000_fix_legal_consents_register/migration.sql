-- Registrazione: allineamento legal_consents (colonne legacy NOT NULL non popolate da Prisma)

ALTER TABLE "legal_consents" ADD COLUMN IF NOT EXISTS "accepted_terms_at" TIMESTAMPTZ;
ALTER TABLE "legal_consents" ADD COLUMN IF NOT EXISTS "accepted_vexatious_clauses_at" TIMESTAMPTZ;

UPDATE "legal_consents"
SET
  "accepted_terms_at" = COALESCE("accepted_terms_at", "accepted_adult_declaration_at", "created_at", NOW()),
  "accepted_vexatious_clauses_at" = COALESCE(
    "accepted_vexatious_clauses_at",
    CASE WHEN "accepted_1341_1342" THEN "created_at" ELSE "created_at" END,
    "created_at",
    NOW()
  )
WHERE "accepted_terms_at" IS NULL OR "accepted_vexatious_clauses_at" IS NULL;

ALTER TABLE "legal_consents" ALTER COLUMN "accepted_terms_at" DROP NOT NULL;
ALTER TABLE "legal_consents" ALTER COLUMN "accepted_vexatious_clauses_at" DROP NOT NULL;

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone_verified_at" TIMESTAMP(3);
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone_verified_e164" TEXT;