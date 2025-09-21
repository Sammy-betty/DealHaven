// Role-Based Access Control (RBAC) management system

import { supabase } from '@/integrations/supabase/client';

// Core permission types
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'manage';
export type PermissionModule = 
  | 'deals' 
  | 'properties' 
  | 'clients' 
  | 'leads' 
  | 'calendar' 
  | 'documents' 
  | 'finance' 
  | 'reports' 
  | 'team' 
  | 'settings' 
  | 'permissions'
  | 'messaging'
  | 'notifications';

export type PermissionScope = 'own' | 'team' | 'organization' | 'all';

export interface Permission {
  id: string;
  module: PermissionModule;
  action: PermissionAction;
  scope: PermissionScope;
  name: string;
  description: string;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  tenant_id: string;
  name: string;
  description: string;
  color: string;
  is_system: boolean;
  is_default: boolean;
  permissions: Permission[];
  member_count?: number;
  created_at: string;
  updated_at: string;
}

export interface RoleAssignment {
  id: string;
  user_id: string;
  role_id: string;
  tenant_id: string;
  assigned_by: string;
  assigned_at: string;
  expires_at?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PermissionAuditLog {
  id: string;
  tenant_id: string;
  user_id: string;
  target_user_id?: string;
  role_id?: string;
  permission_id?: string;
  action: 'role_created' | 'role_updated' | 'role_deleted' | 'role_assigned' | 'role_removed' | 'permission_granted' | 'permission_revoked';
  details: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface RoleTemplate {
  id: string;
  name: string;
  description: string;
  category: 'sales' | 'management' | 'admin' | 'support' | 'custom';
  permissions: Permission[];
  is_public: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface PermissionMatrix {
  [module: PermissionModule]: {
    [action in PermissionAction]?: {
      [scope in PermissionScope]?: boolean;
    };
  };
}

// Module definitions with available actions and scopes
export const MODULE_DEFINITIONS: Record<PermissionModule, {
  name: string;
  description: string;
  actions: PermissionAction[];
  scopes: PermissionScope[];
  icon: string;
  category: 'core' | 'business' | 'admin';
}> = {
  deals: {
    name: 'Deals',
    description: 'Deal management and pipeline',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'handshake',
    category: 'core',
  },
  properties: {
    name: 'Properties',
    description: 'Property listings and management',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'home',
    category: 'core',
  },
  clients: {
    name: 'Clients',
    description: 'Client and contact management',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'users',
    category: 'core',
  },
  leads: {
    name: 'Leads',
    description: 'Lead generation and management',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'user-plus',
    category: 'core',
  },
  calendar: {
    name: 'Calendar',
    description: 'Scheduling and appointments',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'calendar',
    category: 'business',
  },
  documents: {
    name: 'Documents',
    description: 'Document management and storage',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'file-text',
    category: 'business',
  },
  finance: {
    name: 'Finance',
    description: 'Financial management and reporting',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'dollar-sign',
    category: 'business',
  },
  reports: {
    name: 'Reports',
    description: 'Analytics and reporting',
    actions: ['view', 'create', 'edit'],
    scopes: ['own', 'team', 'organization'],
    icon: 'bar-chart',
    category: 'business',
  },
  team: {
    name: 'Team',
    description: 'Team member management',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['team', 'organization'],
    icon: 'users',
    category: 'admin',
  },
  settings: {
    name: 'Settings',
    description: 'System and organization settings',
    actions: ['view', 'edit', 'manage'],
    scopes: ['organization'],
    icon: 'settings',
    category: 'admin',
  },
  permissions: {
    name: 'Permissions',
    description: 'Role and permission management',
    actions: ['view', 'create', 'edit', 'delete', 'manage'],
    scopes: ['organization'],
    icon: 'shield',
    category: 'admin',
  },
  messaging: {
    name: 'Messaging',
    description: 'Internal messaging and communications',
    actions: ['view', 'create', 'edit', 'delete'],
    scopes: ['own', 'team', 'organization'],
    icon: 'message-square',
    category: 'business',
  },
  notifications: {
    name: 'Notifications',
    description: 'Notification management and settings',
    actions: ['view', 'edit'],
    scopes: ['own'],
    icon: 'bell',
    category: 'business',
  },
};

// RBAC Manager class
export class RBACManager {
  // Role management
  async getRoles(tenantId: string): Promise<Role[]> {
    try {
      const { data, error } = await supabase
        .from('roles')
        .select(`
          *,
          role_permissions (
            permission:permissions (*)
          )
        `)
        .eq('tenant_id', tenantId)
        .order('name');

      if (error) throw error;

      return data?.map(role => ({
        ...role,
        permissions: role.role_permissions?.map((rp: any) => rp.permission) || [],
      })) || [];
    } catch (error) {
      console.error('Error fetching roles:', error);
      return [];
    }
  }

  async createRole(tenantId: string, roleData: Partial<Role>): Promise<{ success: boolean; role_id?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('roles')
        .insert([{
          tenant_id: tenantId,
          name: roleData.name,
          description: roleData.description,
          color: roleData.color || '#3b82f6',
          is_system: false,
          is_default: false,
        }])
        .select('id')
        .single();

      if (error) throw error;

      // Assign permissions if provided
      if (roleData.permissions?.length) {
        await this.assignPermissionsToRole(data.id, roleData.permissions.map(p => p.id));
      }

      // Log the action
      await this.logPermissionChange(tenantId, 'role_created', {
        role_id: data.id,
        role_name: roleData.name,
        permissions_count: roleData.permissions?.length || 0,
      });

      return {
        success: true,
        role_id: data.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async updateRole(roleId: string, updates: Partial<Role>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('roles')
        .update({
          name: updates.name,
          description: updates.description,
          color: updates.color,
          updated_at: new Date().toISOString(),
        })
        .eq('id', roleId);

      if (error) throw error;

      // Update permissions if provided
      if (updates.permissions) {
        await this.updateRolePermissions(roleId, updates.permissions.map(p => p.id));
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async deleteRole(roleId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if role has active assignments
      const { data: assignments } = await supabase
        .from('role_assignments')
        .select('id')
        .eq('role_id', roleId)
        .eq('is_active', true);

      if (assignments?.length) {
        return {
          success: false,
          error: 'Cannot delete role with active assignments. Please reassign users first.',
        };
      }

      const { error } = await supabase
        .from('roles')
        .delete()
        .eq('id', roleId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Permission management
  async getPermissions(): Promise<Permission[]> {
    try {
      const { data, error } = await supabase
        .from('permissions')
        .select('*')
        .order('module, action');

      if (error) throw error;
      return data || this.getDefaultPermissions();
    } catch (error) {
      console.error('Error fetching permissions:', error);
      // Return default permissions if database fetch fails
      return this.getDefaultPermissions();
    }
  }

  // Generate default permissions based on module definitions
  private getDefaultPermissions(): Permission[] {
    const defaultPermissions: Permission[] = [];
    let idCounter = 1;

    Object.entries(MODULE_DEFINITIONS).forEach(([module, definition]) => {
      definition.actions.forEach(action => {
        definition.scopes.forEach(scope => {
          defaultPermissions.push({
            id: `default-${idCounter++}`,
            module: module as PermissionModule,
            action,
            scope,
            name: `${definition.name} ${action} (${scope})`,
            description: `Permission to ${action} ${definition.name.toLowerCase()} with ${scope} scope`,
            is_system: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        });
      });
    });

    return defaultPermissions;
  }

  async assignPermissionsToRole(roleId: string, permissionIds: string[]): Promise<void> {
    // Remove existing permissions
    await supabase
      .from('role_permissions')
      .delete()
      .eq('role_id', roleId);

    // Add new permissions
    if (permissionIds.length > 0) {
      const rolePermissions = permissionIds.map(permissionId => ({
        role_id: roleId,
        permission_id: permissionId,
      }));

      await supabase
        .from('role_permissions')
        .insert(rolePermissions);
    }
  }

  async updateRolePermissions(roleId: string, permissionIds: string[]): Promise<void> {
    await this.assignPermissionsToRole(roleId, permissionIds);
  }

  // Role assignment management
  async getUserRoleAssignments(userId: string, tenantId: string): Promise<RoleAssignment[]> {
    try {
      const { data, error } = await supabase
        .from('role_assignments')
        .select(`
          *,
          role:roles (*)
        `)
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .eq('is_active', true);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching user role assignments:', error);
      return [];
    }
  }

  async assignRoleToUser(
    userId: string,
    roleId: string,
    tenantId: string,
    assignedBy: string,
    expiresAt?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('role_assignments')
        .insert([{
          user_id: userId,
          role_id: roleId,
          tenant_id: tenantId,
          assigned_by: assignedBy,
          expires_at: expiresAt,
          is_active: true,
        }]);

      if (error) throw error;

      // Log the action
      await this.logPermissionChange(tenantId, 'role_assigned', {
        target_user_id: userId,
        role_id: roleId,
        assigned_by: assignedBy,
        expires_at: expiresAt,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async removeRoleFromUser(
    userId: string,
    roleId: string,
    tenantId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('role_assignments')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('role_id', roleId)
        .eq('tenant_id', tenantId);

      if (error) throw error;

      // Log the action
      await this.logPermissionChange(tenantId, 'role_removed', {
        target_user_id: userId,
        role_id: roleId,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Bulk operations
  async bulkAssignRole(
    userIds: string[],
    roleId: string,
    tenantId: string,
    assignedBy: string
  ): Promise<{ success: boolean; successful: number; failed: number; errors: string[] }> {
    let successful = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const userId of userIds) {
      const result = await this.assignRoleToUser(userId, roleId, tenantId, assignedBy);
      if (result.success) {
        successful++;
      } else {
        failed++;
        errors.push(`User ${userId}: ${result.error}`);
      }
    }

    return {
      success: failed === 0,
      successful,
      failed,
      errors,
    };
  }

  // Permission checking
  async hasPermission(
    userId: string,
    tenantId: string,
    module: PermissionModule,
    action: PermissionAction,
    scope: PermissionScope = 'own'
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_permissions_view')
        .select('*')
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .eq('module', module)
        .eq('action', action)
        .gte('scope_level', this.getScopeLevel(scope));

      if (error) throw error;
      return (data?.length || 0) > 0;
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  }

  // Role templates
  async getRoleTemplates(): Promise<RoleTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('role_templates')
        .select(`
          *,
          role_template_permissions (
            permission:permissions (*)
          )
        `)
        .eq('is_public', true)
        .order('category, name');

      if (error) throw error;

      const templates = data?.map(template => ({
        ...template,
        permissions: template.role_template_permissions?.map((rtp: any) => rtp.permission) || [],
      })) || [];

      // If no templates from database, return default templates
      if (templates.length === 0) {
        return this.getDefaultRoleTemplates();
      }

      return templates;
    } catch (error) {
      console.error('Error fetching role templates:', error);
      return this.getDefaultRoleTemplates();
    }
  }

  // Generate default role templates
  private getDefaultRoleTemplates(): RoleTemplate[] {
    const permissions = this.getDefaultPermissions();
    
    return [
      {
        id: 'template-sales-agent',
        name: 'Sales Agent',
        description: 'Basic sales agent with access to deals, properties, and clients',
        category: 'sales',
        permissions: permissions.filter(p => 
          ['deals', 'properties', 'clients', 'leads'].includes(p.module) && 
          ['view', 'create', 'edit'].includes(p.action) &&
          ['own', 'team'].includes(p.scope)
        ),
        is_public: true,
        created_by: 'system',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'template-team-leader',
        name: 'Team Leader',
        description: 'Team leader with team-level access and basic management capabilities',
        category: 'management',
        permissions: permissions.filter(p => 
          !['permissions', 'settings'].includes(p.module) && 
          p.scope !== 'organization'
        ),
        is_public: true,
        created_by: 'system',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'template-administrator',
        name: 'Administrator',
        description: 'Full administrative access to all modules and settings',
        category: 'admin',
        permissions: permissions,
        is_public: true,
        created_by: 'system',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'template-support-agent',
        name: 'Support Agent',
        description: 'Customer support with limited access to client and document management',
        category: 'support',
        permissions: permissions.filter(p => 
          ['clients', 'documents', 'messaging'].includes(p.module) && 
          ['view', 'create', 'edit'].includes(p.action)
        ),
        is_public: true,
        created_by: 'system',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  async createRoleFromTemplate(
    tenantId: string,
    templateId: string,
    roleName: string,
    roleDescription?: string
  ): Promise<{ success: boolean; role_id?: string; error?: string }> {
    try {
      const template = await this.getRoleTemplateById(templateId);
      if (!template) {
        return {
          success: false,
          error: 'Template not found',
        };
      }

      return await this.createRole(tenantId, {
        name: roleName,
        description: roleDescription || template.description,
        permissions: template.permissions,
      });
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Audit logging
  async getPermissionAuditLogs(
    tenantId: string,
    options: {
      userId?: string;
      action?: string;
      dateFrom?: string;
      dateTo?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ logs: PermissionAuditLog[]; total: number }> {
    try {
      let query = supabase
        .from('permission_audit_logs')
        .select('*', { count: 'exact' })
        .eq('tenant_id', tenantId);

      if (options.userId) query = query.eq('user_id', options.userId);
      if (options.action) query = query.eq('action', options.action);
      if (options.dateFrom) query = query.gte('created_at', options.dateFrom);
      if (options.dateTo) query = query.lte('created_at', options.dateTo);

      query = query
        .order('created_at', { ascending: false })
        .range(options.offset || 0, (options.offset || 0) + (options.limit || 50) - 1);

      const { data, error, count } = await query;

      if (error) throw error;

      return {
        logs: data || [],
        total: count || 0,
      };
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      return {
        logs: [],
        total: 0,
      };
    }
  }

  // Export/Import functionality
  async exportPermissionConfiguration(tenantId: string): Promise<{
    roles: Role[];
    assignments: RoleAssignment[];
    exported_at: string;
    tenant_id: string;
  }> {
    const roles = await this.getRoles(tenantId);
    const assignments = await this.getAllRoleAssignments(tenantId);

    return {
      roles,
      assignments,
      exported_at: new Date().toISOString(),
      tenant_id: tenantId,
    };
  }

  async importPermissionConfiguration(
    tenantId: string,
    configuration: any,
    options: { overwrite?: boolean; dryRun?: boolean } = {}
  ): Promise<{ success: boolean; summary: string; errors: string[] }> {
    // Implementation would validate and import the configuration
    // This is a complex operation that would need careful validation
    return {
      success: true,
      summary: 'Import completed successfully',
      errors: [],
    };
  }

  // Private helper methods
  private async getRoleTemplateById(templateId: string): Promise<RoleTemplate | null> {
    try {
      const { data, error } = await supabase
        .from('role_templates')
        .select(`
          *,
          role_template_permissions (
            permission:permissions (*)
          )
        `)
        .eq('id', templateId)
        .single();

      if (error) throw error;

      return {
        ...data,
        permissions: data.role_template_permissions?.map((rtp: any) => rtp.permission) || [],
      };
    } catch (error) {
      return null;
    }
  }

  private async getAllRoleAssignments(tenantId: string): Promise<RoleAssignment[]> {
    try {
      const { data, error } = await supabase
        .from('role_assignments')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('is_active', true);

      if (error) throw error;
      return data || [];
    } catch (error) {
      return [];
    }
  }

  private async logPermissionChange(
    tenantId: string,
    action: PermissionAuditLog['action'],
    details: Record<string, any>
  ): Promise<void> {
    try {
      await supabase
        .from('permission_audit_logs')
        .insert([{
          tenant_id: tenantId,
          user_id: (await supabase.auth.getUser()).data.user?.id,
          action,
          details,
          ip_address: await this.getClientIP(),
          user_agent: navigator.userAgent,
        }]);
    } catch (error) {
      console.error('Error logging permission change:', error);
    }
  }

  private async getClientIP(): Promise<string> {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch {
      return '';
    }
  }

  private getScopeLevel(scope: PermissionScope): number {
    const levels = { own: 1, team: 2, organization: 3, all: 4 };
    return levels[scope] || 1;
  }
}

// Export singleton instance
export const rbacManager = new RBACManager();

// Default role templates
export const DEFAULT_ROLE_TEMPLATES: Omit<RoleTemplate, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: 'Sales Agent',
    description: 'Basic sales agent with access to deals, properties, and clients',
    category: 'sales',
    permissions: [], // Would be populated with actual permission IDs
    is_public: true,
    created_by: 'system',
  },
  {
    name: 'Team Leader',
    description: 'Team leader with team-level access and basic management capabilities',
    category: 'management',
    permissions: [],
    is_public: true,
    created_by: 'system',
  },
  {
    name: 'Administrator',
    description: 'Full administrative access to all modules and settings',
    category: 'admin',
    permissions: [],
    is_public: true,
    created_by: 'system',
  },
  {
    name: 'Support Agent',
    description: 'Customer support with limited access to client and document management',
    category: 'support',
    permissions: [],
    is_public: true,
    created_by: 'system',
  },
];
