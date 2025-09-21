import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { useRealtimeStore } from "@/stores/realtimeStore";

export interface Permission {
  id: string;
  name: string;
  module: "deals" | "properties" | "clients" | "leads" | "calendar" | "documents" | "finance" | "reports" | "team" | "settings" | "permissions" | "messaging" | "notifications";
  action: "view" | "create" | "edit" | "delete" | "manage";
  description: string;
  scope: "own" | "team" | "all";
  is_system: boolean;
  created_at: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  category: "sales" | "management" | "admin" | "support" | "custom";
  permissions: string[]; // Permission IDs
  is_system: boolean;
  is_active: boolean;
  user_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface RoleTemplate {
  id: string;
  name: string;
  description: string;
  category: "sales" | "management" | "admin" | "support";
  permissions: string[];
  modules: string[];
  recommended_for: string[];
  usage_count: number;
  is_popular: boolean;
}

export interface RoleAssignment {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_avatar?: string;
  role_id: string;
  role_name: string;
  assigned_by: string;
  assigned_by_name: string;
  assigned_at: string;
  status: "active" | "inactive" | "pending";
  last_login?: string;
}

export interface AuditLog {
  id: string;
  action: "role_created" | "role_updated" | "role_deleted" | "permission_granted" | "permission_revoked" | "user_assigned" | "user_unassigned" | "template_used" | "settings_changed";
  actor_id: string;
  actor_name: string;
  target_type: "role" | "permission" | "user" | "template" | "settings";
  target_id: string;
  target_name?: string;
  details: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  timestamp: string;
}

export interface PermissionStats {
  total_roles: number;
  total_permissions: number;
  total_assignments: number;
  recent_activity: number;
  active_users: number;
  system_roles: number;
  custom_roles: number;
  template_usage: number;
  changes_this_week: number;
  permission_coverage: number; // Percentage of permissions actually used
}

export interface PermissionsState {
  permissions: Permission[];
  roles: Role[];
  templates: RoleTemplate[];
  assignments: RoleAssignment[];
  auditLogs: AuditLog[];
  stats: PermissionStats;
  loading: boolean;
  error: string | null;
  filters: {
    roleSearch: string;
    permissionSearch: string;
    userSearch: string;
    auditSearch: string;
    roleCategory: string;
    permissionModule: string;
    assignmentStatus: string;
    auditAction: string;
  };
}

export function usePermissionsEnhanced() {
  const [state, setState] = useState<PermissionsState>({
    permissions: [],
    roles: [],
    templates: [],
    assignments: [],
    auditLogs: [],
    stats: {
      total_roles: 0,
      total_permissions: 0,
      total_assignments: 0,
      recent_activity: 0,
      active_users: 0,
      system_roles: 0,
      custom_roles: 0,
      template_usage: 0,
      changes_this_week: 0,
      permission_coverage: 0,
    },
    loading: true,
    error: null,
    filters: {
      roleSearch: "",
      permissionSearch: "",
      userSearch: "",
      auditSearch: "",
      roleCategory: "all",
      permissionModule: "all",
      assignmentStatus: "all",
      auditAction: "all",
    },
  });

  const { user } = useAuth();
  const { emitEvent, addActivity } = useRealtimeStore();

  useEffect(() => {
    const loadPermissionsData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Mock permissions data - comprehensive RBAC permissions
        const mockPermissions: Permission[] = [
          // Deals Module
          { id: "perm-1", name: "View Deals", module: "deals", action: "view", description: "View deal information", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-2", name: "Create Deals", module: "deals", action: "create", description: "Create new deals", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-3", name: "Edit Deals", module: "deals", action: "edit", description: "Edit deal information", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-4", name: "Delete Deals", module: "deals", action: "delete", description: "Delete deals", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-5", name: "Manage All Deals", module: "deals", action: "manage", description: "Full access to all deals", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Properties Module
          { id: "perm-6", name: "View Properties", module: "properties", action: "view", description: "View property listings", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-7", name: "Create Properties", module: "properties", action: "create", description: "Create new property listings", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-8", name: "Edit Properties", module: "properties", action: "edit", description: "Edit property information", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-9", name: "Delete Properties", module: "properties", action: "delete", description: "Delete property listings", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-10", name: "Manage All Properties", module: "properties", action: "manage", description: "Full access to all properties", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Clients Module
          { id: "perm-11", name: "View Clients", module: "clients", action: "view", description: "View client information", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-12", name: "Create Clients", module: "clients", action: "create", description: "Create new clients", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-13", name: "Edit Clients", module: "clients", action: "edit", description: "Edit client information", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-14", name: "Delete Clients", module: "clients", action: "delete", description: "Delete clients", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-15", name: "Manage All Clients", module: "clients", action: "manage", description: "Full access to all clients", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Calendar Module
          { id: "perm-16", name: "View Calendar", module: "calendar", action: "view", description: "View calendar and appointments", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-17", name: "Create Appointments", module: "calendar", action: "create", description: "Create new appointments", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-18", name: "Edit Appointments", module: "calendar", action: "edit", description: "Edit appointments", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-19", name: "Delete Appointments", module: "calendar", action: "delete", description: "Delete appointments", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-20", name: "Manage All Appointments", module: "calendar", action: "manage", description: "Full access to all appointments", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Documents Module
          { id: "perm-21", name: "View Documents", module: "documents", action: "view", description: "View documents and files", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-22", name: "Upload Documents", module: "documents", action: "create", description: "Upload new documents", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-23", name: "Edit Documents", module: "documents", action: "edit", description: "Edit document information", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-24", name: "Delete Documents", module: "documents", action: "delete", description: "Delete documents", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-25", name: "Manage All Documents", module: "documents", action: "manage", description: "Full access to all documents", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Finance Module
          { id: "perm-26", name: "View Finance", module: "finance", action: "view", description: "View financial information", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-27", name: "Create Financial Records", module: "finance", action: "create", description: "Create financial records", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-28", name: "Edit Finance", module: "finance", action: "edit", description: "Edit financial information", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-29", name: "Delete Financial Records", module: "finance", action: "delete", description: "Delete financial records", scope: "own", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-30", name: "Manage All Finance", module: "finance", action: "manage", description: "Full access to all financial data", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Reports Module
          { id: "perm-31", name: "View Reports", module: "reports", action: "view", description: "View analytics and reports", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-32", name: "Create Reports", module: "reports", action: "create", description: "Create custom reports", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-33", name: "Export Reports", module: "reports", action: "edit", description: "Export report data", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-34", name: "Manage All Reports", module: "reports", action: "manage", description: "Full access to all reports", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Team Module
          { id: "perm-35", name: "View Team", module: "team", action: "view", description: "View team members", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-36", name: "Invite Team Members", module: "team", action: "create", description: "Invite new team members", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-37", name: "Edit Team Members", module: "team", action: "edit", description: "Edit team member information", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-38", name: "Remove Team Members", module: "team", action: "delete", description: "Remove team members", scope: "team", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-39", name: "Manage All Team", module: "team", action: "manage", description: "Full team management access", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Settings Module
          { id: "perm-40", name: "View Settings", module: "settings", action: "view", description: "View system settings", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-41", name: "Edit Settings", module: "settings", action: "edit", description: "Edit system settings", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-42", name: "Manage System Settings", module: "settings", action: "manage", description: "Full system settings access", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Permissions Module
          { id: "perm-43", name: "View Permissions", module: "permissions", action: "view", description: "View roles and permissions", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-44", name: "Create Roles", module: "permissions", action: "create", description: "Create new roles", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-45", name: "Edit Permissions", module: "permissions", action: "edit", description: "Edit roles and permissions", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-46", name: "Delete Roles", module: "permissions", action: "delete", description: "Delete roles", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-47", name: "Manage All Permissions", module: "permissions", action: "manage", description: "Full permissions management", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Messaging Module
          { id: "perm-48", name: "View Messages", module: "messaging", action: "view", description: "View messages and conversations", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-49", name: "Send Messages", module: "messaging", action: "create", description: "Send messages", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-50", name: "Manage Messages", module: "messaging", action: "manage", description: "Full messaging access", scope: "all", is_system: true, created_at: new Date().toISOString() },

          // Notifications Module
          { id: "perm-51", name: "View Notifications", module: "notifications", action: "view", description: "View notifications", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-52", name: "Create Notifications", module: "notifications", action: "create", description: "Create notification rules", scope: "all", is_system: true, created_at: new Date().toISOString() },
          { id: "perm-53", name: "Manage Notifications", module: "notifications", action: "manage", description: "Full notifications management", scope: "all", is_system: true, created_at: new Date().toISOString() },
        ];

        // Mock role templates
        const mockTemplates: RoleTemplate[] = [
          {
            id: "template-1",
            name: "Sales Agent",
            description: "Standard permissions for sales team members",
            category: "sales",
            permissions: ["perm-1", "perm-2", "perm-3", "perm-6", "perm-7", "perm-8", "perm-11", "perm-12", "perm-13", "perm-16", "perm-17", "perm-18", "perm-21", "perm-48", "perm-49", "perm-51"],
            modules: ["deals", "properties", "clients", "calendar", "documents", "messaging", "notifications"],
            recommended_for: ["New sales team members", "Field agents", "Junior sales staff"],
            usage_count: 45,
            is_popular: true,
          },
          {
            id: "template-2",
            name: "Team Leader",
            description: "Enhanced permissions for team leaders and managers",
            category: "management",
            permissions: ["perm-1", "perm-2", "perm-3", "perm-4", "perm-6", "perm-7", "perm-8", "perm-9", "perm-11", "perm-12", "perm-13", "perm-14", "perm-16", "perm-17", "perm-18", "perm-19", "perm-21", "perm-22", "perm-23", "perm-26", "perm-27", "perm-28", "perm-31", "perm-32", "perm-35", "perm-36", "perm-37", "perm-48", "perm-49", "perm-51", "perm-52"],
            modules: ["deals", "properties", "clients", "calendar", "documents", "finance", "reports", "team", "messaging", "notifications"],
            recommended_for: ["Team leaders", "Department managers", "Senior sales staff"],
            usage_count: 28,
            is_popular: true,
          },
          {
            id: "template-3",
            name: "Administrator",
            description: "Full system access for administrators",
            category: "admin",
            permissions: mockPermissions.map(p => p.id), // All permissions
            modules: ["deals", "properties", "clients", "calendar", "documents", "finance", "reports", "team", "settings", "permissions", "messaging", "notifications"],
            recommended_for: ["System administrators", "IT managers", "Owner"],
            usage_count: 12,
            is_popular: false,
          },
          {
            id: "template-4",
            name: "Support Agent",
            description: "Customer support and assistance permissions",
            category: "support",
            permissions: ["perm-1", "perm-6", "perm-11", "perm-13", "perm-16", "perm-17", "perm-18", "perm-21", "perm-22", "perm-48", "perm-49", "perm-51"],
            modules: ["deals", "properties", "clients", "calendar", "documents", "messaging", "notifications"],
            recommended_for: ["Customer support staff", "Help desk agents", "Account managers"],
            usage_count: 18,
            is_popular: false,
          },
        ];

        // Mock roles
        const mockRoles: Role[] = [
          {
            id: "role-1",
            name: "Sales Representative",
            description: "Standard sales team member with client and deal management access",
            category: "sales",
            permissions: ["perm-1", "perm-2", "perm-3", "perm-6", "perm-7", "perm-8", "perm-11", "perm-12", "perm-13", "perm-16", "perm-17", "perm-18"],
            is_system: false,
            is_active: true,
            user_count: 12,
            created_by: user?.id || "system",
            created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "role-2",
            name: "Sales Manager",
            description: "Team leader with enhanced permissions and reporting access",
            category: "management",
            permissions: ["perm-1", "perm-2", "perm-3", "perm-4", "perm-5", "perm-6", "perm-7", "perm-8", "perm-9", "perm-11", "perm-12", "perm-13", "perm-14", "perm-15", "perm-31", "perm-32", "perm-33", "perm-35", "perm-36", "perm-37"],
            is_system: false,
            is_active: true,
            user_count: 3,
            created_by: user?.id || "system",
            created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "role-3",
            name: "System Administrator",
            description: "Full system access for technical administration",
            category: "admin",
            permissions: mockPermissions.map(p => p.id),
            is_system: true,
            is_active: true,
            user_count: 2,
            created_by: "system",
            created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "role-4",
            name: "Support Specialist",
            description: "Customer support with limited system access",
            category: "support",
            permissions: ["perm-1", "perm-6", "perm-11", "perm-13", "perm-16", "perm-17", "perm-18", "perm-21", "perm-48", "perm-49"],
            is_system: false,
            is_active: true,
            user_count: 5,
            created_by: user?.id || "system",
            created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock assignments
        const mockAssignments: RoleAssignment[] = [
          {
            id: "assign-1",
            user_id: "user-1",
            user_name: "Sarah Johnson",
            user_email: "sarah.johnson@company.com",
            role_id: "role-2",
            role_name: "Sales Manager",
            assigned_by: user?.id || "system",
            assigned_by_name: user?.name || "System",
            assigned_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            last_login: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "assign-2",
            user_id: "user-2",
            user_name: "Mike Rodriguez",
            user_email: "mike.rodriguez@company.com",
            role_id: "role-1",
            role_name: "Sales Representative",
            assigned_by: user?.id || "system",
            assigned_by_name: user?.name || "System",
            assigned_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            last_login: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "assign-3",
            user_id: "user-3",
            user_name: "Lisa Wang",
            user_email: "lisa.wang@company.com",
            role_id: "role-1",
            role_name: "Sales Representative",
            assigned_by: user?.id || "system",
            assigned_by_name: user?.name || "System",
            assigned_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            last_login: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "assign-4",
            user_id: "user-4",
            user_name: "David Chen",
            user_email: "david.chen@company.com",
            role_id: "role-3",
            role_name: "System Administrator",
            assigned_by: "system",
            assigned_by_name: "System",
            assigned_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            last_login: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          },
          {
            id: "assign-5",
            user_id: "user-5",
            user_name: "Emma Wilson",
            user_email: "emma.wilson@company.com",
            role_id: "role-4",
            role_name: "Support Specialist",
            assigned_by: user?.id || "system",
            assigned_by_name: user?.name || "System",
            assigned_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            last_login: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock audit logs
        const mockAuditLogs: AuditLog[] = [
          {
            id: "audit-1",
            action: "role_created",
            actor_id: user?.id || "system",
            actor_name: user?.name || "System Admin",
            target_type: "role",
            target_id: "role-4",
            target_name: "Support Specialist",
            details: { role_name: "Support Specialist", permissions_count: 10 },
            ip_address: "192.168.1.100",
            user_agent: "Mozilla/5.0...",
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "audit-2",
            action: "user_assigned",
            actor_id: user?.id || "system",
            actor_name: user?.name || "System Admin",
            target_type: "user",
            target_id: "user-5",
            target_name: "Emma Wilson",
            details: { role_name: "Support Specialist", user_email: "emma.wilson@company.com" },
            ip_address: "192.168.1.100",
            user_agent: "Mozilla/5.0...",
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "audit-3",
            action: "permission_granted",
            actor_id: user?.id || "system",
            actor_name: user?.name || "System Admin",
            target_type: "role",
            target_id: "role-1",
            target_name: "Sales Representative",
            details: { permission_name: "Edit Properties", module: "properties" },
            ip_address: "192.168.1.100",
            user_agent: "Mozilla/5.0...",
            timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "audit-4",
            action: "template_used",
            actor_id: user?.id || "system",
            actor_name: user?.name || "System Admin",
            target_type: "template",
            target_id: "template-1",
            target_name: "Sales Agent",
            details: { created_role: "Sales Representative", template_name: "Sales Agent" },
            ip_address: "192.168.1.100",
            user_agent: "Mozilla/5.0...",
            timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Calculate stats
        const stats: PermissionStats = {
          total_roles: mockRoles.length,
          total_permissions: mockPermissions.length,
          total_assignments: mockAssignments.length,
          recent_activity: mockAuditLogs.length,
          active_users: mockAssignments.filter(a => a.status === "active").length,
          system_roles: mockRoles.filter(r => r.is_system).length,
          custom_roles: mockRoles.filter(r => !r.is_system).length,
          template_usage: mockTemplates.reduce((sum, t) => sum + t.usage_count, 0),
          changes_this_week: mockAuditLogs.filter(log => 
            new Date(log.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ).length,
          permission_coverage: Math.round((mockRoles.reduce((sum, role) => sum + role.permissions.length, 0) / (mockRoles.length * mockPermissions.length)) * 100),
        };

        setState({
          permissions: mockPermissions,
          roles: mockRoles,
          templates: mockTemplates,
          assignments: mockAssignments,
          auditLogs: mockAuditLogs,
          stats,
          loading: false,
          error: null,
          filters: {
            roleSearch: "",
            permissionSearch: "",
            userSearch: "",
            auditSearch: "",
            roleCategory: "all",
            permissionModule: "all",
            assignmentStatus: "all",
            auditAction: "all",
          },
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load permissions data'
        }));
      }
    };

    loadPermissionsData();
  }, [user]);

  // Filtered data based on current filters
  const filteredRoles = useMemo(() => {
    return state.roles.filter(role => {
      if (state.filters.roleSearch && !role.name.toLowerCase().includes(state.filters.roleSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.roleCategory !== "all" && role.category !== state.filters.roleCategory) {
        return false;
      }
      return true;
    });
  }, [state.roles, state.filters.roleSearch, state.filters.roleCategory]);

  const filteredPermissions = useMemo(() => {
    return state.permissions.filter(permission => {
      if (state.filters.permissionSearch && !permission.name.toLowerCase().includes(state.filters.permissionSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.permissionModule !== "all" && permission.module !== state.filters.permissionModule) {
        return false;
      }
      return true;
    });
  }, [state.permissions, state.filters.permissionSearch, state.filters.permissionModule]);

  const filteredAssignments = useMemo(() => {
    return state.assignments.filter(assignment => {
      if (state.filters.userSearch && !assignment.user_name.toLowerCase().includes(state.filters.userSearch.toLowerCase()) && !assignment.user_email.toLowerCase().includes(state.filters.userSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.assignmentStatus !== "all" && assignment.status !== state.filters.assignmentStatus) {
        return false;
      }
      return true;
    });
  }, [state.assignments, state.filters.userSearch, state.filters.assignmentStatus]);

  const filteredAuditLogs = useMemo(() => {
    return state.auditLogs.filter(log => {
      if (state.filters.auditSearch && !log.actor_name.toLowerCase().includes(state.filters.auditSearch.toLowerCase()) && !log.target_name?.toLowerCase().includes(state.filters.auditSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.auditAction !== "all" && log.action !== state.filters.auditAction) {
        return false;
      }
      return true;
    });
  }, [state.auditLogs, state.filters.auditSearch, state.filters.auditAction]);

  // Actions
  const updateFilters = (newFilters: Partial<typeof state.filters>) => {
    setState(prev => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters },
    }));
  };

  const createRole = async (roleData: Omit<Role, 'id' | 'user_count' | 'created_at' | 'updated_at'>) => {
    const newRole: Role = {
      ...roleData,
      id: `role-${Date.now()}`,
      user_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      roles: [newRole, ...prev.roles],
      stats: {
        ...prev.stats,
        total_roles: prev.stats.total_roles + 1,
        custom_roles: prev.stats.custom_roles + 1,
      },
    }));

    // Emit real-time event
    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'permissions',
        recordId: newRole.id,
        user: user?.name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });

    // Add audit log
    const auditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      action: "role_created",
      actor_id: user?.id || "system",
      actor_name: user?.name || "System",
      target_type: "role",
      target_id: newRole.id,
      target_name: newRole.name,
      details: { role_name: newRole.name, permissions_count: newRole.permissions.length },
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      auditLogs: [auditLog, ...prev.auditLogs],
      stats: {
        ...prev.stats,
        recent_activity: prev.stats.recent_activity + 1,
      },
    }));

    return newRole;
  };

  const updateRole = async (id: string, updates: Partial<Role>) => {
    setState(prev => ({
      ...prev,
      roles: prev.roles.map(role =>
        role.id === id
          ? { ...role, ...updates, updated_at: new Date().toISOString() }
          : role
      ),
    }));

    // Add audit log
    const auditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      action: "role_updated",
      actor_id: user?.id || "system",
      actor_name: user?.name || "System",
      target_type: "role",
      target_id: id,
      target_name: updates.name,
      details: updates,
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      auditLogs: [auditLog, ...prev.auditLogs],
    }));
  };

  const deleteRole = async (id: string) => {
    const role = state.roles.find(r => r.id === id);
    
    setState(prev => ({
      ...prev,
      roles: prev.roles.filter(r => r.id !== id),
      assignments: prev.assignments.filter(a => a.role_id !== id),
      stats: {
        ...prev.stats,
        total_roles: prev.stats.total_roles - 1,
        total_assignments: prev.assignments.filter(a => a.role_id !== id).length,
      },
    }));

    if (role) {
      // Add audit log
      const auditLog: AuditLog = {
        id: `audit-${Date.now()}`,
        action: "role_deleted",
        actor_id: user?.id || "system",
        actor_name: user?.name || "System",
        target_type: "role",
        target_id: id,
        target_name: role.name,
        details: { role_name: role.name },
        timestamp: new Date().toISOString(),
      };

      setState(prev => ({
        ...prev,
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
    }
  };

  const assignRole = async (userId: string, roleId: string) => {
    const role = state.roles.find(r => r.id === roleId);
    const existingAssignment = state.assignments.find(a => a.user_id === userId);

    if (existingAssignment) {
      // Update existing assignment
      setState(prev => ({
        ...prev,
        assignments: prev.assignments.map(a =>
          a.user_id === userId
            ? { ...a, role_id: roleId, role_name: role?.name || '', assigned_at: new Date().toISOString() }
            : a
        ),
      }));
    } else {
      // Create new assignment
      const newAssignment: RoleAssignment = {
        id: `assign-${Date.now()}`,
        user_id: userId,
        user_name: `User ${userId}`,
        user_email: `user${userId}@company.com`,
        role_id: roleId,
        role_name: role?.name || '',
        assigned_by: user?.id || "system",
        assigned_by_name: user?.name || "System",
        assigned_at: new Date().toISOString(),
        status: "active",
      };

      setState(prev => ({
        ...prev,
        assignments: [newAssignment, ...prev.assignments],
        stats: {
          ...prev.stats,
          total_assignments: prev.stats.total_assignments + 1,
        },
      }));
    }

    // Add audit log
    const auditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      action: "user_assigned",
      actor_id: user?.id || "system",
      actor_name: user?.name || "System",
      target_type: "user",
      target_id: userId,
      details: { role_name: role?.name, role_id: roleId },
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      auditLogs: [auditLog, ...prev.auditLogs],
    }));
  };

  const unassignRole = async (userId: string) => {
    const assignment = state.assignments.find(a => a.user_id === userId);
    
    setState(prev => ({
      ...prev,
      assignments: prev.assignments.filter(a => a.user_id !== userId),
      stats: {
        ...prev.stats,
        total_assignments: prev.stats.total_assignments - 1,
      },
    }));

    if (assignment) {
      // Add audit log
      const auditLog: AuditLog = {
        id: `audit-${Date.now()}`,
        action: "user_unassigned",
        actor_id: user?.id || "system",
        actor_name: user?.name || "System",
        target_type: "user",
        target_id: userId,
        details: { role_name: assignment.role_name },
        timestamp: new Date().toISOString(),
      };

      setState(prev => ({
        ...prev,
        auditLogs: [auditLog, ...prev.auditLogs],
      }));
    }
  };

  const useTemplate = async (templateId: string, roleName: string) => {
    const template = state.templates.find(t => t.id === templateId);
    
    if (!template) return null;

    const newRole = await createRole({
      name: roleName,
      description: `Created from ${template.name} template`,
      category: template.category,
      permissions: template.permissions,
      is_system: false,
      is_active: true,
      created_by: user?.id || "system",
    });

    // Update template usage count
    setState(prev => ({
      ...prev,
      templates: prev.templates.map(t =>
        t.id === templateId
          ? { ...t, usage_count: t.usage_count + 1 }
          : t
      ),
    }));

    // Add audit log
    const auditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      action: "template_used",
      actor_id: user?.id || "system",
      actor_name: user?.name || "System",
      target_type: "template",
      target_id: templateId,
      target_name: template.name,
      details: { created_role: roleName, template_name: template.name },
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      auditLogs: [auditLog, ...prev.auditLogs],
    }));

    return newRole;
  };

  const exportConfiguration = async () => {
    const config = {
      roles: state.roles.filter(r => !r.is_system),
      templates: state.templates,
      exported_at: new Date().toISOString(),
      exported_by: user?.name || "System",
    };

    const dataStr = JSON.stringify(config, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `permissions_config_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return {
    ...state,
    filteredRoles,
    filteredPermissions,
    filteredAssignments,
    filteredAuditLogs,
    updateFilters,
    createRole,
    updateRole,
    deleteRole,
    assignRole,
    unassignRole,
    useTemplate,
    exportConfiguration,
  };
}
