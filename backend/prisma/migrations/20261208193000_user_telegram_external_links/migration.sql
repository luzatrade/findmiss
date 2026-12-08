-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "telegram_visible" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "external_links" JSONB;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "external_links_visible" BOOLEAN NOT NULL DEFAULT false;