import { useState, useEffect } from "react";
import { useAuth } from "./useAuth";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "owner" | "admin" | "agent" | "assistant";
  status: "active" | "inactive" | "pending";
  avatar?: string;
  joined_date: string;
  last_active: string;
  deals_count: number;
  clients_count: number;
  revenue_generated: number;
  permissions: string[];
  department?: string;
  location?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface TeamStats {
  totalMembers: number;
  activeAgents: number;
  pendingInvites: number;
  administrators: number;
  totalMembersChange: number;
  activeAgentsChange: number;
  pendingInvitesChange: number;
  administratorsChange: number;
  avgDealsPerAgent: number;
  avgClientsPerAgent: number;
  totalRevenue: number;
  teamGrowthRate: number;
}

export interface TeamState {
  members: TeamMember[];
  stats: TeamStats;
  loading: boolean;
  error: string | null;
}

const ROLE_PERMISSIONS = {
  owner: [
    'manage_team',
    'manage_settings',
    'manage_billing',
    'view_all_data',
    'edit_all_data',
    'delete_data',
    'export_data',
    'manage_integrations'
  ],
  admin: [
    'manage_team',
    'manage_settings',
    'view_all_data',
    'edit_all_data',
    'delete_data',
    'export_data',
    'manage_integrations'
  ],
  agent: [
    'view_own_data',
    'edit_own_data',
    'create_leads',
    'manage_clients',
    'manage_properties',
    'schedule_appointments',
    'export_own_data'
  ],
  assistant: [
    'view_assigned_data',
    'schedule_appointments',
    'update_client_info',
    'view_reports'
  ]
};

