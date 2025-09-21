-- Migration: Real data integration for documents system
-- Create document_templates table and update documents table to match frontend interface

-- Create document templates table
CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  description text,
  file_path text,
  is_active boolean NOT NULL DEFAULT true,
  template_content jsonb DEFAULT '{}'::jsonb,
  fields jsonb DEFAULT '[]'::jsonb, -- Dynamic fields for template customization
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add missing columns to documents table to match frontend interface
DO $$ BEGIN
  -- Add type column with enum
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'type') THEN
    ALTER TABLE public.documents ADD COLUMN type text;
    -- Set default values for existing records
    UPDATE public.documents SET type = 'other' WHERE type IS NULL;
    ALTER TABLE public.documents ALTER COLUMN type SET NOT NULL;
  END IF;
  
  -- Add name column (rename from filename if needed)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'name') THEN
    ALTER TABLE public.documents ADD COLUMN name text;
    -- Set name from filename for existing records
    UPDATE public.documents SET name = filename WHERE name IS NULL;
  END IF;
  
  -- Add file_extension column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'file_extension') THEN
    ALTER TABLE public.documents ADD COLUMN file_extension text;
  END IF;
  
  -- Add file_size column (rename from size)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'file_size') THEN
    ALTER TABLE public.documents ADD COLUMN file_size bigint;
    -- Copy from size column if it exists
    UPDATE public.documents SET file_size = size WHERE file_size IS NULL;
  END IF;
  
  -- Add file_path column (rename from storage_path)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'file_path') THEN
    ALTER TABLE public.documents ADD COLUMN file_path text;
    UPDATE public.documents SET file_path = storage_path WHERE file_path IS NULL;
  END IF;
  
  -- Add uploaded_by column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'uploaded_by') THEN
    ALTER TABLE public.documents ADD COLUMN uploaded_by text;
  END IF;
  
  -- Add client_id, property_id, deal_id columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'client_id') THEN
    ALTER TABLE public.documents ADD COLUMN client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'property_id') THEN
    ALTER TABLE public.documents ADD COLUMN property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'deal_id') THEN
    ALTER TABLE public.documents ADD COLUMN deal_id uuid REFERENCES public.deals(id) ON DELETE SET NULL;
  END IF;
  
  -- Add tags, description, version, expires_at
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'tags') THEN
    ALTER TABLE public.documents ADD COLUMN tags text[] DEFAULT '{}'::text[];
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'description') THEN
    ALTER TABLE public.documents ADD COLUMN description text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'version') THEN
    ALTER TABLE public.documents ADD COLUMN version integer DEFAULT 1;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'signed_by') THEN
    ALTER TABLE public.documents ADD COLUMN signed_by text[];
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'signed_date') THEN
    ALTER TABLE public.documents ADD COLUMN signed_date timestamptz;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'expires_at') THEN
    ALTER TABLE public.documents ADD COLUMN expires_at timestamptz;
  END IF;
  
  -- Update status column to match frontend enum
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'signed_status') THEN
    -- Add new status column
    ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS status text;
    -- Migrate data from signed_status to status
    UPDATE public.documents SET status = CASE 
      WHEN signed_status = 'draft' THEN 'draft'
      WHEN signed_status = 'sent' THEN 'pending_signature'
      WHEN signed_status = 'signed' THEN 'signed'
      WHEN signed_status = 'declined' THEN 'expired'
      ELSE 'draft'
    END WHERE status IS NULL;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_document_templates_tenant ON public.document_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_category ON public.document_templates(category);
CREATE INDEX IF NOT EXISTS idx_document_templates_active ON public.document_templates(is_active) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_documents_type ON public.documents(type);
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_client ON public.documents(client_id) WHERE client_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_documents_property ON public.documents(property_id) WHERE property_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_documents_deal ON public.documents(deal_id) WHERE deal_id IS NOT NULL;

-- Enable RLS on document_templates
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

-- RLS policies for document_templates
CREATE POLICY IF NOT EXISTS "Members can view templates" ON public.document_templates 
  FOR SELECT USING (public.is_tenant_member(tenant_id));

