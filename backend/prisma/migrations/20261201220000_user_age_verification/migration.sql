ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_adult_verified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "age_verified_at" TIMESTAMPTZ;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "age_verification_ref_hash" TEXT;

CREATE INDEX IF NOT EXISTS "users_is_adult_verified_idx" ON "users"("is_adult_verified");