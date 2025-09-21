import { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';

export type UserRole = 'admin' | 'manager' | 'agent' | 'accountant' | 'viewer';

interface RoleGuardProps {
  children: ReactNode;
  allowedRoles: UserRole[];
  fallback?: ReactNode;
  hideWhenRestricted?: boolean;
}

// Mock role system - in real app this would come from user context/JWT
const getCurrentUserRole = (): UserRole => {
  // For demo purposes, return 'admin'. In real app:
  // - Parse from JWT token
  // - Get from user context
  // - Fetch from API based on tenant membership
  return 'admin';
};

export function RoleGuard({ 
  children, 
  allowedRoles, 
  fallback = null, 
  hideWhenRestricted = false 
}: RoleGuardProps) {
  const { user } = useAuth();
  const userRole = getCurrentUserRole();

  // If user is not authenticated, don't show anything
  if (!user) {
    return hideWhenRestricted ? null : fallback;
  }

  // Check if user role is in allowed roles
  const hasAccess = allowedRoles.includes(userRole);

  if (!hasAccess) {
    return hideWhenRestricted ? null : fallback;
  }

  return <>{children}</>;
}

// Convenience components for common role combinations
export function AdminOnly({ children, fallback, hideWhenRestricted }: Omit<RoleGuardProps, 'allowedRoles'>) {
  return (
    <RoleGuard 
      allowedRoles={['admin']} 
      fallback={fallback} 
      hideWhenRestricted={hideWhenRestricted}
    >
      {children}
    </RoleGuard>
  );
}

export function ManagerOrAdmin({ children, fallback, hideWhenRestricted }: Omit<RoleGuardProps, 'allowedRoles'>) {
  return (
    <RoleGuard 
      allowedRoles={['admin', 'manager']} 
      fallback={fallback} 
      hideWhenRestricted={hideWhenRestricted}
    >
      {children}
    </RoleGuard>
  );
}

export function AgentOrAbove({ children, fallback, hideWhenRestricted }: Omit<RoleGuardProps, 'allowedRoles'>) {
  return (
    <RoleGuard 
      allowedRoles={['admin', 'manager', 'agent']} 
      fallback={fallback} 
      hideWhenRestricted={hideWhenRestricted}
    >
      {children}
    </RoleGuard>
  );
}

export function AccountantOrAbove({ children, fallback, hideWhenRestricted }: Omit<RoleGuardProps, 'allowedRoles'>) {
  return (
    <RoleGuard 
      allowedRoles={['admin', 'manager', 'accountant']} 
      fallback={fallback} 
      hideWhenRestricted={hideWhenRestricted}
    >
      {children}
    </RoleGuard>
  );
}

// Hook for programmatic role checking
export function useUserRole() {
  const { user } = useAuth();
  const role = getCurrentUserRole();

  return {
    role,
    isAdmin: role === 'admin',
    isManager: role === 'manager',
    isAgent: role === 'agent',
    isAccountant: role === 'accountant',
    isViewer: role === 'viewer',
    hasRole: (roles: UserRole[]) => roles.includes(role),
    canCreate: ['admin', 'manager', 'agent'].includes(role),
    canEdit: ['admin', 'manager', 'agent'].includes(role),
    canDelete: ['admin', 'manager'].includes(role),
    canViewFinancials: ['admin', 'manager', 'accountant'].includes(role),
    isAuthenticated: !!user,
  };
}
