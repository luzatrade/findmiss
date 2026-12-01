-- Consensi legali registrazione
CREATE TABLE "user_legal_consents" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "terms_version" TEXT NOT NULL DEFAULT '1.0',
    "accepted_terms_at" TIMESTAMPTZ NOT NULL,
    "accepted_vexatious_clauses_at" TIMESTAMPTZ NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_legal_consents_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "user_legal_consents_user_id_idx" ON "user_legal_consents"("user_id");
CREATE INDEX "user_legal_consents_created_at_idx" ON "user_legal_consents"("created_at");

ALTER TABLE "user_legal_consents" ADD CONSTRAINT "user_legal_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Dati legali su annuncio (hosting / audit)
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "uploader_ip" TEXT;
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "uploader_user_agent" TEXT;
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "terms_accepted_at" TIMESTAMPTZ;
ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "terms_version" TEXT;