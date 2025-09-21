// Comprehensive notification management system

import { supabase } from '@/integrations/supabase/client';

// Notification types and channels
export type NotificationChannel = 'in_app' | 'email' | 'push' | 'sms';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';
export type DeliveryMode = 'real_time' | 'digest' | 'scheduled';
export type NotificationCategory = 'deal_update' | 'client_activity' | 'task_reminder' | 'system_alert' | 'property_update' | 'message' | 'appointment';

export interface NotificationRule {
  id: string;
  name: string;
  description: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  channels: NotificationChannel[];
  conditions: NotificationCondition[];
  delivery_mode: DeliveryMode;
  schedule?: NotificationSchedule;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationCondition {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  value: any;
  logical_operator?: 'and' | 'or';
}

export interface NotificationSchedule {
  type: 'immediate' | 'delayed' | 'recurring' | 'digest';
  delay_minutes?: number;
  digest_frequency?: 'hourly' | 'daily' | 'weekly';
  digest_time?: string; // HH:MM format
  recurring_pattern?: 'daily' | 'weekly' | 'monthly';
  days_of_week?: number[]; // 0-6, Sunday = 0
}

export interface NotificationTemplate {
  id: string;
  name: string;
  description: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  subject?: string; // For email/SMS
  title: string; // For in-app/push
  content: string;
  variables: string[]; // Available template variables
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface UserNotificationPreferences {
  user_id: string;
  channel_preferences: Record<NotificationChannel, {
    enabled: boolean;
    categories: Record<NotificationCategory, boolean>;
    priority_filter: NotificationPriority;
    delivery_mode: DeliveryMode;
    digest_frequency?: 'hourly' | 'daily' | 'weekly';
    quiet_hours?: {
      enabled: boolean;
      start_time: string;
      end_time: string;
      timezone: string;
    };
  }>;
  global_settings: {
    do_not_disturb: boolean;
    vacation_mode: boolean;
    max_notifications_per_hour: number;
  };
  updated_at: string;
}

export interface NotificationInstance {
  id: string;
  user_id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  channel: NotificationChannel;
  title: string;
  content: string;
  data?: Record<string, any>;
  read: boolean;
  delivered: boolean;
  delivery_attempted_at?: string;
  delivery_failed_reason?: string;
  clicked: boolean;
  clicked_at?: string;
  grouped_with?: string; // ID of parent notification for grouping
  scheduled_for?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationStats {
  total_sent: number;
  total_delivered: number;
  total_read: number;
  total_clicked: number;
  delivery_rate: number;
  read_rate: number;
  click_rate: number;
  by_channel: Record<NotificationChannel, {
    sent: number;
    delivered: number;
    read: number;
    clicked: number;
  }>;
  by_category: Record<NotificationCategory, {
    sent: number;
    delivered: number;
    read: number;
    clicked: number;
  }>;
}

// Notification system manager class
export class NotificationManager {
  // Send notification through appropriate channels
  async sendNotification(
    userId: string,
    category: NotificationCategory,
    title: string,
    content: string,
    data?: Record<string, any>,
    priority: NotificationPriority = 'normal'
  ): Promise<{ success: boolean; notification_ids: string[]; errors: string[] }> {
    try {
      // Get user preferences
      const preferences = await this.getUserPreferences(userId);
      
      // Get applicable rules
      const rules = await this.getApplicableRules(category, data);
      
      // Determine channels to use
      const channels = this.determineChannels(preferences, rules, priority, category);
      
      const notificationIds: string[] = [];
      const errors: string[] = [];

      // Send through each channel
      for (const channel of channels) {
        try {
          const template = await this.getTemplate(channel, category);
          const processedContent = this.processTemplate(template, { title, content, ...data });
          
          const notificationId = await this.createNotificationInstance({
            user_id: userId,
            category,
            priority,
            channel,
            title: processedContent.title,
            content: processedContent.content,
            data,
            scheduled_for: this.calculateDeliveryTime(preferences, channel, priority),
          });

          notificationIds.push(notificationId);

          // Deliver immediately or schedule
          const deliveryMode = preferences.channel_preferences[channel]?.delivery_mode || 'real_time';
          if (deliveryMode === 'real_time' && priority !== 'low') {
            await this.deliverNotification(notificationId, channel);
          }
        } catch (error) {
          errors.push(`Failed to send via ${channel}: ${error.message}`);
        }
      }

      return {
        success: notificationIds.length > 0,
        notification_ids: notificationIds,
        errors,
      };
    } catch (error) {
      return {
        success: false,
        notification_ids: [],
        errors: [error.message],
      };
    }
  }