export function useTeam() {
  const [state, setState] = useState<TeamState>({
    members: [],
    stats: {
      totalMembers: 0,
      activeAgents: 0,
      pendingInvites: 0,
      administrators: 0,
      totalMembersChange: 0,
      activeAgentsChange: 0,
      pendingInvitesChange: 0,
      administratorsChange: 0,
      avgDealsPerAgent: 0,
      avgClientsPerAgent: 0,
      totalRevenue: 0,
      teamGrowthRate: 0
    },
    loading: true,
    error: null,
  });
  
  const { user } = useAuth();

  useEffect(() => {
    const loadTeamData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const now = new Date();
        
        // Mock team member data
        const mockMembers: TeamMember[] = [
          {
            id: "1",
            name: "Sarah Johnson",
            email: "sarah@dealhaven.com",
            phone: "(555) 123-4567",
            role: "owner",
            status: "active",
            avatar: "",
            joined_date: "2023-01-15",
            last_active: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
            deals_count: 12,
            clients_count: 45,
            revenue_generated: 2400000,
            permissions: ROLE_PERMISSIONS.owner,
            department: "Leadership",
            location: "New York, NY",
            bio: "Founder and CEO with 15+ years in real estate. Leading the team to excellence.",
            created_at: new Date(now.getTime() - 300 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "2",
            name: "Mike Rodriguez",
            email: "mike@dealhaven.com",
            phone: "(555) 234-5678",
            role: "agent",
            status: "active",
            avatar: "",
            joined_date: "2023-03-22",
            last_active: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(),
            deals_count: 8,
            clients_count: 32,
            revenue_generated: 1800000,
            permissions: ROLE_PERMISSIONS.agent,
            department: "Sales",
            location: "Los Angeles, CA",
            bio: "Top performing agent specializing in luxury residential properties.",
            created_at: new Date(now.getTime() - 240 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "3",
            name: "Lisa Wang",
            email: "lisa@dealhaven.com",
            phone: "(555) 345-6789",
            role: "agent",
            status: "active",
            avatar: "",
            joined_date: "2023-05-10",
            last_active: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
            deals_count: 6,
            clients_count: 28,
            revenue_generated: 1200000,
            permissions: ROLE_PERMISSIONS.agent,
            department: "Sales",
            location: "Chicago, IL",
            bio: "Commercial real estate specialist with expertise in office and retail spaces.",
            created_at: new Date(now.getTime() - 200 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "4",
            name: "David Chen",
            email: "david@dealhaven.com",
            phone: "(555) 456-7890",
            role: "admin",
            status: "active",
            avatar: "",
            joined_date: "2023-02-08",
            last_active: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(),
            deals_count: 5,
            clients_count: 22,
            revenue_generated: 950000,
            permissions: ROLE_PERMISSIONS.admin,
            department: "Operations",
            location: "Austin, TX",
            bio: "Operations manager ensuring smooth daily operations and team coordination.",
            created_at: new Date(now.getTime() - 280 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "5",
            name: "Emma Wilson",
            email: "emma@dealhaven.com",
            phone: "(555) 567-8901",
            role: "assistant",
            status: "pending",
            avatar: "",
            joined_date: "2024-01-05",
            last_active: new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString(),
            deals_count: 0,
            clients_count: 8,
            revenue_generated: 0,
            permissions: ROLE_PERMISSIONS.assistant,
            department: "Support",
            location: "Miami, FL",
            bio: "Administrative assistant supporting the sales team with client coordination.",
            created_at: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "6",
            name: "Alex Rodriguez",
            email: "alex@dealhaven.com",
            phone: "(555) 678-9012",
            role: "agent",
            status: "active",
            avatar: "",
            joined_date: "2023-08-15",
            last_active: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString(),
            deals_count: 9,
            clients_count: 35,
            revenue_generated: 2100000,
            permissions: ROLE_PERMISSIONS.agent,
            department: "Sales",
            location: "Seattle, WA",
            bio: "Rising star agent with focus on first-time home buyers and investment properties.",
            created_at: new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "7",
            name: "Jennifer Taylor",
            email: "jennifer@dealhaven.com",
            phone: "(555) 789-0123",
            role: "admin",
            status: "active",
            avatar: "",
            joined_date: "2023-04-20",
            last_active: new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString(),
            deals_count: 3,
            clients_count: 15,
            revenue_generated: 650000,
            permissions: ROLE_PERMISSIONS.admin,
            department: "Marketing",
            location: "Denver, CO",
            bio: "Marketing director managing lead generation and brand development initiatives.",
            created_at: new Date(now.getTime() - 220 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "8",
            name: "Robert Smith",
            email: "robert@dealhaven.com",
            phone: "(555) 890-1234",
            role: "agent",
            status: "inactive",
            avatar: "",
            joined_date: "2023-06-30",
            last_active: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            deals_count: 2,
            clients_count: 12,
            revenue_generated: 420000,
            permissions: ROLE_PERMISSIONS.agent,
            department: "Sales",
            location: "Phoenix, AZ",
            bio: "Agent on temporary leave. Specializes in desert properties and retirement communities.",
            created_at: new Date(now.getTime() - 150 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        // Calculate statistics
        const totalMembers = mockMembers.length;
        const activeAgents = mockMembers.filter(m => m.role === "agent" && m.status === "active").length;
        const pendingInvites = mockMembers.filter(m => m.status === "pending").length;
        const administrators = mockMembers.filter(m => ["owner", "admin"].includes(m.role)).length;

        // Previous month stats for comparison (simulated)
        const lastMonthTotalMembers = totalMembers - 1; // Simulate growth
        const lastMonthActiveAgents = activeAgents;
        const lastMonthPendingInvites = pendingInvites + 1; // Simulate processed invites
        const lastMonthAdministrators = administrators;

        const activeAgentsData = mockMembers.filter(m => m.role === "agent" && m.status === "active");
        const avgDealsPerAgent = activeAgentsData.length > 0 
          ? Math.round(activeAgentsData.reduce((sum, agent) => sum + agent.deals_count, 0) / activeAgentsData.length)
          : 0;
        const avgClientsPerAgent = activeAgentsData.length > 0 
          ? Math.round(activeAgentsData.reduce((sum, agent) => sum + agent.clients_count, 0) / activeAgentsData.length)
          : 0;
        const totalRevenue = mockMembers.reduce((sum, member) => sum + member.revenue_generated, 0);

        const stats: TeamStats = {
          totalMembers,
          activeAgents,
          pendingInvites,
          administrators,
          totalMembersChange: ((totalMembers - lastMonthTotalMembers) / lastMonthTotalMembers) * 100,
          activeAgentsChange: lastMonthActiveAgents > 0 
            ? ((activeAgents - lastMonthActiveAgents) / lastMonthActiveAgents) * 100 
            : 0,
          pendingInvitesChange: lastMonthPendingInvites > 0 
            ? ((pendingInvites - lastMonthPendingInvites) / lastMonthPendingInvites) * 100 
            : 0,
          administratorsChange: lastMonthAdministrators > 0 
            ? ((administrators - lastMonthAdministrators) / lastMonthAdministrators) * 100 
            : 0,
          avgDealsPerAgent,
          avgClientsPerAgent,
          totalRevenue,
          teamGrowthRate: 12.5 // Simulated annual growth rate
        };

        setState({
          members: mockMembers,
          stats,
          loading: false,
          error: null,
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load team data'
        }));
      }
    };

    loadTeamData();
  }, [user]);

  const addMember = (newMember: Omit<TeamMember, 'id' | 'created_at' | 'updated_at'>) => {
    const member: TeamMember = {
      ...newMember,
      id: Date.now().toString(),
      permissions: ROLE_PERMISSIONS[newMember.role] || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const members = [member, ...prev.members];
      const updatedStats = calculateStats(members);
      
      return {
        ...prev,
        members,
        stats: updatedStats
      };
    });

    return member;
  };

  const updateMember = (id: string, updates: Partial<TeamMember>) => {
    setState(prev => {
      const members = prev.members.map(member => 
        member.id === id 
          ? { 
              ...member, 
              ...updates, 
              permissions: updates.role ? ROLE_PERMISSIONS[updates.role] || member.permissions : member.permissions,
              updated_at: new Date().toISOString() 
            }
          : member
      );
      const updatedStats = calculateStats(members);

      return {
        ...prev,
        members,
        stats: updatedStats
      };
    });
  };

  const deleteMember = (id: string) => {
    setState(prev => {
      const members = prev.members.filter(member => member.id !== id);
      const updatedStats = calculateStats(members);

      return {
        ...prev,
        members,
        stats: updatedStats
      };
    });
  };

  const getMemberById = (id: string) => {
    return state.members.find(member => member.id === id);
  };

  // Helper function to recalculate stats
  const calculateStats = (members: TeamMember[]): TeamStats => {
    const totalMembers = members.length;
    const activeAgents = members.filter(m => m.role === "agent" && m.status === "active").length;
    const pendingInvites = members.filter(m => m.status === "pending").length;
    const administrators = members.filter(m => ["owner", "admin"].includes(m.role)).length;

    const activeAgentsData = members.filter(m => m.role === "agent" && m.status === "active");
    const avgDealsPerAgent = activeAgentsData.length > 0 
      ? Math.round(activeAgentsData.reduce((sum, agent) => sum + agent.deals_count, 0) / activeAgentsData.length)
      : 0;
    const avgClientsPerAgent = activeAgentsData.length > 0 
      ? Math.round(activeAgentsData.reduce((sum, agent) => sum + agent.clients_count, 0) / activeAgentsData.length)
      : 0;
    const totalRevenue = members.reduce((sum, member) => sum + member.revenue_generated, 0);

    return {
      ...state.stats,
      totalMembers,
      activeAgents,
      pendingInvites,
      administrators,
      avgDealsPerAgent,
      avgClientsPerAgent,
      totalRevenue
    };
  };

  const getRolePermissions = (role: TeamMember['role']) => {
    return ROLE_PERMISSIONS[role] || [];
  };

  const hasPermission = (memberRole: TeamMember['role'], permission: string) => {
    return ROLE_PERMISSIONS[memberRole]?.includes(permission) || false;
  };

  return {
    ...state,
    addMember,
    updateMember,
    deleteMember,
    getMemberById,
    getRolePermissions,
    hasPermission
  };
}
