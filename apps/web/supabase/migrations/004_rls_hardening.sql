-- ═══════════════════════════════════════════════════════════════
-- Hideout Nepal — Row Level Security Hardening & Function Search Path
-- Migration: 004_rls_hardening
--
-- Auth architecture note:
--   Hideout Nepal uses Clerk for user/admin authentication. All
--   authenticated writes, admin routes, and cron jobs execute on the
--   server with SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS).
--   The public anon key is used strictly for read-only public content.
--
-- This migration is idempotent and safe to run in the Supabase SQL Editor
-- (project sjeomddwywboxvjzmpvu).
-- ═══════════════════════════════════════════════════════════════

-- ─── 1. Public-read content tables added after 002_rls_policies ──

-- Adventures: public read of published rows only; writes via service_role
DO $$
BEGIN
  IF to_regclass('public.adventures') IS NOT NULL THEN
    ALTER TABLE public.adventures ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "adventures_public_read" ON public.adventures;
    CREATE POLICY "adventures_public_read"
      ON public.adventures FOR SELECT
      TO anon, authenticated
      USING (is_published = TRUE);
  END IF;
END $$;

-- Guides: public read of published rows only; writes via service_role
DO $$
BEGIN
  IF to_regclass('public.guides') IS NOT NULL THEN
    ALTER TABLE public.guides ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "guides_public_read" ON public.guides;
    CREATE POLICY "guides_public_read"
      ON public.guides FOR SELECT
      TO anon, authenticated
      USING (published_at IS NOT NULL);
  END IF;
END $$;

-- Pricing config: public read of active rows (used by /plan/budget); writes via service_role
DO $$
BEGIN
  IF to_regclass('public.pricing_config') IS NOT NULL THEN
    ALTER TABLE public.pricing_config ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "pricing_config_public_read" ON public.pricing_config;
    CREATE POLICY "pricing_config_public_read"
      ON public.pricing_config FOR SELECT
      TO anon, authenticated
      USING (is_active = TRUE);
  END IF;
END $$;

-- Exchange rates: public read of cached FX rates; writes via service_role
DO $$
BEGIN
  IF to_regclass('public.exchange_rates') IS NOT NULL THEN
    ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "exchange_rates_public_read" ON public.exchange_rates;
    CREATE POLICY "exchange_rates_public_read"
      ON public.exchange_rates FOR SELECT
      TO anon, authenticated
      USING (TRUE);
  END IF;
END $$;

-- ─── 2. Private / Sensitive / Internal tables (service_role only) ─
-- Enabling RLS with no anon/authenticated policies blocks all direct
-- PostgREST API access while server-side createAdminClient() continues
-- to work seamlessly.

DO $$
DECLARE
  tbl TEXT;
  pol RECORD;
  private_tables TEXT[] := ARRAY[
    'social_tokens',        -- OAuth access & refresh tokens (CRITICAL)
    'social_posts',         -- Internal social studio queue & drafts
    'inquiries',            -- Customer PII (names, emails, phones, messages)
    'subscribers',          -- Newsletter PII (emails, IP hashes, tokens)
    'affiliate_clicks',     -- Internal analytics & IP hashes
    'ai_usage',             -- Per-user AI rate-limit logs
    'discovery_candidates', -- Admin discovery pipeline
    'import_candidates',    -- Admin bulk-import pipeline
    'operators'             -- Internal partner/operator contact records
  ];
BEGIN
  FOREACH tbl IN ARRAY private_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      -- Remove any overly permissive legacy anon/authenticated policies if present
      FOR pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = tbl
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
      END LOOP;
    END IF;
  END LOOP;
END $$;

-- ─── 3. Remove overly permissive "always true" write policy ──────
-- /api/itineraries now writes via server-side createAdminClient() after
-- rate-limiting and Zod validation, so direct anon INSERT is no longer needed.

DO $$
BEGIN
  IF to_regclass('public.itineraries') IS NOT NULL THEN
    DROP POLICY IF EXISTS "itineraries_anon_insert" ON public.itineraries;
  END IF;
END $$;

-- ─── 4. Ensure RLS is enabled on all core tables from 001/002 ───

DO $$
DECLARE
  tbl TEXT;
  core_tables TEXT[] := ARRAY[
    'profiles',
    'provinces',
    'destinations',
    'transport_routes',
    'treks',
    'trek_stages',
    'hidden_gems',
    'itineraries',
    'reviews',
    'safety_alerts',
    'festivals'
  ];
BEGIN
  FOREACH tbl IN ARRAY core_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    END IF;
  END LOOP;
END $$;

-- ─── 5. Harden function search_path (fixes Security Advisor alerts)

DO $$
BEGIN
  IF to_regprocedure('public.is_admin()') IS NOT NULL THEN
    ALTER FUNCTION public.is_admin() SET search_path = public;
  END IF;
  IF to_regprocedure('public.handle_new_user()') IS NOT NULL THEN
    ALTER FUNCTION public.handle_new_user() SET search_path = public;
  END IF;
  IF to_regprocedure('public.update_destination_rating()') IS NOT NULL THEN
    ALTER FUNCTION public.update_destination_rating() SET search_path = public;
  END IF;
  IF to_regprocedure('public.set_updated_at()') IS NOT NULL THEN
    ALTER FUNCTION public.set_updated_at() SET search_path = public;
  END IF;
  IF to_regprocedure('public.nearby_destinations(double precision, double precision, double precision, integer)') IS NOT NULL THEN
    ALTER FUNCTION public.nearby_destinations(double precision, double precision, double precision, integer)
      SET search_path = public, extensions;
  END IF;
END $$;

-- ─── Verification query (run manually in SQL Editor to audit) ───
-- SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND c.relkind = 'r'
--   AND c.relname <> 'spatial_ref_sys'
-- ORDER BY c.relrowsecurity ASC, c.relname ASC;
