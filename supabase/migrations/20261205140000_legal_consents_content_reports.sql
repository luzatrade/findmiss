-- Allineamento Supabase: legal_consents + content_reports (DSA)

CREATE TABLE IF NOT EXISTS public.legal_consents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  terms_version TEXT NOT NULL DEFAULT '2026-12',
  accepted_1341_1342 BOOLEAN NOT NULL DEFAULT false,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS legal_consents_user_id_idx ON public.legal_consents(user_id);

CREATE TABLE IF NOT EXISTS public.content_reports (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  profile_id TEXT NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  notes TEXT,
  reporter_ip TEXT,
  user_agent TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'removed', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS content_reports_profile_id_idx ON public.content_reports(profile_id);
CREATE INDEX IF NOT EXISTS content_reports_status_idx ON public.content_reports(status);

ALTER TABLE public.legal_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY legal_consents_insert_service
  ON public.legal_consents FOR INSERT TO service_role WITH CHECK (true);

CREATE POLICY legal_consents_select_admin
  ON public.legal_consents FOR SELECT TO authenticated
  USING (public.is_findmiss_admin() OR auth.role() = 'service_role');

CREATE POLICY content_reports_insert_public
  ON public.content_reports FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY content_reports_select_admin
  ON public.content_reports FOR SELECT TO authenticated
  USING (public.is_findmiss_admin());

CREATE POLICY content_reports_update_admin
  ON public.content_reports FOR UPDATE TO authenticated
  USING (public.is_findmiss_admin()) WITH CHECK (public.is_findmiss_admin());