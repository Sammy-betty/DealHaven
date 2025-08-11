-- Phase 2 — Multi-tenancy model
-- Create enum for tenant roles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'tenant_role' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.tenant_role AS ENUM ('admin', 'manager', 'agent', 'accountant');
  END IF;
END$$;

-- Tenants table
CREATE TABLE IF NOT EXISTS public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenants_created_by ON public.tenants(created_by);

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies for idempotency
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenants' AND policyname='Members can view tenant') THEN
    EXECUTE 'DROP POLICY "Members can view tenant" ON public.tenants';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenants' AND policyname='Admins manage tenant') THEN
    EXECUTE 'DROP POLICY "Admins manage tenant" ON public.tenants';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenants' AND policyname='Authenticated can create tenant') THEN
    EXECUTE 'DROP POLICY "Authenticated can create tenant" ON public.tenants';
  END IF;
END $$;

-- Memberships helper functions (created before policies use them)
CREATE OR REPLACE FUNCTION public.is_tenant_member(p_tenant uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public','pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships m
    WHERE m.tenant_id = p_tenant
      AND m.user_id = auth.uid()
      AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_role(p_tenant uuid, p_role public.tenant_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public','pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships m
    WHERE m.tenant_id = p_tenant
      AND m.user_id = auth.uid()
      AND m.role = p_role
      AND m.status = 'active'
  );
$$;

-- Profiles table (display data keyed by user_id)
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY,
  display_name text,
  avatar_url text,
  company text,
  title text,
  phone text,
  locale text DEFAULT 'en-US',
  timezone text DEFAULT 'UTC',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Users manage own profile') THEN
    EXECUTE 'DROP POLICY "Users manage own profile" ON public.profiles';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Users view own profile') THEN
    EXECUTE 'DROP POLICY "Users view own profile" ON public.profiles';
  END IF;
END $$;

CREATE POLICY "Users view own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users manage own profile"
  ON public.profiles
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Memberships table
CREATE TABLE IF NOT EXISTS public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tenant_id uuid NOT NULL,
  role public.tenant_role NOT NULL DEFAULT 'agent',
  status text NOT NULL DEFAULT 'active',
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_memberships_user ON public.memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_memberships_tenant ON public.memberships(tenant_id);
CREATE INDEX IF NOT EXISTS idx_memberships_role ON public.memberships(role);

ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='memberships' AND policyname='Members can view memberships in tenant') THEN
    EXECUTE 'DROP POLICY "Members can view memberships in tenant" ON public.memberships';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='memberships' AND policyname='Admins manage memberships') THEN
    EXECUTE 'DROP POLICY "Admins manage memberships" ON public.memberships';
  END IF;
END $$;

CREATE POLICY "Members can view memberships in tenant"
  ON public.memberships
  FOR SELECT
  USING (is_tenant_member(tenant_id));

CREATE POLICY "Admins manage memberships"
  ON public.memberships
  FOR ALL
  USING (has_tenant_role(tenant_id, 'admin'))
  WITH CHECK (has_tenant_role(tenant_id, 'admin'));

-- Tenant branding
CREATE TABLE IF NOT EXISTS public.tenant_branding (
  tenant_id uuid PRIMARY KEY,
  company_name text,
  logo_url text,
  primary_color text,
  secondary_color text,
  accent_color text,
  domain text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_branding ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenant_branding' AND policyname='Members can view tenant branding') THEN
    EXECUTE 'DROP POLICY "Members can view tenant branding" ON public.tenant_branding';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenant_branding' AND policyname='Admins & managers manage tenant branding') THEN
    EXECUTE 'DROP POLICY "Admins & managers manage tenant branding" ON public.tenant_branding';
  END IF;
END $$;

CREATE POLICY "Members can view tenant branding"
  ON public.tenant_branding
  FOR SELECT
  USING (is_tenant_member(tenant_id));

CREATE POLICY "Admins & managers manage tenant branding"
  ON public.tenant_branding
  FOR ALL
  USING (has_tenant_role(tenant_id, 'admin') OR has_tenant_role(tenant_id, 'manager'))
  WITH CHECK (has_tenant_role(tenant_id, 'admin') OR has_tenant_role(tenant_id, 'manager'));

-- Tenant settings
CREATE TABLE IF NOT EXISTS public.tenant_settings (
  tenant_id uuid PRIMARY KEY,
  timezone text DEFAULT 'UTC',
  locale text DEFAULT 'en-US',
  currency text DEFAULT 'USD',
  date_format text DEFAULT 'yyyy-MM-dd',
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  notifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_settings ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenant_settings' AND policyname='Members can view tenant settings') THEN
    EXECUTE 'DROP POLICY "Members can view tenant settings" ON public.tenant_settings';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tenant_settings' AND policyname='Admins & managers manage tenant settings') THEN
    EXECUTE 'DROP POLICY "Admins & managers manage tenant settings" ON public.tenant_settings';
  END IF;
END $$;

CREATE POLICY "Members can view tenant settings"
  ON public.tenant_settings
  FOR SELECT
  USING (is_tenant_member(tenant_id));

CREATE POLICY "Admins & managers manage tenant settings"
  ON public.tenant_settings
  FOR ALL
  USING (has_tenant_role(tenant_id, 'admin') OR has_tenant_role(tenant_id, 'manager'))
  WITH CHECK (has_tenant_role(tenant_id, 'admin') OR has_tenant_role(tenant_id, 'manager'));

-- Triggers for updated_at (reuse existing function if present)
CREATE TRIGGER trg_update_tenants_updated_at
BEFORE UPDATE ON public.tenants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_update_memberships_updated_at
BEFORE UPDATE ON public.memberships
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_update_tenant_branding_updated_at
BEFORE UPDATE ON public.tenant_branding
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_update_tenant_settings_updated_at
BEFORE UPDATE ON public.tenant_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- When a tenant is created, make creator an admin member and seed defaults
CREATE OR REPLACE FUNCTION public.on_tenant_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public','pg_temp'
AS $$
BEGIN
  INSERT INTO public.memberships(tenant_id, user_id, role, status)
  VALUES (NEW.id, NEW.created_by, 'admin', 'active')
  ON CONFLICT (tenant_id, user_id)
  DO UPDATE SET role = EXCLUDED.role, status = EXCLUDED.status, updated_at = now();

  INSERT INTO public.tenant_branding(tenant_id, company_name)
  VALUES (NEW.id, COALESCE(NEW.name, 'New Tenant'))
  ON CONFLICT (tenant_id) DO NOTHING;

  INSERT INTO public.tenant_settings(tenant_id)
  VALUES (NEW.id)
  ON CONFLICT (tenant_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_tenant_created ON public.tenants;
CREATE TRIGGER trg_on_tenant_created
AFTER INSERT ON public.tenants
FOR EACH ROW EXECUTE FUNCTION public.on_tenant_created();

-- Tenants policies (after functions exist)
CREATE POLICY "Members can view tenant"
  ON public.tenants
  FOR SELECT
  USING (is_tenant_member(id));

CREATE POLICY "Admins manage tenant"
  ON public.tenants
  FOR UPDATE
  USING (has_tenant_role(id, 'admin'));

CREATE POLICY "Authenticated can create tenant"
  ON public.tenants
  FOR INSERT
  WITH CHECK (created_by = auth.uid());
