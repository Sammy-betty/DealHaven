-- Enable realtime for specified tables
ALTER TABLE public.activities REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.deals REPLICA IDENTITY FULL;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.activities;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.deals;

-- Create comprehensive RLS policies for all tables

-- Properties: Admin full, Manager read/write, Agent assigned only
CREATE POLICY "Admin full access to properties" ON public.properties
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to properties" ON public.properties
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to assigned properties" ON public.properties
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND (assigned_agent_id = auth.uid() OR assigned_agent_id IS NULL))
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND assigned_agent_id = auth.uid());

CREATE POLICY "Accountant read properties" ON public.properties
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'));

-- Property Media: Same as properties
CREATE POLICY "Admin full access to property_media" ON public.property_media
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to property_media" ON public.property_media
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to assigned property_media" ON public.property_media
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND EXISTS (
  SELECT 1 FROM public.properties p 
  WHERE p.id = property_media.property_id 
  AND (p.assigned_agent_id = auth.uid() OR p.assigned_agent_id IS NULL)
))
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND EXISTS (
  SELECT 1 FROM public.properties p 
  WHERE p.id = property_media.property_id 
  AND p.assigned_agent_id = auth.uid()
));

CREATE POLICY "Accountant read property_media" ON public.property_media
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'));

-- Leads: Admin/Manager full, Agent assigned only
CREATE POLICY "Admin full access to leads" ON public.leads
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to leads" ON public.leads
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to assigned leads" ON public.leads
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND (owner_id = auth.uid() OR owner_id IS NULL))
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND owner_id = auth.uid());

-- Clients: Admin/Manager full, Agent assigned only
CREATE POLICY "Admin full access to clients" ON public.clients
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to clients" ON public.clients
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to assigned clients" ON public.clients
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND (assigned_agent_id = auth.uid() OR assigned_agent_id IS NULL))
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND assigned_agent_id = auth.uid());

-- Activities: Admin/Manager full, Agent own/assigned entities
CREATE POLICY "Admin full access to activities" ON public.activities
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to activities" ON public.activities
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to own activities" ON public.activities
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND actor_id = auth.uid())
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND actor_id = auth.uid());

-- Deals: Admin/Manager full, Agent assigned only, Accountant read
CREATE POLICY "Admin full access to deals" ON public.deals
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to deals" ON public.deals
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to assigned deals" ON public.deals
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND (assigned_to = auth.uid() OR assigned_to IS NULL))
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND assigned_to = auth.uid());

CREATE POLICY "Accountant read deals" ON public.deals
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'));

-- Property Showings: Admin/Manager full, Agent assigned only
CREATE POLICY "Admin full access to property_showings" ON public.property_showings
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to property_showings" ON public.property_showings
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to assigned property_showings" ON public.property_showings
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND (agent_id = auth.uid() OR agent_id IS NULL))
WITH CHECK (has_tenant_role(tenant_id, 'agent') AND agent_id = auth.uid());

-- Documents: Admin/Manager full, Agent related entities
CREATE POLICY "Admin full access to documents" ON public.documents
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to documents" ON public.documents
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Agent access to related documents" ON public.documents
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND (
  (entity_type = 'property' AND EXISTS (
    SELECT 1 FROM public.properties p 
    WHERE p.id::text = documents.entity_id 
    AND p.assigned_agent_id = auth.uid()
  )) OR
  (entity_type = 'deal' AND EXISTS (
    SELECT 1 FROM public.deals d 
    WHERE d.id::text = documents.entity_id 
    AND d.assigned_to = auth.uid()
  )) OR
  (entity_type = 'client' AND EXISTS (
    SELECT 1 FROM public.clients c 
    WHERE c.id::text = documents.entity_id 
    AND c.assigned_agent_id = auth.uid()
  ))
));

CREATE POLICY "Accountant read all documents" ON public.documents
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'));

-- Invoices: Admin/Manager/Accountant full, Agent read assigned
CREATE POLICY "Admin full access to invoices" ON public.invoices
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to invoices" ON public.invoices
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Accountant full access to invoices" ON public.invoices
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'))
WITH CHECK (has_tenant_role(tenant_id, 'accountant'));

CREATE POLICY "Agent read assigned invoices" ON public.invoices
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND EXISTS (
  SELECT 1 FROM public.deals d 
  WHERE d.id = invoices.deal_id 
  AND d.assigned_to = auth.uid()
));

-- Payments: Admin/Manager/Accountant full, Agent read assigned
CREATE POLICY "Admin full access to payments" ON public.payments
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to payments" ON public.payments
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Accountant full access to payments" ON public.payments
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'))
WITH CHECK (has_tenant_role(tenant_id, 'accountant'));

CREATE POLICY "Agent read assigned payments" ON public.payments
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND EXISTS (
  SELECT 1 FROM public.invoices i 
  JOIN public.deals d ON d.id = i.deal_id 
  WHERE i.id = payments.invoice_id 
  AND d.assigned_to = auth.uid()
));

-- Commissions: Admin/Manager/Accountant full, Agent own only
CREATE POLICY "Admin full access to commissions" ON public.commissions
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to commissions" ON public.commissions
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Accountant full access to commissions" ON public.commissions
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'accountant'))
WITH CHECK (has_tenant_role(tenant_id, 'accountant'));

CREATE POLICY "Agent access to own commissions" ON public.commissions
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'agent') AND agent_id = auth.uid());

-- Notifications: Admin/Manager full, Users own notifications
CREATE POLICY "Admin full access to notifications" ON public.notifications
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to notifications" ON public.notifications
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Users access to own notifications" ON public.notifications
FOR ALL TO authenticated
USING (is_tenant_member(tenant_id) AND user_id = auth.uid())
WITH CHECK (is_tenant_member(tenant_id) AND user_id = auth.uid());

-- Messages: Admin/Manager full, Users own messages
CREATE POLICY "Admin full access to messages" ON public.messages
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to messages" ON public.messages
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "Users access to own messages" ON public.messages
FOR ALL TO authenticated
USING (is_tenant_member(tenant_id) AND (from_user_id = auth.uid() OR to_user_id = auth.uid() OR to_user_id IS NULL))
WITH CHECK (is_tenant_member(tenant_id) AND from_user_id = auth.uid());

-- Tenant Audit Logs: Admin/Manager read, system insert
CREATE POLICY "Admin read tenant_audit_logs" ON public.tenant_audit_logs
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager read tenant_audit_logs" ON public.tenant_audit_logs
FOR SELECT TO authenticated
USING (has_tenant_role(tenant_id, 'manager'));

CREATE POLICY "System insert tenant_audit_logs" ON public.tenant_audit_logs
FOR INSERT TO authenticated
WITH CHECK (true);

-- Integrations: Admin/Manager only
CREATE POLICY "Admin full access to integrations" ON public.integrations
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'admin'))
WITH CHECK (has_tenant_role(tenant_id, 'admin'));

CREATE POLICY "Manager full access to integrations" ON public.integrations
FOR ALL TO authenticated
USING (has_tenant_role(tenant_id, 'manager'))
WITH CHECK (has_tenant_role(tenant_id, 'manager'));