-- Supabase reference (RLS) — allineato a Prisma/Railway

CREATE TABLE IF NOT EXISTS public.user_legal_consents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  terms_version TEXT NOT NULL DEFAULT '1.0',
  accepted_terms_at TIMESTAMPTZ NOT NULL,
  accepted_vexatious_clauses_at TIMESTAMPTZ NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_legal_consents_user_id_idx ON public.user_legal_consents(user_id);

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS uploader_ip TEXT,
  ADD COLUMN IF NOT EXISTS uploader_user_agent TEXT,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version TEXT;

-- Aggiorna reason (nuove categorie; mantiene compatibilità con valori legacy)
ALTER TABLE public.listing_reports DROP CONSTRAINT IF EXISTS listing_reports_reason_check;
ALTER TABLE public.listing_reports ADD CONSTRAINT listing_reports_reason_check
  CHECK (reason IN (
    'nudita_vietate',
    'contenuto_illecito',
    'violazione_diritti',
    'spam_altro',
    'altro'
  ));

ALTER TABLE public.user_legal_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_legal_consents_insert_service
  ON public.user_legal_consents
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY user_legal_consents_select_admin
  ON public.user_legal_consents
  FOR SELECT
  TO authenticated
  USING (public.is_findmiss_admin() OR auth.role() = 'service_role');