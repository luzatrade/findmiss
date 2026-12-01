-- FindMiss: logging sicurezza pubblicazione + segnalazioni (Supabase / PostgreSQL)
-- listing_id → tabella applicativa "announcements" (annunci)

CREATE TABLE IF NOT EXISTS public.listing_security_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  listing_id TEXT NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  uploader_ip TEXT,
  user_agent TEXT,
  terms_accepted_at TIMESTAMPTZ,
  terms_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS listing_security_logs_listing_id_idx ON public.listing_security_logs(listing_id);
CREATE INDEX IF NOT EXISTS listing_security_logs_created_at_idx ON public.listing_security_logs(created_at);

CREATE TABLE IF NOT EXISTS public.listing_reports (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  listing_id TEXT NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  reporter_ip TEXT,
  reason TEXT NOT NULL CHECK (reason IN ('nudita_vietate', 'contenuto_illecito', 'altro')),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'removed', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS listing_reports_listing_id_idx ON public.listing_reports(listing_id);
CREATE INDEX IF NOT EXISTS listing_reports_status_idx ON public.listing_reports(status);

-- RLS
ALTER TABLE public.listing_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_security_logs ENABLE ROW LEVEL SECURITY;

-- Chiunque (anche anonimo) può inviare una segnalazione
CREATE POLICY listing_reports_insert_public
  ON public.listing_reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Solo admin: leggere e aggiornare segnalazioni
-- Adatta la funzione al tuo modello (es. profiles.role = 'admin' o JWT app_metadata)
CREATE OR REPLACE FUNCTION public.is_findmiss_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

CREATE POLICY listing_reports_select_admin
  ON public.listing_reports
  FOR SELECT
  TO authenticated
  USING (public.is_findmiss_admin());

CREATE POLICY listing_reports_update_admin
  ON public.listing_reports
  FOR UPDATE
  TO authenticated
  USING (public.is_findmiss_admin())
  WITH CHECK (public.is_findmiss_admin());

-- Security logs: insert da client autenticato o service role; lettura solo admin
CREATE POLICY listing_security_logs_insert_auth
  ON public.listing_security_logs
  FOR INSERT
  TO authenticated, service_role
  WITH CHECK (true);

CREATE POLICY listing_security_logs_select_admin
  ON public.listing_security_logs
  FOR SELECT
  TO authenticated, service_role
  USING (public.is_findmiss_admin() OR auth.role() = 'service_role');