  // Get user notification preferences
  async getUserPreferences(userId: string): Promise<UserNotificationPreferences> {
    try {
      const { data, error } = await supabase
        .from('user_notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') { // Not found is ok
        throw error;
      }

      if (!data) {
        // Return default preferences
        return this.getDefaultPreferences(userId);
      }

      return data as UserNotificationPreferences;
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      return this.getDefaultPreferences(userId);
    }
  }

  // Update user notification preferences
  async updateUserPreferences(
    userId: string,
    preferences: Partial<UserNotificationPreferences>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_notification_preferences')
        .upsert([{
          user_id: userId,
          ...preferences,
          updated_at: new Date().toISOString(),
        }]);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Get notification rules
  async getNotificationRules(): Promise<NotificationRule[]> {
    try {
      const { data, error } = await supabase
        .from('notification_rules')
        .select('*')
        .eq('is_active', true)
        .order('priority', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching notification rules:', error);
      return [];
    }
  }

  // Create or update notification rule
  async saveNotificationRule(rule: Partial<NotificationRule>): Promise<{ success: boolean; rule_id?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('notification_rules')
        .upsert([{
          ...rule,
          updated_at: new Date().toISOString(),
        }])
        .select('id')
        .single();

      if (error) throw error;

      return {
        success: true,
        rule_id: data.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Get notification templates
  async getNotificationTemplates(
    channel?: NotificationChannel,
    category?: NotificationCategory
  ): Promise<NotificationTemplate[]> {
    try {
      let query = supabase
        .from('notification_templates')
        .select('*')
        .eq('is_active', true);

      if (channel) query = query.eq('channel', channel);
      if (category) query = query.eq('category', category);

      const { data, error } = await query.order('name');

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching notification templates:', error);
      return [];
    }
  }

  // Save notification template
  async saveNotificationTemplate(template: Partial<NotificationTemplate>): Promise<{ success: boolean; template_id?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('notification_templates')
        .upsert([{
          ...template,
          updated_at: new Date().toISOString(),
        }])
        .select('id')
        .single();

      if (error) throw error;

      return {
        success: true,
        template_id: data.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Get user notifications
  async getUserNotifications(
    userId: string,
    options: {
      channel?: NotificationChannel;
      unread_only?: boolean;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ notifications: NotificationInstance[]; total: number }> {
    try {
      let query = supabase
        .from('notification_instances')
        .select('*', { count: 'exact' })
        .eq('user_id', userId);

      if (options.channel) query = query.eq('channel', options.channel);
      if (options.unread_only) query = query.eq('read', false);

      query = query
        .order('created_at', { ascending: false })
        .range(options.offset || 0, (options.offset || 0) + (options.limit || 50) - 1);

      const { data, error, count } = await query;

      if (error) throw error;

      return {
        notifications: data || [],
        total: count || 0,
      };
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      return {
        notifications: [],
        total: 0,
      };
    }
  }

  // Mark notifications as read
  async markNotificationsAsRead(notificationIds: string[]): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('notification_instances')
        .update({
          read: true,
          updated_at: new Date().toISOString(),
        })
        .in('id', notificationIds);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Get notification statistics
  async getNotificationStats(
    userId?: string,
    dateFrom?: string,
    dateTo?: string
  ): Promise<NotificationStats> {
    try {
      let query = supabase
        .from('notification_instances')
        .select('channel, category, delivered, read, clicked');

      if (userId) query = query.eq('user_id', userId);
      if (dateFrom) query = query.gte('created_at', dateFrom);
      if (dateTo) query = query.lte('created_at', dateTo);

      const { data, error } = await query;

      if (error) throw error;

      return this.calculateStats(data || []);
    } catch (error) {
      console.error('Error fetching notification stats:', error);
      return this.getEmptyStats();
    }
  }

  // Test notification delivery
  async testNotification(
    userId: string,
    channel: NotificationChannel,
    templateId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const template = await this.getTemplateById(templateId);
      if (!template) {
        throw new Error('Template not found');
      }

      const testData = {
        user_name: 'Test User',
        deal_title: 'Sample Deal',
        property_address: '123 Main St',
        amount: '$500,000',
      };

      const processedContent = this.processTemplate(template, testData);

      await this.sendNotification(
        userId,
        template.category,
        `[TEST] ${processedContent.title}`,
        processedContent.content,
        { ...testData, is_test: true },
        'normal'
      );

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Private helper methods
  private getDefaultPreferences(userId: string): UserNotificationPreferences {
    return {
      user_id: userId,
      channel_preferences: {
        in_app: {
          enabled: true,
          categories: {
            deal_update: true,
            client_activity: true,
            task_reminder: true,
            system_alert: true,
            property_update: true,
            message: true,
            appointment: true,
          },
          priority_filter: 'low',
          delivery_mode: 'real_time',
        },
        email: {
          enabled: true,
          categories: {
            deal_update: true,
            client_activity: false,
            task_reminder: true,
            system_alert: true,
            property_update: false,
            message: true,
            appointment: true,
          },
          priority_filter: 'normal',
          delivery_mode: 'digest',
          digest_frequency: 'daily',
        },
        push: {
          enabled: true,
          categories: {
            deal_update: true,
            client_activity: false,
            task_reminder: true,
            system_alert: true,
            property_update: false,
            message: true,
            appointment: true,
          },
          priority_filter: 'normal',
          delivery_mode: 'real_time',
        },
        sms: {
          enabled: false,
          categories: {
            deal_update: false,
            client_activity: false,
            task_reminder: false,
            system_alert: true,
            property_update: false,
            message: false,
            appointment: true,
          },
          priority_filter: 'high',
          delivery_mode: 'real_time',
        },
      },
      global_settings: {
        do_not_disturb: false,
        vacation_mode: false,
        max_notifications_per_hour: 10,
      },
      updated_at: new Date().toISOString(),
    };
  }

  private async getApplicableRules(category: NotificationCategory, data?: Record<string, any>): Promise<NotificationRule[]> {
    const allRules = await this.getNotificationRules();
    return allRules.filter(rule => 
      rule.category === category && 
      this.evaluateConditions(rule.conditions, data)
    );
  }

  private evaluateConditions(conditions: NotificationCondition[], data?: Record<string, any>): boolean {
    if (!conditions.length) return true;
    if (!data) return false;

    // Simple condition evaluation - can be made more sophisticated
    return conditions.every(condition => {
      const value = data[condition.field];
      switch (condition.operator) {
        case 'equals':
          return value === condition.value;
        case 'contains':
          return String(value).includes(String(condition.value));
        case 'greater_than':
          return Number(value) > Number(condition.value);
        case 'less_than':
          return Number(value) < Number(condition.value);
        case 'in':
          return Array.isArray(condition.value) && condition.value.includes(value);
        case 'not_in':
          return Array.isArray(condition.value) && !condition.value.includes(value);
        default:
          return true;
      }
    });
  }

  private determineChannels(
    preferences: UserNotificationPreferences,
    rules: NotificationRule[],
    priority: NotificationPriority,
    category: NotificationCategory
  ): NotificationChannel[] {
    const channels: NotificationChannel[] = [];

    // Check each channel based on preferences and rules
    (['in_app', 'email', 'push', 'sms'] as NotificationChannel[]).forEach(channel => {
      const channelPref = preferences.channel_preferences[channel];
      
      if (!channelPref?.enabled) return;
      if (!channelPref.categories[category]) return;
      
      // Check priority filter
      const priorityOrder = { low: 0, normal: 1, high: 2, urgent: 3 };
      if (priorityOrder[priority] < priorityOrder[channelPref.priority_filter]) return;
      
      // Check if any rules override
      const ruleOverride = rules.find(rule => rule.channels.includes(channel));
      if (ruleOverride) {
        channels.push(channel);
      } else if (channelPref.enabled) {
        channels.push(channel);
      }
    });

    return [...new Set(channels)]; // Remove duplicates
  }

  private async createNotificationInstance(notification: Partial<NotificationInstance>): Promise<string> {
    const { data, error } = await supabase
      .from('notification_instances')
      .insert([{
        ...notification,
        read: false,
        delivered: false,
        clicked: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }])
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  }

  private async deliverNotification(notificationId: string, channel: NotificationChannel): Promise<void> {
    // This would integrate with actual delivery services
    // For now, just mark as delivered
    await supabase
      .from('notification_instances')
      .update({
        delivered: true,
        delivery_attempted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', notificationId);
  }

  private calculateDeliveryTime(
    preferences: UserNotificationPreferences,
    channel: NotificationChannel,
    priority: NotificationPriority
  ): string | undefined {
    const channelPref = preferences.channel_preferences[channel];
    
    if (channelPref?.delivery_mode === 'real_time' || priority === 'urgent') {
      return undefined; // Immediate delivery
    }
    
    if (channelPref?.delivery_mode === 'digest') {
      // Calculate next digest time based on frequency
      const now = new Date();
      switch (channelPref.digest_frequency) {
        case 'hourly':
          return new Date(now.getTime() + 60 * 60 * 1000).toISOString();
        case 'daily':
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(9, 0, 0, 0); // 9 AM next day
          return tomorrow.toISOString();
        case 'weekly':
          const nextWeek = new Date(now);
          nextWeek.setDate(nextWeek.getDate() + 7);
          nextWeek.setHours(9, 0, 0, 0);
          return nextWeek.toISOString();
        default:
          return undefined;
      }
    }
    
    return undefined;
  }

  private async getTemplate(channel: NotificationChannel, category: NotificationCategory): Promise<NotificationTemplate> {
    const templates = await this.getNotificationTemplates(channel, category);
    if (templates.length === 0) {
      // Return default template
      return this.getDefaultTemplate(channel, category);
    }
    return templates[0]; // Use first matching template
  }

  private async getTemplateById(templateId: string): Promise<NotificationTemplate | null> {
    try {
      const { data, error } = await supabase
        .from('notification_templates')
        .select('*')
        .eq('id', templateId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching template:', error);
      return null;
    }
  }

  private processTemplate(template: NotificationTemplate, data: Record<string, any>): { title: string; content: string } {
    let title = template.title;
    let content = template.content;

    // Simple template variable replacement
    Object.entries(data).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      title = title.replace(new RegExp(placeholder, 'g'), String(value));
      content = content.replace(new RegExp(placeholder, 'g'), String(value));
    });

    return { title, content };
  }

  private getDefaultTemplate(channel: NotificationChannel, category: NotificationCategory): NotificationTemplate {
    return {
      id: 'default',
      name: `Default ${channel} ${category} template`,
      description: 'Default template',
      channel,
      category,
      title: 'DealHaven Notification',
      content: 'You have a new notification from DealHaven.',
      variables: [],
      is_active: true,
      version: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  private calculateStats(notifications: any[]): NotificationStats {
    const total_sent = notifications.length;
    const total_delivered = notifications.filter(n => n.delivered).length;
    const total_read = notifications.filter(n => n.read).length;
    const total_clicked = notifications.filter(n => n.clicked).length;

    const by_channel: Record<NotificationChannel, any> = {
      in_app: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      email: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      push: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      sms: { sent: 0, delivered: 0, read: 0, clicked: 0 },
    };

    const by_category: Record<NotificationCategory, any> = {
      deal_update: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      client_activity: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      task_reminder: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      system_alert: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      property_update: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      message: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      appointment: { sent: 0, delivered: 0, read: 0, clicked: 0 },
    };

    notifications.forEach(n => {
      by_channel[n.channel as NotificationChannel].sent++;
      by_category[n.category as NotificationCategory].sent++;
      
      if (n.delivered) {
        by_channel[n.channel as NotificationChannel].delivered++;
        by_category[n.category as NotificationCategory].delivered++;
      }
      
      if (n.read) {
        by_channel[n.channel as NotificationChannel].read++;
        by_category[n.category as NotificationCategory].read++;
      }
      
      if (n.clicked) {
        by_channel[n.channel as NotificationChannel].clicked++;
        by_category[n.category as NotificationCategory].clicked++;
      }
    });

    return {
      total_sent,
      total_delivered,
      total_read,
      total_clicked,
      delivery_rate: total_sent > 0 ? (total_delivered / total_sent) * 100 : 0,
      read_rate: total_delivered > 0 ? (total_read / total_delivered) * 100 : 0,
      click_rate: total_delivered > 0 ? (total_clicked / total_delivered) * 100 : 0,
      by_channel,
      by_category,
    };
  }

  private getEmptyStats(): NotificationStats {
    return {
      total_sent: 0,
      total_delivered: 0,
      total_read: 0,
      total_clicked: 0,
      delivery_rate: 0,
      read_rate: 0,
      click_rate: 0,
      by_channel: {
        in_app: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        email: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        push: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        sms: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      },
      by_category: {
        deal_update: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        client_activity: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        task_reminder: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        system_alert: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        property_update: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        message: { sent: 0, delivered: 0, read: 0, clicked: 0 },
        appointment: { sent: 0, delivered: 0, read: 0, clicked: 0 },
      },
    };
  }
}

// Export singleton instance
export const notificationManager = new NotificationManager();
