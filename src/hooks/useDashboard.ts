import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { useClients } from "./useClients";
import { useLeads } from "./useLeads";
import { useDeals } from "./useDeals";
import { useAppointments } from "./useAppointments";
import { useFinance } from "./useFinance";
import { useMessages } from "./useMessages";
import { useTeam } from "./useTeam";
import { useProperties } from "./useProperties";

export interface DashboardStats {
  totalClients: number;
  activeDeals: number;
  todayLeads: number;
  monthlyRevenue: number;
  performance: number;
  totalClientsChange: number;
  activeDealsChange: number;
  todayLeadsChange: number;
  monthlyRevenueChange: number;
  performanceChange: number;
  // Real Estate specific KPIs
  activeListings: number;
  totalShowings: number;
  averageDaysOnMarket: number;
  conversionRate: number;
  activeListingsChange: number;
  totalShowingsChange: number;
  averageDaysOnMarketChange: number;
  conversionRateChange: number;
}

export interface TodayPerformance {
  calls: number;
  meetings: number;
  emails: number;
  tasks: number;
  activities: number;
}

export interface ActivityItem {
  id: string;
  type: 'client' | 'lead' | 'deal' | 'appointment' | 'message' | 'task' | 'commission' | 'invoice';
  title: string;
  description: string;
  timestamp: string;
  user: string;
  data?: any;
}

export interface QuickAction {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  description: string;
}

export interface DashboardState {
  stats: DashboardStats;
  todayPerformance: TodayPerformance;
  revenueData: { month: string; revenue: number; target?: number }[];
  activityFeed: ActivityItem[];
  upcomingTasks: ActivityItem[];
  quickActions: QuickAction[];
  loading: boolean;
  error: string | null;
}

