-- Create permissions and RBAC tables

-- Permissions table
CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module TEXT NOT NULL CHECK (module IN (
    'deals', 'properties', 'clients', 'leads', 'calendar', 
    'documents', 'finance', 'reports', 'team', 'settings', 
    'permissions', 'messaging', 'notifications'
  )),
  action TEXT NOT NULL CHECK (action IN ('view', 'create', 'edit', 'delete', 'manage')),
  scope TEXT NOT NULL CHECK (scope IN ('own', 'team', 'organization', 'all')),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(module, action, scope)
);

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#3b82f6',
  is_system BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  member_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, name)
);

-- Role permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(role_id, permission_id)
);

-- Role assignments table
CREATE TABLE IF NOT EXISTS role_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  assigned_by UUID NOT NULL,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role_id, tenant_id) WHERE is_active = true
);

-- Permission audit logs
CREATE TABLE IF NOT EXISTS permission_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  target_user_id UUID,
  role_id UUID,
  permission_id UUID,
  action TEXT NOT NULL CHECK (action IN (
    'role_created', 'role_updated', 'role_deleted', 
    'role_assigned', 'role_removed', 
    'permission_granted', 'permission_revoked'
  )),
  details JSONB DEFAULT '{}',
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Role templates table
CREATE TABLE IF NOT EXISTS role_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('sales', 'management', 'admin', 'support', 'custom')),
  is_public BOOLEAN DEFAULT true,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Role template permissions junction table
