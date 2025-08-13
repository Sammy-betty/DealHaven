-- Create audit log function for all business tables
CREATE OR REPLACE FUNCTION public.log_business_activity()
RETURNS trigger AS $$
DECLARE
  v_tenant_id uuid;
  v_old_data jsonb;
  v_new_data jsonb;
  v_action text;
BEGIN
  -- Determine action
  IF TG_OP = 'DELETE' THEN
    v_old_data = to_jsonb(OLD);
    v_new_data = NULL;
    v_action = 'DELETE';
    v_tenant_id = OLD.tenant_id;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old_data = to_jsonb(OLD);
    v_new_data = to_jsonb(NEW);
    v_action = 'UPDATE';
    v_tenant_id = NEW.tenant_id;
  ELSIF TG_OP = 'INSERT' THEN
    v_old_data = NULL;
    v_new_data = to_jsonb(NEW);
    v_action = 'INSERT';
    v_tenant_id = NEW.tenant_id;
  END IF;

  -- Insert audit log
  INSERT INTO public.tenant_audit_logs (
    tenant_id,
    action,
    table_name,
    record_id,
    old_data,
    new_data,
    changed_by
  ) VALUES (
    v_tenant_id,
    v_action,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    v_old_data,
    v_new_data,
    auth.uid()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create commission calculation function
CREATE OR REPLACE FUNCTION public.calculate_deal_commissions()
RETURNS trigger AS $$
DECLARE
  v_split_rules jsonb;
  v_rule jsonb;
  v_agent_id uuid;
  v_commission_rate numeric;
  v_commission_amount numeric;
BEGIN
  -- Only calculate commissions when deal stage changes to 'closed'
  IF TG_OP = 'UPDATE' AND OLD.stage != 'closed' AND NEW.stage = 'closed' THEN
    
    -- Get commission split rules from tenant settings
    SELECT commission_splits INTO v_split_rules 
    FROM public.tenant_settings 
    WHERE tenant_id = NEW.tenant_id;
    
    -- If no split rules, use default 100% to assigned agent
    IF v_split_rules IS NULL THEN
      v_split_rules = jsonb_build_array(
        jsonb_build_object(
          'agent_id', NEW.assigned_to,
          'percentage', 100,
          'type', 'listing'
        )
      );
    END IF;
    
    -- Calculate commissions for each agent in split rules
    FOR v_rule IN SELECT * FROM jsonb_array_elements(v_split_rules)
    LOOP
      v_agent_id := (v_rule->>'agent_id')::uuid;
      v_commission_rate := (v_rule->>'percentage')::numeric / 100.0;
      
      -- Calculate commission amount based on deal value
      v_commission_amount := NEW.value * v_commission_rate;
      
      -- Insert commission record
      INSERT INTO public.commissions (
        tenant_id,
        deal_id,
        agent_id,
        amount,
        percentage,
        commission_type,
        status,
        calculated_at
      ) VALUES (
        NEW.tenant_id,
        NEW.id,
        v_agent_id,
        v_commission_amount,
        v_commission_rate * 100,
        COALESCE(v_rule->>'type', 'standard'),
        'pending',
        now()
      );
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create invoice status sync function
CREATE OR REPLACE FUNCTION public.sync_invoice_status()
RETURNS trigger AS $$
DECLARE
  v_invoice_id uuid;
  v_total_paid numeric := 0;
  v_invoice_total numeric := 0;
  v_new_status text;
BEGIN
  -- Get invoice ID from payment
  IF TG_OP = 'INSERT' THEN
    v_invoice_id := NEW.invoice_id;
  ELSIF TG_OP = 'UPDATE' THEN
    v_invoice_id := NEW.invoice_id;
  ELSIF TG_OP = 'DELETE' THEN
    v_invoice_id := OLD.invoice_id;
  END IF;
  
  -- Calculate total paid for this invoice
  SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
  FROM public.payments 
  WHERE invoice_id = v_invoice_id AND status = 'completed';
  
  -- Get invoice total
  SELECT total INTO v_invoice_total
  FROM public.invoices 
  WHERE id = v_invoice_id;
  
  -- Determine new status
  IF v_total_paid = 0 THEN
    v_new_status := 'pending';
  ELSIF v_total_paid >= v_invoice_total THEN
    v_new_status := 'paid';
  ELSE
    v_new_status := 'partial';
  END IF;
  
  -- Update invoice status
  UPDATE public.invoices 
  SET 
    status = v_new_status,
    paid_amount = v_total_paid,
    updated_at = now()
  WHERE id = v_invoice_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create tenant settings table if not exists (for commission splits)
CREATE TABLE IF NOT EXISTS public.tenant_settings (
  tenant_id uuid PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  commission_splits jsonb DEFAULT '[]'::jsonb,
  default_commission_rate numeric DEFAULT 3.0,
  auto_invoice_generation boolean DEFAULT false,
  payment_terms_days integer DEFAULT 30,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on tenant_settings
ALTER TABLE public.tenant_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for tenant_settings
CREATE POLICY "Admin full access to tenant settings" ON public.tenant_settings
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to tenant settings" ON public.tenant_settings
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

-- Create triggers for business tables audit logging
-- Properties
CREATE TRIGGER properties_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Property Media
CREATE TRIGGER property_media_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.property_media
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Leads
CREATE TRIGGER leads_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Clients
CREATE TRIGGER clients_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Deals
CREATE TRIGGER deals_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Invoices
CREATE TRIGGER invoices_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Payments
CREATE TRIGGER payments_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.log_business_activity();

-- Create commission calculation trigger
CREATE TRIGGER deal_commission_trigger
  AFTER UPDATE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.calculate_deal_commissions();

-- Create invoice status sync triggers
CREATE TRIGGER payment_invoice_sync_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.sync_invoice_status();

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at trigger to tenant_settings
CREATE TRIGGER tenant_settings_updated_at
  BEFORE UPDATE ON public.tenant_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();