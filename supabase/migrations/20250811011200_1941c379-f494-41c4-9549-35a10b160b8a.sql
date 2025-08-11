-- Phase 2: Core entities for multi-tenancy CRM
-- Safe enum creation helpers
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_role') THEN
    CREATE TYPE public.tenant_role AS ENUM ('admin','manager','agent','accountant');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'property_media_type') THEN
    CREATE TYPE public.property_media_type AS ENUM ('photo','video','3d');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_type') THEN
    CREATE TYPE public.activity_type AS ENUM ('note','call','email','meeting');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_channel') THEN
    CREATE TYPE public.notification_channel AS ENUM ('email','sms','in_app');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_signed_status') THEN
    CREATE TYPE public.document_signed_status AS ENUM ('draft','sent','signed','declined');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'property_type') THEN
    CREATE TYPE public.property_type AS ENUM ('res','com','rent','sale');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'integration_type') THEN
    CREATE TYPE public.integration_type AS ENUM ('stripe','twilio','google','microsoft','docusign');
  END IF;
END $$;

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.is_tenant_member(p_tenant uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships m
    WHERE m.tenant_id = p_tenant
      AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_role(p_tenant uuid, p_role public.tenant_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships m
    WHERE m.tenant_id = p_tenant
      AND m.user_id = auth.uid()
      AND m.role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_tenant_role(p_tenant uuid, p_roles public.tenant_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships m
    WHERE m.tenant_id = p_tenant
      AND m.user_id = auth.uid()
      AND m.role = ANY(p_roles)
  );
$$;

-- Core tables
CREATE TABLE IF NOT EXISTS public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  type public.property_type NOT NULL,
  address text,
  geo jsonb,
  price_rent numeric,
  status text DEFAULT 'active',
  description text,
  features jsonb DEFAULT '{}'::jsonb,
  owner_info jsonb,
  assigned_agent_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.property_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  type public.property_media_type NOT NULL,
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  source text,
  full_name text,
  email text,
  phone text,
  interests jsonb,
  score integer,
  owner_id uuid,
  status text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  full_name text,
  email text,
  phone text,
  address jsonb,
  preferences jsonb,
  assigned_agent_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  actor_id uuid,
  entity_type text,
  entity_id uuid,
  type public.activity_type NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL,
  buyer_client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  seller_client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  stage text DEFAULT 'new',
  expected_close date,
  value numeric,
  probability integer,
  assigned_to uuid,
  checklist jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.property_showings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  property_id uuid REFERENCES public.properties(id) ON DELETE CASCADE,
  with_client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  agent_id uuid,
  start_ts timestamptz NOT NULL,
  end_ts timestamptz NOT NULL,
  location text,
  status text,
  external_calendar_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  entity_type text,
  entity_id uuid,
  filename text NOT NULL,
  storage_path text NOT NULL,
  mime text,
  size integer,
  signed_status public.document_signed_status DEFAULT 'draft',
  signer_info jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  deal_id uuid REFERENCES public.deals(id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'draft',
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  processor text,
  status text,
  external_ref text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  deal_id uuid REFERENCES public.deals(id) ON DELETE CASCADE,
  agent_id uuid,
  split numeric,
  amount numeric,
  status text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid,
  channel public.notification_channel NOT NULL,
  template_key text,
  payload jsonb,
  status text,
  scheduled_for timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  thread_id uuid,
  from_user_id uuid NOT NULL,
  to_user_id uuid,
  body text NOT NULL,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  type public.integration_type NOT NULL,
  status text NOT NULL DEFAULT 'inactive',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_properties_tenant ON public.properties(tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_tenant ON public.leads(tenant_id);
CREATE INDEX IF NOT EXISTS idx_clients_tenant ON public.clients(tenant_id);
CREATE INDEX IF NOT EXISTS idx_activities_tenant ON public.activities(tenant_id);
CREATE INDEX IF NOT EXISTS idx_deals_tenant ON public.deals(tenant_id);
CREATE INDEX IF NOT EXISTS idx_showings_tenant ON public.property_showings(tenant_id);
CREATE INDEX IF NOT EXISTS idx_documents_tenant ON public.documents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON public.invoices(tenant_id);
CREATE INDEX IF NOT EXISTS idx_payments_tenant ON public.payments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_commissions_tenant ON public.commissions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_tenant ON public.notifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_messages_tenant ON public.messages(tenant_id);
CREATE INDEX IF NOT EXISTS idx_integrations_tenant ON public.integrations(tenant_id);

-- RLS
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_showings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;

-- View policies (all members)
CREATE POLICY IF NOT EXISTS "Members can view properties" ON public.properties FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view property media" ON public.property_media FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND public.is_tenant_member(p.tenant_id))
);
CREATE POLICY IF NOT EXISTS "Members can view leads" ON public.leads FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view clients" ON public.clients FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view activities" ON public.activities FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view deals" ON public.deals FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view showings" ON public.property_showings FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view documents" ON public.documents FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view invoices" ON public.invoices FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view payments" ON public.payments FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view commissions" ON public.commissions FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view notifications" ON public.notifications FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view messages" ON public.messages FOR SELECT USING (public.is_tenant_member(tenant_id));
CREATE POLICY IF NOT EXISTS "Members can view integrations" ON public.integrations FOR SELECT USING (public.is_tenant_member(tenant_id));

-- Write policies
-- Properties
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert properties" ON public.properties
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update properties" ON public.properties
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete properties" ON public.properties
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Property media (inherit via property)
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert media" ON public.property_media
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = property_id
      AND public.has_any_tenant_role(p.tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[])
  )
);
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update media" ON public.property_media
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = property_id
      AND public.has_any_tenant_role(p.tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[])
  )
);
CREATE POLICY IF NOT EXISTS "Admins & managers can delete media" ON public.property_media
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = property_id
      AND public.has_any_tenant_role(p.tenant_id, ARRAY['admin','manager']::public.tenant_role[])
  )
);

