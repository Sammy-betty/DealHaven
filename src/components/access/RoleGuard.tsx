import { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

export type UserRole = "client" | "agent" | "admin" | "owner";

interface RoleGuardProps {
  children: ReactNode;
  allowedRoles: UserRole[];
  fallback?: ReactNode;
}

export function RoleGuard({ children, allowedRoles, fallback = null }: RoleGuardProps) {
  const { user } = useAuth();
  
  // For now, assume all authenticated users are "agent" level
  // This will integrate with the user_profiles table once authentication is fully implemented
  const userRole: UserRole = "agent";
  
  if (!user) {
    return fallback;
  }
  
  if (!allowedRoles.includes(userRole)) {
    return fallback;
  }
  
  return <>{children}</>;
}

// Convenience components for common role checks
export function AdminOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return <RoleGuard allowedRoles={["admin", "owner"]} fallback={fallback}>{children}</RoleGuard>;
}

export function AgentOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return <RoleGuard allowedRoles={["agent", "admin", "owner"]} fallback={fallback}>{children}</RoleGuard>;
}
