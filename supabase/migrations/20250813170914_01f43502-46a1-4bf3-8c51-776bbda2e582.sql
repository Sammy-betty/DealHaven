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

  -- Insert audit log (will work when tenant_audit_logs table exists)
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
  v_agent_id uuid;
  v_commission_rate numeric := 3.0; -- Default 3% commission
  v_commission_amount numeric;
BEGIN
  -- Only calculate commissions when deal stage changes to 'closed'
  IF TG_OP = 'UPDATE' AND OLD.stage != 'closed' AND NEW.stage = 'closed' THEN
    
    -- Use assigned agent and default commission rate for now
    v_agent_id := NEW.assigned_to;
    v_commission_amount := NEW.value * (v_commission_rate / 100.0);
    
    -- Insert commission record (will work when commissions table exists)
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
      v_commission_rate,
      'standard',
      'pending',
      now()
    );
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

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;