import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { useClients } from "./useClients";
import { useDeals } from "./useDeals";
import { useAppointments } from "./useAppointments";
import { useMessages } from "./useMessages";
import { useTeam } from "./useTeam";

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  category: "deal_updates" | "client_activity" | "task_reminders" | "system_alerts" | "property_updates" | "messages" | "appointments";
  channel: "in_app" | "email" | "push" | "sms";
  status: "sent" | "delivered" | "read" | "failed";
  priority: "low" | "medium" | "high" | "urgent";
  read: boolean;
  archived: boolean;
  related_module?: "deals" | "clients" | "appointments" | "messages" | "team" | "properties";
  related_id?: string;
  sender_name?: string;
  sender_avatar?: string;
  action_url?: string;
  metadata?: Record<string, any>;
  created_at: string;
  read_at?: string;
  delivered_at?: string;
}

export interface NotificationRule {
  id: string;
  name: string;
  description: string;
  trigger: "deal_status_change" | "new_client" | "appointment_reminder" | "message_received" | "task_due" | "system_event";
  conditions: Record<string, any>;
  channels: ("in_app" | "email" | "push" | "sms")[];
  template_id?: string;
  is_active: boolean;
  priority: "low" | "medium" | "high" | "urgent";
  delay_minutes?: number;
  business_hours_only: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  description: string;
  category: "deal_updates" | "client_activity" | "task_reminders" | "system_alerts" | "property_updates" | "messages" | "appointments";
  channels: ("in_app" | "email" | "push" | "sms")[];
  subject: string;
  body: string;
  variables: string[];
  is_active: boolean;
  usage_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  global_settings: {
    do_not_disturb: boolean;
    vacation_mode: boolean;
    max_notifications_per_hour: number;
    quiet_hours_start?: string;
    quiet_hours_end?: string;
  };
  channels: {
    in_app: boolean;
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  categories: {
    deal_updates: boolean;
    client_activity: boolean;
    task_reminders: boolean;
    system_alerts: boolean;
    property_updates: boolean;
    messages: boolean;
    appointments: boolean;
  };
  updated_at: string;
}

export interface NotificationStats {
  total_sent: number;
  total_delivered: number;
  total_read: number;
  unread_count: number;
  delivery_rate: number;
  read_rate: number;
  active_rules_count: number;
  total_sent_change: number;
  delivery_rate_change: number;
  read_rate_change: number;
  by_channel: {
    in_app: { sent: number; delivered: number; read: number; failed: number };
    email: { sent: number; delivered: number; read: number; failed: number };
    push: { sent: number; delivered: number; read: number; failed: number };
    sms: { sent: number; delivered: number; read: number; failed: number };
  };
  by_category: {
    deal_updates: { sent: number; delivered: number; read: number };
    client_activity: { sent: number; delivered: number; read: number };
    task_reminders: { sent: number; delivered: number; read: number };
    system_alerts: { sent: number; delivered: number; read: number };
    property_updates: { sent: number; delivered: number; read: number };
    messages: { sent: number; delivered: number; read: number };
    appointments: { sent: number; delivered: number; read: number };
  };
  recent_activity: NotificationActivity[];
}

export interface NotificationActivity {
  id: string;
  type: "sent" | "delivered" | "read" | "failed" | "rule_created" | "template_used";
  notification_id?: string;
  notification_title?: string;
  user_name: string;
  user_id: string;
  channel?: "in_app" | "email" | "push" | "sms";
  category?: string;
  details?: string;
  timestamp: string;
}

export interface NotificationsState {
  notifications: NotificationData[];
  rules: NotificationRule[];
  templates: NotificationTemplate[];
  preferences: NotificationPreferences | null;
  stats: NotificationStats;
  activities: NotificationActivity[];
  loading: boolean;
  error: string | null;
  filters: {
    search: string;
    status: "all" | "unread" | "read" | "archived";
    category: string;
    channel: string;
    priority: string;
  };
}

export function useNotificationsEnhanced() {
  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    rules: [],
    templates: [],
    preferences: null,
    stats: {
      total_sent: 0,
      total_delivered: 0,
      total_read: 0,
      unread_count: 0,
      delivery_rate: 0,
      read_rate: 0,
      active_rules_count: 0,
      total_sent_change: 0,
      delivery_rate_change: 0,
      read_rate_change: 0,
      by_channel: {
        in_app: { sent: 0, delivered: 0, read: 0, failed: 0 },
        email: { sent: 0, delivered: 0, read: 0, failed: 0 },
        push: { sent: 0, delivered: 0, read: 0, failed: 0 },
        sms: { sent: 0, delivered: 0, read: 0, failed: 0 },
      },
      by_category: {
        deal_updates: { sent: 0, delivered: 0, read: 0 },
        client_activity: { sent: 0, delivered: 0, read: 0 },
        task_reminders: { sent: 0, delivered: 0, read: 0 },
        system_alerts: { sent: 0, delivered: 0, read: 0 },
        property_updates: { sent: 0, delivered: 0, read: 0 },
        messages: { sent: 0, delivered: 0, read: 0 },
        appointments: { sent: 0, delivered: 0, read: 0 },
      },
      recent_activity: [],
    },
    activities: [],
    loading: true,
    error: null,
    filters: {
      search: "",
      status: "all",
      category: "all",
      channel: "all",
      priority: "all",
    },
  });

  const { user } = useAuth();
  const clients = useClients();
  const deals = useDeals();
  const appointments = useAppointments();
  const messages = useMessages();
  const team = useTeam();

  useEffect(() => {
    const loadNotificationsData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const now = new Date();

        // Mock notification templates
        const mockTemplates: NotificationTemplate[] = [
          {
            id: "template-1",
            name: "Deal Status Update",
            description: "Notify when deal status changes",
            category: "deal_updates",
            channels: ["in_app", "email"],
            subject: "Deal Update: {{deal_name}}",
            body: "The status of deal {{deal_name}} has been updated to {{new_status}}. {{additional_details}}",
            variables: ["deal_name", "new_status", "additional_details", "agent_name"],
            is_active: true,
            usage_count: 45,
            created_by: "System",
            created_at: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "template-2",
            name: "Appointment Reminder",
            description: "Remind about upcoming appointments",
            category: "appointments",
            channels: ["in_app", "email", "push"],
            subject: "Appointment Reminder: {{appointment_title}}",
            body: "You have an appointment scheduled for {{appointment_date}} at {{appointment_time}} with {{client_name}}. Location: {{location}}",
            variables: ["appointment_title", "appointment_date", "appointment_time", "client_name", "location"],
            is_active: true,
            usage_count: 32,
            created_by: "System",
            created_at: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "template-3",
            name: "New Client Welcome",
            description: "Welcome message for new clients",
            category: "client_activity",
            channels: ["email", "in_app"],
            subject: "Welcome to DealHaven CRM, {{client_name}}!",
            body: "Welcome {{client_name}}! We're excited to work with you. Your agent {{agent_name}} will be in touch soon to discuss your real estate needs.",
            variables: ["client_name", "agent_name", "company_name"],
            is_active: true,
            usage_count: 28,
            created_by: "System",
            created_at: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock notification rules
        const mockRules: NotificationRule[] = [
          {
            id: "rule-1",
            name: "Deal Status Changes",
            description: "Notify when any deal status is updated",
            trigger: "deal_status_change",
            conditions: { status_changes: ["qualified", "proposal", "negotiation", "closed_won", "closed_lost"] },
            channels: ["in_app", "email"],
            template_id: "template-1",
            is_active: true,
            priority: "medium",
            delay_minutes: 0,
            business_hours_only: false,
            created_by: user?.name || "System",
            created_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "rule-2",
            name: "Appointment Reminders",
            description: "Send reminders 24 hours before appointments",
            trigger: "appointment_reminder",
            conditions: { hours_before: 24 },
            channels: ["in_app", "email", "push"],
            template_id: "template-2",
            is_active: true,
            priority: "high",
            delay_minutes: 0,
            business_hours_only: true,
            created_by: user?.name || "System",
            created_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "rule-3",
            name: "New Messages",
            description: "Notify when new messages are received",
            trigger: "message_received",
            conditions: { urgent_only: false },
            channels: ["in_app", "push"],
            is_active: true,
            priority: "medium",
            delay_minutes: 0,
            business_hours_only: false,
            created_by: user?.name || "System",
            created_at: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock notifications
        const mockNotifications: NotificationData[] = [
          {
            id: "notif-1",
            title: "Deal Status Update",
            message: "Deal 'Luxury Condo Downtown' has been moved to Negotiation stage",
            category: "deal_updates",
            channel: "in_app",
            status: "delivered",
            priority: "medium",
            read: false,
            archived: false,
            related_module: "deals",
            related_id: "deal-1",
            sender_name: "Sarah Johnson",
            sender_avatar: undefined,
            action_url: "/app/deals/deal-1",
            metadata: { deal_name: "Luxury Condo Downtown", old_status: "qualified", new_status: "negotiation" },
            created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
            delivered_at: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "notif-2",
            title: "Appointment Reminder",
            message: "Showing at 456 Oak Street tomorrow at 2:00 PM with John Smith",
            category: "appointments",
            channel: "email",
            status: "delivered",
            priority: "high",
            read: true,
            archived: false,
            related_module: "appointments",
            related_id: "appointment-1",
            sender_name: "System",
            action_url: "/app/calendar",
            metadata: { appointment_title: "Property Showing", client_name: "John Smith", location: "456 Oak Street" },
            created_at: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(),
            delivered_at: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(),
            read_at: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "notif-3",
            title: "New Message",
            message: "Mike Rodriguez sent you a message about the Pine Avenue listing",
            category: "messages",
            channel: "push",
            status: "delivered",
            priority: "medium",
            read: false,
            archived: false,
            related_module: "messages",
            related_id: "message-1",
            sender_name: "Mike Rodriguez",
            action_url: "/app/messages",
            created_at: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
            delivered_at: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
          },
          {
            id: "notif-4",
            title: "Client Activity",
            message: "Lisa Wang viewed the property details for 789 Elm Street",
            category: "client_activity",
            channel: "in_app",
            status: "delivered",
            priority: "low",
            read: true,
            archived: false,
            related_module: "clients",
            related_id: "client-1",
            sender_name: "System",
            action_url: "/app/clients/client-1",
            created_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            delivered_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            read_at: new Date(now.getTime() - 23 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "notif-5",
            title: "System Alert",
            message: "Monthly backup completed successfully",
            category: "system_alerts",
            channel: "email",
            status: "delivered",
            priority: "low",
            read: true,
            archived: true,
            sender_name: "System",
            created_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            delivered_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            read_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock user preferences
        const mockPreferences: NotificationPreferences = {
          id: "pref-1",
          user_id: user?.id || "user-1",
          global_settings: {
            do_not_disturb: false,
            vacation_mode: false,
            max_notifications_per_hour: 10,
            quiet_hours_start: "22:00",
            quiet_hours_end: "08:00",
          },
          channels: {
            in_app: true,
            email: true,
            push: true,
            sms: false,
          },
          categories: {
            deal_updates: true,
            client_activity: true,
            task_reminders: true,
            system_alerts: true,
            property_updates: true,
            messages: true,
            appointments: true,
          },
          updated_at: new Date().toISOString(),
        };

        // Calculate statistics
        const total_sent = 147;
        const total_delivered = 142;
        const total_read = 89;
        const unread_count = mockNotifications.filter(n => !n.read && !n.archived).length;
        const delivery_rate = (total_delivered / total_sent) * 100;
        const read_rate = (total_read / total_delivered) * 100;

        const stats: NotificationStats = {
          total_sent,
          total_delivered,
          total_read,
          unread_count,
          delivery_rate,
          read_rate,
          active_rules_count: mockRules.filter(r => r.is_active).length,
          total_sent_change: 12.5,
          delivery_rate_change: 2.1,
          read_rate_change: -1.8,
          by_channel: {
            in_app: { sent: 45, delivered: 45, read: 32, failed: 0 },
            email: { sent: 52, delivered: 50, read: 28, failed: 2 },
            push: { sent: 38, delivered: 36, read: 22, failed: 2 },
            sms: { sent: 12, delivered: 11, read: 7, failed: 1 },
          },
          by_category: {
            deal_updates: { sent: 32, delivered: 31, read: 24 },
            client_activity: { sent: 28, delivered: 27, read: 18 },
            task_reminders: { sent: 22, delivered: 22, read: 16 },
            system_alerts: { sent: 18, delivered: 18, read: 12 },
            property_updates: { sent: 25, delivered: 24, read: 11 },
            messages: { sent: 15, delivered: 14, read: 6 },
            appointments: { sent: 7, delivered: 6, read: 2 },
          },
          recent_activity: [
            {
              id: "activity-1",
              type: "delivered",
              notification_id: "notif-1",
              notification_title: "Deal Status Update",
              user_name: "Sarah Johnson",
              user_id: "user-1",
              channel: "in_app",
              category: "deal_updates",
              details: "Notification delivered successfully",
              timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: "activity-2",
              type: "read",
              notification_id: "notif-2",
              notification_title: "Appointment Reminder",
              user_name: "Current User",
              user_id: user?.id || "user-1",
              channel: "email",
              category: "appointments",
              details: "Notification read by user",
              timestamp: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
            },
          ],
        };

        setState({
          notifications: mockNotifications,
          rules: mockRules,
          templates: mockTemplates,
          preferences: mockPreferences,
          stats,
          activities: stats.recent_activity,
          loading: false,
          error: null,
          filters: {
            search: "",
            status: "all",
            category: "all",
            channel: "all",
            priority: "all",
          },
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load notifications data'
        }));
      }
    };

    loadNotificationsData();
  }, [user]);

  // Filtered notifications based on current filters
  const filteredNotifications = useMemo(() => {
    return state.notifications.filter(notification => {
      // Search filter
      if (state.filters.search) {
        const searchLower = state.filters.search.toLowerCase();
        if (!notification.title.toLowerCase().includes(searchLower) &&
            !notification.message.toLowerCase().includes(searchLower) &&
            !notification.sender_name?.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      // Status filter
      if (state.filters.status !== "all") {
        if (state.filters.status === "unread" && notification.read) return false;
        if (state.filters.status === "read" && !notification.read) return false;
        if (state.filters.status === "archived" && !notification.archived) return false;
      }

      // Category filter
      if (state.filters.category !== "all" && notification.category !== state.filters.category) {
        return false;
      }

      // Channel filter
      if (state.filters.channel !== "all" && notification.channel !== state.filters.channel) {
        return false;
      }

      // Priority filter
      if (state.filters.priority !== "all" && notification.priority !== state.filters.priority) {
        return false;
      }

      return true;
    });
  }, [state.notifications, state.filters]);

  // Actions
  const markAsRead = (notificationIds: string[]) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(notification =>
        notificationIds.includes(notification.id)
          ? { ...notification, read: true, read_at: new Date().toISOString() }
          : notification
      ),
      stats: {
        ...prev.stats,
        unread_count: Math.max(0, prev.stats.unread_count - notificationIds.length),
        total_read: prev.stats.total_read + notificationIds.length,
      }
    }));
  };

  const markAllAsRead = () => {
    const unreadIds = state.notifications.filter(n => !n.read && !n.archived).map(n => n.id);
    markAsRead(unreadIds);
  };

  const archiveNotification = (notificationId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(notification =>
        notification.id === notificationId
          ? { ...notification, archived: true }
          : notification
      ),
    }));
  };

  const deleteNotification = (notificationId: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.filter(n => n.id !== notificationId),
    }));
  };

  const updateFilters = (newFilters: Partial<typeof state.filters>) => {
    setState(prev => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters },
    }));
  };

  const addRule = (rule: Omit<NotificationRule, 'id' | 'created_at' | 'updated_at'>) => {
    const newRule: NotificationRule = {
      ...rule,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      rules: [newRule, ...prev.rules],
      stats: {
        ...prev.stats,
        active_rules_count: prev.stats.active_rules_count + (newRule.is_active ? 1 : 0),
      },
    }));

    return newRule;
  };

  const updateRule = (id: string, updates: Partial<NotificationRule>) => {
    setState(prev => ({
      ...prev,
      rules: prev.rules.map(rule =>
        rule.id === id
          ? { ...rule, ...updates, updated_at: new Date().toISOString() }
          : rule
      ),
    }));
  };

  const deleteRule = (id: string) => {
    setState(prev => ({
      ...prev,
      rules: prev.rules.filter(rule => rule.id !== id),
    }));
  };

  const addTemplate = (template: Omit<NotificationTemplate, 'id' | 'created_at' | 'updated_at'>) => {
    const newTemplate: NotificationTemplate = {
      ...template,
      id: Date.now().toString(),
      usage_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      templates: [newTemplate, ...prev.templates],
    }));

    return newTemplate;
  };

  const updateTemplate = (id: string, updates: Partial<NotificationTemplate>) => {
    setState(prev => ({
      ...prev,
      templates: prev.templates.map(template =>
        template.id === id
          ? { ...template, ...updates, updated_at: new Date().toISOString() }
          : template
      ),
    }));
  };

  const deleteTemplate = (id: string) => {
    setState(prev => ({
      ...prev,
      templates: prev.templates.filter(template => template.id !== id),
    }));
  };

  const updatePreferences = (updates: Partial<NotificationPreferences>) => {
    setState(prev => ({
      ...prev,
      preferences: prev.preferences
        ? { ...prev.preferences, ...updates, updated_at: new Date().toISOString() }
        : null,
    }));
  };

  const createNotification = (notification: Omit<NotificationData, 'id' | 'created_at' | 'delivered_at'>) => {
    const newNotification: NotificationData = {
      ...notification,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      delivered_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      notifications: [newNotification, ...prev.notifications],
      stats: {
        ...prev.stats,
        total_sent: prev.stats.total_sent + 1,
        total_delivered: prev.stats.total_delivered + 1,
        unread_count: prev.stats.unread_count + 1,
      },
    }));

    return newNotification;
  };

  return {
    ...state,
    filteredNotifications,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    deleteNotification,
    updateFilters,
    addRule,
    updateRule,
    deleteRule,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    updatePreferences,
    createNotification,
    clients,
    deals,
    appointments,
    messages,
    team,
  };
}
