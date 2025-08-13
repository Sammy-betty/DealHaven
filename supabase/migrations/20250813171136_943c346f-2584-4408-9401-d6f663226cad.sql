-- Create RPC function to create invoice for a deal
CREATE OR REPLACE FUNCTION public.create_invoice_for_deal(p_deal_id uuid)
RETURNS uuid AS $$
DECLARE
  v_deal record;
  v_invoice_id uuid;
  v_commission_amount numeric;
BEGIN
  -- Get deal information
  SELECT * INTO v_deal FROM public.deals WHERE id = p_deal_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deal not found';
  END IF;
  
  -- Calculate commission (3% default)
  v_commission_amount := v_deal.value * 0.03;
  
  -- Create invoice
  INSERT INTO public.invoices (
    tenant_id,
    deal_id,
    client_id,
    invoice_number,
    amount,
    tax_amount,
    total,
    due_date,
    status,
    description
  ) VALUES (
    v_deal.tenant_id,
    p_deal_id,
    v_deal.client_id,
    'INV-' || extract(year from now()) || '-' || lpad(nextval('invoice_sequence')::text, 6, '0'),
    v_commission_amount,
    v_commission_amount * 0.1, -- 10% tax
    v_commission_amount * 1.1, -- Amount + tax
    CURRENT_DATE + INTERVAL '30 days',
    'pending',
    'Commission invoice for deal: ' || v_deal.title
  ) RETURNING id INTO v_invoice_id;
  
  RETURN v_invoice_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create RPC function to calculate commissions for a deal
CREATE OR REPLACE FUNCTION public.calculate_commissions_for_deal(p_deal_id uuid)
RETURNS TABLE(agent_id uuid, agent_name text, commission_amount numeric, percentage numeric) AS $$
DECLARE
  v_deal record;
  v_split_rules jsonb;
  v_rule jsonb;
BEGIN
  -- Get deal information
  SELECT * INTO v_deal FROM public.deals WHERE id = p_deal_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deal not found';
  END IF;
  
  -- Get commission split rules from tenant settings
  SELECT commission_splits INTO v_split_rules 
  FROM public.tenant_settings 
  WHERE tenant_id = v_deal.tenant_id;
  
  -- If no split rules, use default 100% to assigned agent
  IF v_split_rules IS NULL OR jsonb_array_length(v_split_rules) = 0 THEN
    RETURN QUERY
    SELECT 
      v_deal.assigned_to as agent_id,
      COALESCE(tm.full_name, 'Unknown Agent') as agent_name,
      (v_deal.value * 0.03)::numeric as commission_amount,
      3.0::numeric as percentage
    FROM public.tenant_members tm
    WHERE tm.id = v_deal.assigned_to;
  ELSE
    -- Process split rules
    FOR v_rule IN SELECT * FROM jsonb_array_elements(v_split_rules)
    LOOP
      RETURN QUERY
      SELECT 
        (v_rule->>'agent_id')::uuid as agent_id,
        COALESCE(tm.full_name, 'Unknown Agent') as agent_name,
        (v_deal.value * (v_rule->>'percentage')::numeric / 100.0)::numeric as commission_amount,
        (v_rule->>'percentage')::numeric as percentage
      FROM public.tenant_members tm
      WHERE tm.id = (v_rule->>'agent_id')::uuid;
    END LOOP;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create RPC function to generate reports
CREATE OR REPLACE FUNCTION public.generate_report(p_tenant_id uuid, p_report_type text, p_date_from date, p_date_to date)
RETURNS jsonb AS $$
DECLARE
  v_result jsonb;
BEGIN
  CASE p_report_type
    WHEN 'deals_summary' THEN
      SELECT jsonb_build_object(
        'total_deals', COUNT(*),
        'total_value', COALESCE(SUM(value), 0),
        'closed_deals', COUNT(*) FILTER (WHERE stage = 'closed'),
        'closed_value', COALESCE(SUM(value) FILTER (WHERE stage = 'closed'), 0),
        'average_deal_size', COALESCE(AVG(value), 0),
        'conversion_rate', 
          CASE 
            WHEN COUNT(*) > 0 THEN (COUNT(*) FILTER (WHERE stage = 'closed')::numeric / COUNT(*)::numeric * 100)
            ELSE 0 
          END
      ) INTO v_result
      FROM public.deals
      WHERE tenant_id = p_tenant_id 
        AND created_at::date BETWEEN p_date_from AND p_date_to;
    
    WHEN 'commissions_summary' THEN
      SELECT jsonb_build_object(
        'total_commissions', COALESCE(SUM(amount), 0),
        'paid_commissions', COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0),
        'pending_commissions', COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0),
        'agent_breakdown', jsonb_agg(
          jsonb_build_object(
            'agent_id', agent_id,
            'agent_name', tm.full_name,
            'total_amount', agent_total
          )
        )
      ) INTO v_result
      FROM (
        SELECT 
          agent_id,
          SUM(amount) as agent_total
        FROM public.commissions c
        WHERE tenant_id = p_tenant_id 
          AND calculated_at::date BETWEEN p_date_from AND p_date_to
        GROUP BY agent_id
      ) c
      JOIN public.tenant_members tm ON tm.id = c.agent_id;
    
    WHEN 'properties_summary' THEN
      SELECT jsonb_build_object(
        'total_properties', COUNT(*),
        'active_properties', COUNT(*) FILTER (WHERE status = 'active'),
        'sold_properties', COUNT(*) FILTER (WHERE status = 'sold'),
        'average_price', COALESCE(AVG(price), 0),
        'total_value', COALESCE(SUM(price), 0)
      ) INTO v_result
      FROM public.properties
      WHERE tenant_id = p_tenant_id 
        AND created_at::date BETWEEN p_date_from AND p_date_to;
    
    ELSE
      RAISE EXCEPTION 'Unknown report type: %', p_report_type;
  END CASE;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create sequence for invoice numbers
