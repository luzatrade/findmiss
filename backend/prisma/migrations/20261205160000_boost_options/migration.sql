CREATE TABLE IF NOT EXISTS "boost_options" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(65,30) NOT NULL,
    "duration_hours" INTEGER NOT NULL DEFAULT 24,
    "multiplier" DOUBLE PRECISION NOT NULL DEFAULT 1.5,
    "icon" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "boost_options_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "boost_options_slug_key" ON "boost_options"("slug");

INSERT INTO "boost_options" ("id", "slug", "name", "description", "price", "duration_hours", "multiplier", "icon", "is_active", "sort_order", "created_at", "updated_at")
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'boost_24h', 'Boost 24h', 'Aumenta la visibilità del tuo annuncio per 24 ore', 9.99, 24, 2, '⚡', true, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('b0000000-0000-4000-8000-000000000002', 'boost_week', 'Boost Settimanale', 'Posizionamento premium per 7 giorni', 29.99, 168, 3, '🚀', true, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('b0000000-0000-4000-8000-000000000003', 'highlight', 'Highlight', 'Bordo colorato e badge speciale', 4.99, 72, 1.5, '✨', true, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;