CREATE TABLE IF NOT EXISTS role_template_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES role_templates(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(template_id, permission_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_roles_tenant_id ON roles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_user_id ON role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_tenant_id ON role_assignments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_active ON role_assignments(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_permission_audit_logs_tenant_id ON permission_audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_permission_audit_logs_created_at ON permission_audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_permissions_module_action ON permissions(module, action);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_roles_updated_at 
  BEFORE UPDATE ON roles 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_role_assignments_updated_at 
  BEFORE UPDATE ON role_assignments 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_role_templates_updated_at 
  BEFORE UPDATE ON role_templates 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create a view for user permissions (for easier permission checking)
CREATE OR REPLACE VIEW user_permissions_view AS
SELECT DISTINCT
  ra.user_id,
  ra.tenant_id,
  p.module,
  p.action,
  p.scope,
  CASE 
    WHEN p.scope = 'own' THEN 1
    WHEN p.scope = 'team' THEN 2
    WHEN p.scope = 'organization' THEN 3
    WHEN p.scope = 'all' THEN 4
    ELSE 1
  END as scope_level
FROM role_assignments ra
JOIN role_permissions rp ON ra.role_id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE ra.is_active = true
  AND (ra.expires_at IS NULL OR ra.expires_at > NOW());

-- Function to update role member count
CREATE OR REPLACE FUNCTION update_role_member_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the role member count
  UPDATE roles 
  SET member_count = (
    SELECT COUNT(*)
    FROM role_assignments 
    WHERE role_id = COALESCE(NEW.role_id, OLD.role_id)
      AND is_active = true
  )
  WHERE id = COALESCE(NEW.role_id, OLD.role_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Trigger to update role member count
CREATE TRIGGER update_role_member_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON role_assignments
  FOR EACH ROW EXECUTE FUNCTION update_role_member_count();

-- Insert default permissions
INSERT INTO permissions (module, action, scope, name, description, is_system) VALUES
  -- Deals permissions
  ('deals', 'view', 'own', 'View Own Deals', 'View deals you own', true),
  ('deals', 'view', 'team', 'View Team Deals', 'View deals owned by your team', true),
  ('deals', 'view', 'organization', 'View All Deals', 'View all deals in organization', true),
  ('deals', 'create', 'own', 'Create Deals', 'Create new deals', true),
  ('deals', 'edit', 'own', 'Edit Own Deals', 'Edit deals you own', true),
  ('deals', 'edit', 'team', 'Edit Team Deals', 'Edit deals owned by your team', true),
  ('deals', 'edit', 'organization', 'Edit All Deals', 'Edit all deals in organization', true),
  ('deals', 'delete', 'own', 'Delete Own Deals', 'Delete deals you own', true),
  ('deals', 'delete', 'team', 'Delete Team Deals', 'Delete deals owned by your team', true),
  ('deals', 'delete', 'organization', 'Delete All Deals', 'Delete all deals in organization', true),

  -- Properties permissions
  ('properties', 'view', 'own', 'View Own Properties', 'View properties you manage', true),
  ('properties', 'view', 'team', 'View Team Properties', 'View properties managed by your team', true),
  ('properties', 'view', 'organization', 'View All Properties', 'View all properties in organization', true),
  ('properties', 'create', 'own', 'Create Properties', 'Create new property listings', true),
  ('properties', 'edit', 'own', 'Edit Own Properties', 'Edit properties you manage', true),
  ('properties', 'edit', 'team', 'Edit Team Properties', 'Edit properties managed by your team', true),
  ('properties', 'edit', 'organization', 'Edit All Properties', 'Edit all properties in organization', true),
  ('properties', 'delete', 'own', 'Delete Own Properties', 'Delete properties you manage', true),
  ('properties', 'delete', 'team', 'Delete Team Properties', 'Delete properties managed by your team', true),
  ('properties', 'delete', 'organization', 'Delete All Properties', 'Delete all properties in organization', true),

  -- Clients permissions
  ('clients', 'view', 'own', 'View Own Clients', 'View clients you manage', true),
  ('clients', 'view', 'team', 'View Team Clients', 'View clients managed by your team', true),
  ('clients', 'view', 'organization', 'View All Clients', 'View all clients in organization', true),
  ('clients', 'create', 'own', 'Create Clients', 'Add new clients', true),
  ('clients', 'edit', 'own', 'Edit Own Clients', 'Edit clients you manage', true),
  ('clients', 'edit', 'team', 'Edit Team Clients', 'Edit clients managed by your team', true),
  ('clients', 'edit', 'organization', 'Edit All Clients', 'Edit all clients in organization', true),
  ('clients', 'delete', 'own', 'Delete Own Clients', 'Delete clients you manage', true),
  ('clients', 'delete', 'team', 'Delete Team Clients', 'Delete clients managed by your team', true),
  ('clients', 'delete', 'organization', 'Delete All Clients', 'Delete all clients in organization', true),

  -- Leads permissions
  ('leads', 'view', 'own', 'View Own Leads', 'View leads you manage', true),
  ('leads', 'view', 'team', 'View Team Leads', 'View leads managed by your team', true),
  ('leads', 'view', 'organization', 'View All Leads', 'View all leads in organization', true),
  ('leads', 'create', 'own', 'Create Leads', 'Add new leads', true),
  ('leads', 'edit', 'own', 'Edit Own Leads', 'Edit leads you manage', true),
  ('leads', 'edit', 'team', 'Edit Team Leads', 'Edit leads managed by your team', true),
  ('leads', 'edit', 'organization', 'Edit All Leads', 'Edit all leads in organization', true),
  ('leads', 'delete', 'own', 'Delete Own Leads', 'Delete leads you manage', true),
  ('leads', 'delete', 'team', 'Delete Team Leads', 'Delete leads managed by your team', true),
  ('leads', 'delete', 'organization', 'Delete All Leads', 'Delete all leads in organization', true),

  -- Calendar permissions
  ('calendar', 'view', 'own', 'View Own Calendar', 'View your calendar events', true),
  ('calendar', 'view', 'team', 'View Team Calendar', 'View team calendar events', true),
  ('calendar', 'view', 'organization', 'View All Calendars', 'View all calendar events in organization', true),
  ('calendar', 'create', 'own', 'Create Events', 'Create calendar events', true),
  ('calendar', 'edit', 'own', 'Edit Own Events', 'Edit your calendar events', true),
  ('calendar', 'edit', 'team', 'Edit Team Events', 'Edit team calendar events', true),
  ('calendar', 'edit', 'organization', 'Edit All Events', 'Edit all calendar events in organization', true),
  ('calendar', 'delete', 'own', 'Delete Own Events', 'Delete your calendar events', true),
  ('calendar', 'delete', 'team', 'Delete Team Events', 'Delete team calendar events', true),
  ('calendar', 'delete', 'organization', 'Delete All Events', 'Delete all calendar events in organization', true),

  -- Documents permissions
  ('documents', 'view', 'own', 'View Own Documents', 'View documents you have access to', true),
  ('documents', 'view', 'team', 'View Team Documents', 'View team documents', true),
  ('documents', 'view', 'organization', 'View All Documents', 'View all documents in organization', true),
  ('documents', 'create', 'own', 'Upload Documents', 'Upload new documents', true),
  ('documents', 'edit', 'own', 'Edit Own Documents', 'Edit documents you have access to', true),
  ('documents', 'edit', 'team', 'Edit Team Documents', 'Edit team documents', true),
  ('documents', 'edit', 'organization', 'Edit All Documents', 'Edit all documents in organization', true),
  ('documents', 'delete', 'own', 'Delete Own Documents', 'Delete documents you have access to', true),
  ('documents', 'delete', 'team', 'Delete Team Documents', 'Delete team documents', true),
  ('documents', 'delete', 'organization', 'Delete All Documents', 'Delete all documents in organization', true),

  -- Finance permissions
  ('finance', 'view', 'own', 'View Own Finance', 'View your financial data', true),
  ('finance', 'view', 'team', 'View Team Finance', 'View team financial data', true),
  ('finance', 'view', 'organization', 'View All Finance', 'View all financial data in organization', true),
  ('finance', 'create', 'own', 'Create Finance Records', 'Create financial records', true),
  ('finance', 'edit', 'own', 'Edit Own Finance', 'Edit your financial data', true),
  ('finance', 'edit', 'team', 'Edit Team Finance', 'Edit team financial data', true),
  ('finance', 'edit', 'organization', 'Edit All Finance', 'Edit all financial data in organization', true),
  ('finance', 'delete', 'own', 'Delete Own Finance', 'Delete your financial data', true),
  ('finance', 'delete', 'team', 'Delete Team Finance', 'Delete team financial data', true),
  ('finance', 'delete', 'organization', 'Delete All Finance', 'Delete all financial data in organization', true),

  -- Reports permissions
  ('reports', 'view', 'own', 'View Own Reports', 'View reports based on your data', true),
  ('reports', 'view', 'team', 'View Team Reports', 'View team reports', true),
  ('reports', 'view', 'organization', 'View All Reports', 'View all reports in organization', true),
  ('reports', 'create', 'own', 'Create Reports', 'Create new reports', true),
  ('reports', 'edit', 'own', 'Edit Own Reports', 'Edit reports you created', true),
  ('reports', 'edit', 'team', 'Edit Team Reports', 'Edit team reports', true),
  ('reports', 'edit', 'organization', 'Edit All Reports', 'Edit all reports in organization', true),

  -- Team permissions
  ('team', 'view', 'team', 'View Team Members', 'View team member information', true),
  ('team', 'view', 'organization', 'View All Members', 'View all organization members', true),
  ('team', 'create', 'team', 'Invite Team Members', 'Invite new team members', true),
  ('team', 'create', 'organization', 'Invite Organization Members', 'Invite new organization members', true),
  ('team', 'edit', 'team', 'Edit Team Members', 'Edit team member information', true),
  ('team', 'edit', 'organization', 'Edit All Members', 'Edit all organization members', true),
  ('team', 'delete', 'team', 'Remove Team Members', 'Remove team members', true),
  ('team', 'delete', 'organization', 'Remove All Members', 'Remove any organization members', true),

  -- Settings permissions
  ('settings', 'view', 'organization', 'View Settings', 'View organization settings', true),
  ('settings', 'edit', 'organization', 'Edit Settings', 'Edit organization settings', true),
  ('settings', 'manage', 'organization', 'Manage Settings', 'Full settings management access', true),

  -- Permissions permissions
  ('permissions', 'view', 'organization', 'View Permissions', 'View roles and permissions', true),
  ('permissions', 'create', 'organization', 'Create Roles', 'Create new roles', true),
  ('permissions', 'edit', 'organization', 'Edit Roles', 'Edit existing roles', true),
  ('permissions', 'delete', 'organization', 'Delete Roles', 'Delete roles', true),
  ('permissions', 'manage', 'organization', 'Manage Permissions', 'Full permission management access', true),

  -- Messaging permissions
  ('messaging', 'view', 'own', 'View Own Messages', 'View your messages', true),
  ('messaging', 'view', 'team', 'View Team Messages', 'View team messages', true),
  ('messaging', 'view', 'organization', 'View All Messages', 'View all messages in organization', true),
  ('messaging', 'create', 'own', 'Send Messages', 'Send messages', true),
  ('messaging', 'edit', 'own', 'Edit Own Messages', 'Edit your messages', true),
  ('messaging', 'edit', 'team', 'Edit Team Messages', 'Edit team messages', true),
  ('messaging', 'edit', 'organization', 'Edit All Messages', 'Edit all messages in organization', true),
  ('messaging', 'delete', 'own', 'Delete Own Messages', 'Delete your messages', true),
  ('messaging', 'delete', 'team', 'Delete Team Messages', 'Delete team messages', true),
  ('messaging', 'delete', 'organization', 'Delete All Messages', 'Delete all messages in organization', true),

  -- Notifications permissions
  ('notifications', 'view', 'own', 'View Notifications', 'View your notifications', true),
  ('notifications', 'edit', 'own', 'Manage Notifications', 'Manage your notification preferences', true)
ON CONFLICT (module, action, scope) DO NOTHING;

-- Insert default role templates
INSERT INTO role_templates (name, description, category, is_public, created_by) VALUES
  ('Sales Agent', 'Basic sales agent with access to deals, properties, and clients', 'sales', true, '00000000-0000-0000-0000-000000000000'),
  ('Team Leader', 'Team leader with team-level access and basic management capabilities', 'management', true, '00000000-0000-0000-0000-000000000000'),
  ('Administrator', 'Full administrative access to all modules and settings', 'admin', true, '00000000-0000-0000-0000-000000000000'),
  ('Support Agent', 'Customer support with limited access to client and document management', 'support', true, '00000000-0000-0000-0000-000000000000')
ON CONFLICT DO NOTHING;

-- Enable Row Level Security
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE permission_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_template_permissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for roles
CREATE POLICY "Users can view roles in their tenant" ON roles
  FOR SELECT USING (tenant_id = auth.uid() OR tenant_id IN (
    SELECT tenant_id FROM role_assignments 
    WHERE user_id = auth.uid() AND is_active = true
  ));

CREATE POLICY "Users can manage roles in their tenant" ON roles
  FOR ALL USING (tenant_id = auth.uid() OR EXISTS (
    SELECT 1 FROM user_permissions_view 
    WHERE user_id = auth.uid() 
      AND module = 'permissions' 
      AND action IN ('create', 'edit', 'delete', 'manage')
      AND scope_level >= 3
  ));

-- RLS Policies for role_assignments
CREATE POLICY "Users can view role assignments in their tenant" ON role_assignments
  FOR SELECT USING (tenant_id = auth.uid() OR tenant_id IN (
    SELECT tenant_id FROM role_assignments 
    WHERE user_id = auth.uid() AND is_active = true
  ));

CREATE POLICY "Users can manage role assignments in their tenant" ON role_assignments
  FOR ALL USING (tenant_id = auth.uid() OR EXISTS (
    SELECT 1 FROM user_permissions_view 
    WHERE user_id = auth.uid() 
      AND module = 'permissions' 
      AND action IN ('create', 'edit', 'delete', 'manage')
      AND scope_level >= 3
  ));

-- RLS Policies for permission_audit_logs
CREATE POLICY "Users can view audit logs in their tenant" ON permission_audit_logs
  FOR SELECT USING (tenant_id = auth.uid() OR tenant_id IN (
    SELECT tenant_id FROM role_assignments 
    WHERE user_id = auth.uid() AND is_active = true
  ));

-- RLS Policies for role_templates (public read access)
CREATE POLICY "Public read access to role templates" ON role_templates
  FOR SELECT USING (is_public = true);

CREATE POLICY "Users can manage their own role templates" ON role_templates
  FOR ALL USING (created_by = auth.uid());

COMMENT ON TABLE permissions IS 'System permissions defining what actions can be performed';
COMMENT ON TABLE roles IS 'User roles with specific permission sets';
COMMENT ON TABLE role_permissions IS 'Junction table linking roles to permissions';
COMMENT ON TABLE role_assignments IS 'User role assignments within tenants';
COMMENT ON TABLE permission_audit_logs IS 'Audit trail for permission and role changes';
COMMENT ON TABLE role_templates IS 'Predefined role templates for common use cases';
COMMENT ON VIEW user_permissions_view IS 'Materialized view of user permissions for efficient permission checking';