CREATE SEQUENCE IF NOT EXISTS invoice_sequence START 1;

-- Create validation triggers for temporal and business rules
CREATE OR REPLACE FUNCTION public.validate_property_showing()
RETURNS trigger AS $$
BEGIN
  -- Validate start < end time
  IF NEW.start_time >= NEW.end_time THEN
    RAISE EXCEPTION 'Showing start time must be before end time';
  END IF;
  
  -- Validate showing is in the future (for new showings)
  IF TG_OP = 'INSERT' AND NEW.start_time < now() THEN
    RAISE EXCEPTION 'Cannot schedule showing in the past';
  END IF;
  
  -- Validate agent is available (basic check)
  IF NEW.agent_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.property_showings ps
      WHERE ps.agent_id = NEW.agent_id
        AND ps.id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
        AND ps.status != 'cancelled'
        AND (
          (NEW.start_time BETWEEN ps.start_time AND ps.end_time) OR
          (NEW.end_time BETWEEN ps.start_time AND ps.end_time) OR
          (ps.start_time BETWEEN NEW.start_time AND NEW.end_time)
        )
    ) THEN
      RAISE EXCEPTION 'Agent is not available at the requested time';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create validation function for deal transitions
CREATE OR REPLACE FUNCTION public.validate_deal_transitions()
RETURNS trigger AS $$
DECLARE
  v_valid_transitions jsonb;
BEGIN
  -- Define valid stage transitions
  v_valid_transitions := '{
    "lead": ["qualified", "cancelled"],
    "qualified": ["proposal", "cancelled"],
    "proposal": ["negotiation", "cancelled"],
    "negotiation": ["contract", "cancelled"],
    "contract": ["closed", "cancelled"],
    "closed": [],
    "cancelled": ["lead"]
  }'::jsonb;
  
  -- Skip validation for new deals
  IF TG_OP = 'INSERT' THEN
    RETURN NEW;
  END IF;
  
  -- Skip if stage hasn't changed
  IF OLD.stage = NEW.stage THEN
    RETURN NEW;
  END IF;
  
  -- Check if transition is valid
  IF NOT (v_valid_transitions->(OLD.stage))::jsonb ? NEW.stage THEN
    RAISE EXCEPTION 'Invalid deal stage transition from % to %', OLD.stage, NEW.stage;
  END IF;
  
  -- Additional business rules
  IF NEW.stage = 'closed' THEN
    -- Must have assigned agent
    IF NEW.assigned_to IS NULL THEN
      RAISE EXCEPTION 'Cannot close deal without assigned agent';
    END IF;
    
    -- Must have property
    IF NEW.property_id IS NULL THEN
      RAISE EXCEPTION 'Cannot close deal without associated property';
    END IF;
    
    -- Must have client
    IF NEW.client_id IS NULL THEN
      RAISE EXCEPTION 'Cannot close deal without associated client';
    END IF;
    
    -- Must have value
    IF NEW.value IS NULL OR NEW.value <= 0 THEN
      RAISE EXCEPTION 'Cannot close deal without valid deal value';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply validation triggers (will work when tables exist)
-- These will be applied when the main CRM tables are created
CREATE OR REPLACE FUNCTION public.apply_validation_triggers()
RETURNS void AS $$
BEGIN
  -- Property showings validation
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'property_showings') THEN
    DROP TRIGGER IF EXISTS property_showing_validation_trigger ON public.property_showings;
    CREATE TRIGGER property_showing_validation_trigger
      BEFORE INSERT OR UPDATE ON public.property_showings
      FOR EACH ROW EXECUTE FUNCTION public.validate_property_showing();
  END IF;
  
  -- Deal transitions validation
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'deals') THEN
    DROP TRIGGER IF EXISTS deal_transition_validation_trigger ON public.deals;
    CREATE TRIGGER deal_transition_validation_trigger
      BEFORE INSERT OR UPDATE ON public.deals
      FOR EACH ROW EXECUTE FUNCTION public.validate_deal_transitions();
  END IF;
END;
$$ LANGUAGE plpgsql;