export function useDashboard(dateRange?: { from?: Date; to?: Date }) {
  const [state, setState] = useState<DashboardState>({
    stats: {
      totalClients: 0,
      activeDeals: 0,
      todayLeads: 0,
      monthlyRevenue: 0,
      performance: 0,
      totalClientsChange: 0,
      activeDealsChange: 0,
      todayLeadsChange: 0,
      monthlyRevenueChange: 0,
      performanceChange: 0,
      activeListings: 0,
      totalShowings: 0,
      averageDaysOnMarket: 0,
      conversionRate: 0,
      activeListingsChange: 0,
      totalShowingsChange: 0,
      averageDaysOnMarketChange: 0,
      conversionRateChange: 0,
    },
    todayPerformance: {
      calls: 0,
      meetings: 0,
      emails: 0,
      tasks: 0,
      activities: 0,
    },
    revenueData: [],
    activityFeed: [],
    upcomingTasks: [],
    quickActions: [],
    loading: true,
    error: null,
  });

  const { user } = useAuth();
  const clients = useClients();
  const leads = useLeads();
  const deals = useDeals();
  const appointments = useAppointments();
  const finance = useFinance();
  const messages = useMessages();
  const team = useTeam();
  const properties = useProperties();

  // Calculate dashboard stats from all modules
  const dashboardStats = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Use date range if provided, otherwise use default periods
    const rangeStart = dateRange?.from || todayStart;
    const rangeEnd = dateRange?.to || now;
    
    // Today's leads (or leads in selected range)
    const todayLeads = leads.leads.filter(lead => {
      const leadDate = new Date(lead.created_at);
      return leadDate >= rangeStart && leadDate <= rangeEnd;
    }).length;

    // Active deals
    const activeDeals = deals.deals.filter(deal => 
      deal.stage !== 'closed-won' && deal.stage !== 'closed-lost'
    ).length;

    // Total clients
    const totalClients = clients.clients.filter(client => 
      client.status === 'active'
    ).length;

    // Monthly revenue from deals and commissions
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const monthlyDealsRevenue = deals.deals
      .filter(deal => {
        const dealDate = new Date(deal.updated_at || deal.created_at);
        return dealDate >= rangeStart && dealDate <= rangeEnd &&
               deal.stage === 'closed-won';
      })
      .reduce((sum, deal) => sum + (deal.value || 0), 0);

    const monthlyCommissions = finance.commissions
      .filter(commission => {
        const commissionDate = new Date(commission.due_date);
        return commissionDate >= rangeStart && commissionDate <= rangeEnd &&
               commission.status === 'paid';
      })
      .reduce((sum, commission) => sum + commission.commission_amount, 0);

    const monthlyRevenue = monthlyDealsRevenue + monthlyCommissions;

    // Performance score based on various activities
    const todayAppointments = appointments.appointments.filter(apt => {
      const aptDate = new Date(apt.start_time);
      return aptDate >= todayStart && aptDate < new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    }).length;

    const todayMessages = messages.conversations.reduce((sum, conv) => {
      if (conv.last_message) {
        const msgDate = new Date(conv.last_message.timestamp);
        if (msgDate >= todayStart) {
          return sum + 1;
        }
      }
      return sum;
    }, 0);

    const performance = todayLeads + activeDeals + todayAppointments + todayMessages;

    // Real Estate specific KPIs
    const activeListings = properties.properties.filter(prop => 
      prop.status === 'active'
    ).length;

    const totalShowings = appointments.appointments.filter(apt => 
      apt.appointment_type === 'showing'
    ).length;

    // Calculate average days on market for active listings
    const activePropDaysOnMarket = properties.properties
      .filter(prop => prop.status === 'active')
      .map(prop => {
        const listingDate = new Date(prop.listing_date);
        const daysDiff = Math.floor((now.getTime() - listingDate.getTime()) / (1000 * 3600 * 24));
        return daysDiff;
      });
    
    const averageDaysOnMarket = activePropDaysOnMarket.length > 0 
      ? Math.round(activePropDaysOnMarket.reduce((sum, days) => sum + days, 0) / activePropDaysOnMarket.length)
      : 0;

    // Calculate conversion rate (leads to clients)
    const totalLeadsInPeriod = leads.leads.filter(lead => {
      const leadDate = new Date(lead.created_at);
      return leadDate >= rangeStart && leadDate <= rangeEnd;
    }).length;
    
    const convertedClients = clients.clients.filter(client => {
      const clientDate = new Date(client.created_at);
      return clientDate >= rangeStart && clientDate <= rangeEnd;
    }).length;

    const conversionRate = totalLeadsInPeriod > 0 
      ? Math.round((convertedClients / totalLeadsInPeriod) * 100)
      : 0;

    // Calculate percentage changes (simulated for demo)
    const totalClientsChange = 8.3;
    const activeDealsChange = 12.5;
    const todayLeadsChange = -3.2;
    const monthlyRevenueChange = 15.7;
    const performanceChange = 6.8;
    const activeListingsChange = 5.2;
    const totalShowingsChange = 18.4;
    const averageDaysOnMarketChange = -8.1;
    const conversionRateChange = 3.7;

    return {
      totalClients,
      activeDeals,
      todayLeads,
      monthlyRevenue,
      performance,
      totalClientsChange,
      activeDealsChange,
      todayLeadsChange,
      monthlyRevenueChange,
      performanceChange,
      activeListings,
      totalShowings,
      averageDaysOnMarket,
      conversionRate,
      activeListingsChange,
      totalShowingsChange,
      averageDaysOnMarketChange,
      conversionRateChange,
    };
  }, [clients.clients, leads.leads, deals.deals, appointments.appointments, finance.commissions, messages.conversations, properties.properties, dateRange]);

  // Calculate today's performance metrics
  const todayPerformance = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Simulate calls, meetings, emails from various activities
    const todayAppointments = appointments.appointments.filter(apt => {
      const aptDate = new Date(apt.start_time);
      return aptDate >= todayStart && aptDate < new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    });

    const calls = Math.floor(todayAppointments.length * 0.6) + 3; // Some appointments are calls
    const meetings = todayAppointments.filter(apt => apt.appointment_type === 'meeting').length;
    
    // Simulate emails from messages and lead follow-ups
    const emails = Math.floor(leads.leads.filter(lead => {
      const leadDate = new Date(lead.updated_at || lead.created_at);
      return leadDate >= todayStart;
    }).length * 1.5) + 5;

    const tasks = deals.deals.filter(deal => {
      const dealDate = new Date(deal.updated_at || deal.created_at);
      return dealDate >= todayStart;
    }).length + 2;

    const activities = calls + meetings + emails + tasks;

    return {
      calls,
      meetings,
      emails,
      tasks,
      activities,
    };
  }, [appointments.appointments, leads.leads, deals.deals]);

  // Generate revenue chart data
  const revenueData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    
    return months.slice(Math.max(0, currentMonth - 5), currentMonth + 1).map((month, index) => {
      const monthIndex = currentMonth - (months.slice(Math.max(0, currentMonth - 5), currentMonth + 1).length - 1) + index;
      
      // Use actual data for current month, simulated for others
      if (monthIndex === currentMonth) {
        return {
          month,
          revenue: dashboardStats.monthlyRevenue,
          target: dashboardStats.monthlyRevenue * 1.2,
        };
      } else {
        // Generate realistic historical data
        const baseRevenue = 85000 + (monthIndex * 5000) + (Math.random() * 20000);
        return {
          month,
          revenue: Math.round(baseRevenue),
          target: Math.round(baseRevenue * 1.15),
        };
      }
    });
  }, [dashboardStats.monthlyRevenue]);

  // Generate activity feed from all modules
  const activityFeed = useMemo(() => {
    const activities: ActivityItem[] = [];

    // Recent clients
    clients.clients.slice(0, 3).forEach(client => {
      activities.push({
        id: `client-${client.id}`,
        type: 'client',
        title: 'New Client Added',
        description: `${client.name} - ${client.type}`,
        timestamp: client.created_at,
        user: 'You',
        data: client,
      });
    });

    // Recent leads
    leads.leads.slice(0, 3).forEach(lead => {
      activities.push({
        id: `lead-${lead.id}`,
        type: 'lead',
        title: 'Lead Updated',
        description: `${lead.name} - ${lead.status}`,
        timestamp: lead.updated_at || lead.created_at,
        user: 'You',
        data: lead,
      });
    });

    // Recent deals
    deals.deals.slice(0, 3).forEach(deal => {
      activities.push({
        id: `deal-${deal.id}`,
        type: 'deal',
        title: 'Deal Progress',
        description: `${deal.name} - ${deal.stage} - $${deal.value?.toLocaleString()}`,
        timestamp: deal.updated_at || deal.created_at,
        user: deal.assigned_agent || 'You',
        data: deal,
      });
    });

    // Recent appointments
    appointments.appointments.slice(0, 2).forEach(appointment => {
      activities.push({
        id: `appointment-${appointment.id}`,
        type: 'appointment',
        title: 'Appointment Scheduled',
        description: `${appointment.title} with ${appointment.client_name}`,
        timestamp: appointment.created_at,
        user: appointment.assigned_agent || 'You',
        data: appointment,
      });
    });

    // Recent messages
    messages.conversations.slice(0, 2).forEach(conversation => {
      if (conversation.last_message) {
        activities.push({
          id: `message-${conversation.id}`,
          type: 'message',
          title: 'New Message',
          description: `From ${conversation.participant_names.find(name => name !== 'You') || 'Unknown'}`,
          timestamp: conversation.last_message.timestamp,
          user: conversation.last_message.sender_name,
          data: conversation,
        });
      }
    });

    // Recent commissions
    finance.commissions.slice(0, 2).forEach(commission => {
      activities.push({
        id: `commission-${commission.id}`,
        type: 'commission',
        title: 'Commission Updated',
        description: `Deal Commission - $${commission.commission_amount.toLocaleString()}`,
        timestamp: commission.updated_at,
        user: 'You',
        data: commission,
      });
    });

    // Sort by timestamp (most recent first)
    return activities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 20);
  }, [
    clients.clients,
    leads.leads,
    deals.deals,
    appointments.appointments,
    messages.conversations,
    finance.commissions,
  ]);

  // Generate upcoming tasks
  const upcomingTasks = useMemo(() => {
    const tasks: ActivityItem[] = [];
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Upcoming appointments
    appointments.appointments
      .filter(apt => new Date(apt.start_time) > now)
      .slice(0, 3)
      .forEach(appointment => {
        tasks.push({
          id: `task-appointment-${appointment.id}`,
          type: 'appointment',
          title: appointment.title,
          description: `Meeting with ${appointment.client_name}`,
          timestamp: appointment.start_time.toISOString(),
          user: appointment.assigned_agent || 'You',
          data: appointment,
        });
      });

    // Follow-up tasks for leads
    leads.leads
      .filter(lead => lead.status === 'new' || lead.status === 'qualified')
      .slice(0, 2)
      .forEach(lead => {
        tasks.push({
          id: `task-lead-${lead.id}`,
          type: 'task',
          title: 'Follow up with lead',
          description: `Contact ${lead.name}`,
          timestamp: new Date(now.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
          user: 'You',
          data: lead,
        });
      });

    // Deal next steps
    deals.deals
      .filter(deal => deal.stage === 'proposal' || deal.stage === 'negotiation')
      .slice(0, 2)
      .forEach(deal => {
        tasks.push({
          id: `task-deal-${deal.id}`,
          type: 'task',
          title: 'Progress deal',
          description: `Move ${deal.name} to next stage`,
          timestamp: new Date(now.getTime() + Math.random() * 3 * 24 * 60 * 60 * 1000).toISOString(),
          user: deal.assigned_agent || 'You',
          data: deal,
        });
      });

    return tasks
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .slice(0, 5);
  }, [appointments.appointments, leads.leads, deals.deals]);

  // Generate quick actions based on current context
  const quickActions = useMemo(() => {
    const actions: QuickAction[] = [];

    // Add client if we have recent leads
    if (leads.leads.length > 0) {
      actions.push({
        id: 'add-client',
        label: 'Add Client',
        icon: 'Users',
        description: 'Convert a lead to client',
        action: () => {
          // This would be passed from Dashboard component
          console.log('Add client action');
        }
      });
    }

    // Schedule meeting if we have active deals
    if (deals.deals.filter(d => d.stage !== 'closed-won' && d.stage !== 'closed-lost').length > 0) {
      actions.push({
        id: 'schedule-meeting',
        label: 'Schedule Meeting',
        icon: 'Calendar',
        description: 'Book a meeting with prospects',
        action: () => {
          console.log('Schedule meeting action');
        }
      });
    }

    // Follow up leads if there are uncontacted ones
    const uncontactedLeads = leads.leads.filter(l => l.status === 'new').length;
    if (uncontactedLeads > 0) {
      actions.push({
        id: 'follow-leads',
        label: `Follow ${uncontactedLeads} Leads`,
        icon: 'Phone',
        description: 'Contact new leads',
        action: () => {
          console.log('Follow leads action');
        }
      });
    }

    // Generate report if it's end of week/month
    const nowAction = new Date();
    const isEndOfMonth = nowAction.getDate() > 25;
    if (isEndOfMonth) {
      actions.push({
        id: 'generate-report',
        label: 'Generate Report',
        icon: 'FileText',
        description: 'Monthly performance report',
        action: () => {
          console.log('Generate report action');
        }
      });
    }

    return actions.slice(0, 4); // Limit to 4 actions
  }, [leads.leads, deals.deals]);

  // Update state when dependencies change
  useEffect(() => {
    // Add timeout to prevent infinite loading
    const loadingTimeout = setTimeout(() => {
      console.warn('Dashboard loading timeout - forcing completion with available data');
      setState(prev => ({
        ...prev,
        stats: dashboardStats,
        todayPerformance,
        revenueData,
        activityFeed,
        upcomingTasks,
        quickActions,
        loading: false,
        error: 'Some data may be incomplete due to loading timeout',
      }));
    }, 10000); // 10 second timeout

    // Check if all modules are loaded
    const allLoaded = !clients.loading && !leads.loading && !deals.loading && 
                     !appointments.loading && !finance.loading && !messages.loading && !team.loading && !properties.loading;

    // Check for any errors in the hooks
    const hasErrors = clients.error || leads.error || deals.error || 
                     appointments.error || finance.error || messages.error || team.error || properties.error;

    if (allLoaded || hasErrors) {
      clearTimeout(loadingTimeout);
      setState(prev => ({
        ...prev,
        stats: dashboardStats,
        todayPerformance,
        revenueData,
        activityFeed,
        upcomingTasks,
        quickActions,
        loading: false,
        error: hasErrors ? 'Some data sources encountered errors' : null,
      }));
    } else {
      setState(prev => ({
        ...prev,
        loading: true,
      }));
    }

    return () => clearTimeout(loadingTimeout);
  }, [
    clients.loading,
    clients.error,
    leads.loading,
    leads.error,
    deals.loading,
    deals.error,
    appointments.loading,
    appointments.error,
    finance.loading,
    finance.error,
    messages.loading,
    messages.error,
    team.loading,
    team.error,
    dashboardStats,
    todayPerformance,
    revenueData,
    activityFeed,
    upcomingTasks,
    quickActions,
  ]);

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'client': return 'Users';
      case 'lead': return 'UserPlus';
      case 'deal': return 'Handshake';
      case 'appointment': return 'Calendar';
      case 'message': return 'MessageCircle';
      case 'task': return 'CheckSquare';
      case 'commission': return 'DollarSign';
      case 'invoice': return 'FileText';
      default: return 'Activity';
    }
  };

  const getActivityColor = (type: ActivityItem['type']) => {
    switch (type) {
      case 'client': return 'blue';
      case 'lead': return 'green';
      case 'deal': return 'purple';
      case 'appointment': return 'orange';
      case 'message': return 'cyan';
      case 'task': return 'yellow';
      case 'commission': return 'emerald';
      case 'invoice': return 'red';
      default: return 'gray';
    }
  };

  const filterActivities = (filter: string) => {
    if (filter === 'all') return activityFeed;
    return activityFeed.filter(activity => activity.type === filter);
  };

  const searchActivities = (query: string) => {
    if (!query.trim()) return activityFeed;
    
    const searchLower = query.toLowerCase();
    return activityFeed.filter(activity =>
      activity.title.toLowerCase().includes(searchLower) ||
      activity.description.toLowerCase().includes(searchLower) ||
      activity.user.toLowerCase().includes(searchLower)
    );
  };

  return {
    ...state,
    getActivityIcon,
    getActivityColor,
    filterActivities,
    searchActivities,
    clients,
    leads,
    deals,
    appointments,
    finance,
    messages,
    team,
    properties,
  };
}