CREATE POLICY IF NOT EXISTS "Admins, managers can insert templates" ON public.document_templates
  FOR INSERT WITH CHECK (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

CREATE POLICY IF NOT EXISTS "Admins, managers can update templates" ON public.document_templates
  FOR UPDATE USING (public.has_any_tenant_role(tenant_id, ARRAY['admin','manager']::public.tenant_role[]));

CREATE POLICY IF NOT EXISTS "Admins can delete templates" ON public.document_templates
  FOR DELETE USING (public.has_tenant_role(tenant_id, 'admin'));

-- Add updated_at trigger for document_templates
CREATE TRIGGER IF NOT EXISTS trg_document_templates_updated_at 
  BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed realistic real estate document templates
INSERT INTO public.document_templates (tenant_id, name, category, description, file_path, template_content, fields) VALUES
  (
    (SELECT id FROM public.tenants LIMIT 1), -- Use first tenant for demo
    'Standard Purchase Agreement',
    'Contracts',
    'Standard residential purchase and sale agreement template with all required disclosures',
    '/templates/purchase-agreement-template.docx',
    '{"sections": ["buyer_info", "seller_info", "property_details", "purchase_price", "financing", "inspections", "closing"], "required_fields": ["buyer_name", "seller_name", "property_address", "purchase_price"]}',
    '[
      {"name": "buyer_name", "type": "text", "label": "Buyer Full Name", "required": true},
      {"name": "seller_name", "type": "text", "label": "Seller Full Name", "required": true},
      {"name": "property_address", "type": "text", "label": "Property Address", "required": true},
      {"name": "purchase_price", "type": "currency", "label": "Purchase Price", "required": true},
      {"name": "closing_date", "type": "date", "label": "Closing Date", "required": true}
    ]'
  ),
  (
    (SELECT id FROM public.tenants LIMIT 1),
    'Exclusive Listing Agreement',
    'Listing',
    'Exclusive right to sell listing agreement between seller and real estate agent',
    '/templates/listing-agreement-template.docx',
    '{"sections": ["seller_info", "agent_info", "property_details", "listing_terms", "commission"], "required_fields": ["seller_name", "agent_name", "property_address", "listing_price", "commission_rate"]}',
    '[
      {"name": "seller_name", "type": "text", "label": "Property Owner Name", "required": true},
      {"name": "agent_name", "type": "text", "label": "Listing Agent Name", "required": true},
      {"name": "property_address", "type": "text", "label": "Property Address", "required": true},
      {"name": "listing_price", "type": "currency", "label": "Listing Price", "required": true},
      {"name": "commission_rate", "type": "percentage", "label": "Commission Rate", "required": true},
      {"name": "listing_period", "type": "number", "label": "Listing Period (months)", "required": true}
    ]'
  ),
  (
    (SELECT id FROM public.tenants LIMIT 1),
    'Seller Property Disclosure',
    'Disclosures',
    'Comprehensive seller property condition disclosure statement required by law',
    '/templates/disclosure-template.pdf',
    '{"sections": ["property_condition", "known_issues", "repairs", "environmental", "legal"], "required_fields": ["seller_name", "property_address"]}',
    '[
      {"name": "seller_name", "type": "text", "label": "Property Owner Name", "required": true},
      {"name": "property_address", "type": "text", "label": "Property Address", "required": true},
      {"name": "known_issues", "type": "textarea", "label": "Known Property Issues", "required": false},
      {"name": "recent_repairs", "type": "textarea", "label": "Recent Repairs/Improvements", "required": false}
    ]'
  ),
  (
    (SELECT id FROM public.tenants LIMIT 1),
    'Buyer Representation Agreement',
    'Contracts',
    'Exclusive buyer agency agreement establishing agent representation',
    '/templates/buyer-rep-template.docx',
    '{"sections": ["buyer_info", "agent_info", "representation_terms", "compensation"], "required_fields": ["buyer_name", "agent_name", "representation_area"]}',
    '[
      {"name": "buyer_name", "type": "text", "label": "Buyer Full Name", "required": true},
      {"name": "agent_name", "type": "text", "label": "Buyer Agent Name", "required": true},
      {"name": "representation_area", "type": "text", "label": "Geographic Area", "required": true},
      {"name": "price_range", "type": "text", "label": "Price Range", "required": false},
      {"name": "property_type", "type": "select", "label": "Property Type", "options": ["Single Family", "Condo", "Townhouse", "Multi-Family"], "required": false}
    ]'
  ),
  (
    (SELECT id FROM public.tenants LIMIT 1),
    'Lease Agreement - Residential',
    'Rental',
    'Standard residential lease agreement for rental properties',
    '/templates/lease-agreement-template.docx',
    '{"sections": ["tenant_info", "landlord_info", "property_details", "lease_terms", "rules"], "required_fields": ["tenant_name", "landlord_name", "property_address", "monthly_rent", "lease_term"]}',
    '[
      {"name": "tenant_name", "type": "text", "label": "Tenant Full Name", "required": true},
      {"name": "landlord_name", "type": "text", "label": "Landlord Name", "required": true},
      {"name": "property_address", "type": "text", "label": "Rental Property Address", "required": true},
      {"name": "monthly_rent", "type": "currency", "label": "Monthly Rent", "required": true},
      {"name": "security_deposit", "type": "currency", "label": "Security Deposit", "required": true},
      {"name": "lease_term", "type": "number", "label": "Lease Term (months)", "required": true}
    ]'
  )
ON CONFLICT (id) DO NOTHING;

-- Add some realistic document statuses and types
COMMENT ON COLUMN public.documents.type IS 'Document type: contract, listing, disclosure, inspection, financial, legal, marketing, rental, other';
COMMENT ON COLUMN public.documents.status IS 'Document status: draft, pending_signature, signed, archived, expired';