-- Leads
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert leads" ON public.leads
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update leads" ON public.leads
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete leads" ON public.leads
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Clients
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert clients" ON public.clients
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update clients" ON public.clients
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete clients" ON public.clients
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Activities
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert activities" ON public.activities
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can update activities" ON public.activities
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete activities" ON public.activities
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Deals
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert deals" ON public.deals
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update deals" ON public.deals
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete deals" ON public.deals
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Showings
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert showings" ON public.property_showings
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update showings" ON public.property_showings
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete showings" ON public.property_showings
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Documents
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can insert documents" ON public.documents
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, agents can update documents" ON public.documents
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','agent']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete documents" ON public.documents
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Invoices
CREATE POLICY IF NOT EXISTS "Admins, managers, accountants can insert invoices" ON public.invoices
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','accountant']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, accountants can update invoices" ON public.invoices
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','accountant']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete invoices" ON public.invoices
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Payments
CREATE POLICY IF NOT EXISTS "Admins, managers, accountants can insert payments" ON public.payments
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','accountant']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, accountants can update payments" ON public.payments
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','accountant']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete payments" ON public.payments
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Commissions
CREATE POLICY IF NOT EXISTS "Admins, managers, accountants can insert commissions" ON public.commissions
FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','accountant']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins, managers, accountants can update commissions" ON public.commissions
FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager','accountant']::public.tenant_role[]));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete commissions" ON public.commissions
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Notifications
CREATE POLICY IF NOT EXISTS "Admins & managers can manage notifications" ON public.notifications
FOR ALL USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]))
WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Messages
CREATE POLICY IF NOT EXISTS "Members can insert their own messages" ON public.messages
FOR INSERT WITH CHECK (public.is_tenant_member(tenant_id) AND from_user_id = auth.uid());
CREATE POLICY IF NOT EXISTS "Members can update own or addressed messages" ON public.messages
FOR UPDATE USING (public.is_tenant_member(tenant_id) AND (from_user_id = auth.uid() OR to_user_id = auth.uid()));
CREATE POLICY IF NOT EXISTS "Admins & managers can delete messages" ON public.messages
FOR DELETE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- Integrations
CREATE POLICY IF NOT EXISTS "Admins & managers manage integrations" ON public.integrations
FOR ALL USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]))
WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

-- updated_at triggers where applicable
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_properties_updated_at'
  ) THEN
    CREATE TRIGGER trg_properties_updated_at BEFORE UPDATE ON public.properties
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_leads_updated_at'
  ) THEN
    CREATE TRIGGER trg_leads_updated_at BEFORE UPDATE ON public.leads
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_clients_updated_at'
  ) THEN
    CREATE TRIGGER trg_clients_updated_at BEFORE UPDATE ON public.clients
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_deals_updated_at'
  ) THEN
    CREATE TRIGGER trg_deals_updated_at BEFORE UPDATE ON public.deals
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_showings_updated_at'
  ) THEN
    CREATE TRIGGER trg_showings_updated_at BEFORE UPDATE ON public.property_showings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_documents_updated_at'
  ) THEN
    CREATE TRIGGER trg_documents_updated_at BEFORE UPDATE ON public.documents
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_invoices_updated_at'
  ) THEN
    CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON public.invoices
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_payments_updated_at'
  ) THEN
    CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_commissions_updated_at'
  ) THEN
    CREATE TRIGGER trg_commissions_updated_at BEFORE UPDATE ON public.commissions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_notifications_updated_at'
  ) THEN
    CREATE TRIGGER trg_notifications_updated_at BEFORE UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_messages_updated_at'
  ) THEN
    CREATE TRIGGER trg_messages_updated_at BEFORE UPDATE ON public.messages
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_integrations_updated_at'
  ) THEN
    CREATE TRIGGER trg_integrations_updated_at BEFORE UPDATE ON public.integrations
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;