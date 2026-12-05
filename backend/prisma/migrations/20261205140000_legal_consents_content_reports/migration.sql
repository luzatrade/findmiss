-- DSA audit: legal_consents + content_reports (alias migrazione da tabelle legacy)

-- listing_reports → content_reports
ALTER TABLE IF EXISTS "listing_reports" RENAME TO "content_reports";
ALTER TABLE IF EXISTS "content_reports" RENAME COLUMN "announcement_id" TO "profile_id";
ALTER TABLE IF EXISTS "content_reports" RENAME COLUMN "details" TO "notes";
ALTER TABLE "content_reports" ADD COLUMN IF NOT EXISTS "user_agent" TEXT;
ALTER TABLE "content_reports" ADD COLUMN IF NOT EXISTS "resolved_at" TIMESTAMPTZ;

-- user_legal_consents → legal_consents
ALTER TABLE IF EXISTS "user_legal_consents" RENAME TO "legal_consents";
ALTER TABLE "legal_consents" ADD COLUMN IF NOT EXISTS "accepted_1341_1342" BOOLEAN NOT NULL DEFAULT false;
UPDATE "legal_consents"
SET "accepted_1341_1342" = true
WHERE "accepted_vexatious_clauses_at" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "content_reports_profile_id_idx" ON "content_reports"("profile_id");
CREATE INDEX IF NOT EXISTS "legal_consents_user_id_idx" ON "legal_consents"("user_id");