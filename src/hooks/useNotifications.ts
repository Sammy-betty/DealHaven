// React hooks for notification management

import { useState, useEffect, useCallback } from 'react';
import { 
  notificationManager, 
  NotificationInstance, 
  UserNotificationPreferences, 
  NotificationRule, 
  NotificationTemplate, 
  NotificationStats,
  NotificationChannel,
  NotificationCategory,
} from '@/lib/notifications/notification-system';
import { useAuth } from '@/hooks/useAuth';

// Hook for managing user notifications
export function useUserNotifications(channel?: NotificationChannel, unreadOnly?: boolean) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (offset = 0, limit = 50) => {
    if (!user) return;

    try {
      setLoading(true);
      const result = await notificationManager.getUserNotifications(user.id, {
        channel,
        unread_only: unreadOnly,
        limit,
        offset,
      });
      
      if (offset === 0) {
        setNotifications(result.notifications);
      } else {
        setNotifications(prev => [...prev, ...result.notifications]);
      }
      
      setTotal(result.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  }, [user, channel, unreadOnly]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = useCallback(async (notificationIds: string[]) => {
    const result = await notificationManager.markNotificationsAsRead(notificationIds);
    if (result.success) {
      setNotifications(prev => 
        prev.map(notification => 
          notificationIds.includes(notification.id) 
            ? { ...notification, read: true }
            : notification
        )
      );
    }
    return result;
  }, []);

  const markAllAsRead = useCallback(async () => {
    const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
    return markAsRead(unreadIds);
  }, [notifications, markAsRead]);

  const loadMore = useCallback(() => {
    fetchNotifications(notifications.length);
  }, [fetchNotifications, notifications.length]);

  return {
    notifications,
    loading,
    total,
    error,
    markAsRead,
    markAllAsRead,
    loadMore,
    refresh: () => fetchNotifications(),
  };
}

// Hook for notification preferences
export function useNotificationPreferences() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserNotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchPreferences = async () => {
      try {
        setLoading(true);
        const userPrefs = await notificationManager.getUserPreferences(user.id);
        setPreferences(userPrefs);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch preferences');
      } finally {
        setLoading(false);
      }
    };

    fetchPreferences();
  }, [user]);

  const updatePreferences = useCallback(async (updates: Partial<UserNotificationPreferences>) => {
    if (!user || !preferences) return { success: false, error: 'No user or preferences' };

    try {
      setSaving(true);
      const result = await notificationManager.updateUserPreferences(user.id, updates);
      
      if (result.success) {
        setPreferences(prev => prev ? { ...prev, ...updates } : null);
        setError(null);
      } else {
        setError(result.error || 'Failed to update preferences');
      }
      
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to update preferences';
      setError(error);
      return { success: false, error };
    } finally {
      setSaving(false);
    }
  }, [user, preferences]);

  return {
    preferences,
    loading,
    saving,
    error,
    updatePreferences,
  };
}

// Hook for notification rules management
export function useNotificationRules() {
  const [rules, setRules] = useState<NotificationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    try {
      setLoading(true);
      const fetchedRules = await notificationManager.getNotificationRules();
      setRules(fetchedRules);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch rules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const saveRule = useCallback(async (rule: Partial<NotificationRule>) => {
    try {
      setSaving(true);
      const result = await notificationManager.saveNotificationRule(rule);
      
      if (result.success) {
        await fetchRules(); // Refresh the list
        setError(null);
      } else {
        setError(result.error || 'Failed to save rule');
      }
      
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to save rule';
      setError(error);
      return { success: false, error };
    } finally {
      setSaving(false);
    }
  }, [fetchRules]);

  return {
    rules,
    loading,
    saving,
    error,
    saveRule,
    refresh: fetchRules,
  };
}

// Hook for notification templates management
export function useNotificationTemplates(channel?: NotificationChannel, category?: NotificationCategory) {
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const fetchedTemplates = await notificationManager.getNotificationTemplates(channel, category);
      setTemplates(fetchedTemplates);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  }, [channel, category]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const saveTemplate = useCallback(async (template: Partial<NotificationTemplate>) => {
    try {
      setSaving(true);
      const result = await notificationManager.saveNotificationTemplate(template);
      
      if (result.success) {
        await fetchTemplates(); // Refresh the list
        setError(null);
      } else {
        setError(result.error || 'Failed to save template');
      }
      
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to save template';
      setError(error);
      return { success: false, error };
    } finally {
      setSaving(false);
    }
  }, [fetchTemplates]);

  const testTemplate = useCallback(async (templateId: string) => {
    const { user } = useAuth();
    if (!user) return { success: false, error: 'No user authenticated' };

    try {
      const result = await notificationManager.testNotification(user.id, channel || 'in_app', templateId);
      return result;
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to test template',
      };
    }
  }, [channel]);

  return {
    templates,
    loading,
    saving,
    error,
    saveTemplate,
    testTemplate,
    refresh: fetchTemplates,
  };
}

// Hook for notification statistics
export function useNotificationStats(dateFrom?: string, dateTo?: string) {
  const { user } = useAuth();
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const fetchedStats = await notificationManager.getNotificationStats(user.id, dateFrom, dateTo);
      setStats(fetchedStats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch stats');
    } finally {
      setLoading(false);
    }
  }, [user, dateFrom, dateTo]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refresh: fetchStats,
  };
}

// Hook for sending notifications
export function useSendNotification() {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendNotification = useCallback(async (
    userId: string,
    category: NotificationCategory,
    title: string,
    content: string,
    data?: Record<string, any>,
    priority: 'low' | 'normal' | 'high' | 'urgent' = 'normal'
  ) => {
    try {
      setSending(true);
      setError(null);
      
      const result = await notificationManager.sendNotification(
        userId,
        category,
        title,
        content,
        data,
        priority
      );
      
      if (!result.success) {
        setError(result.errors.join(', '));
      }
      
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to send notification';
      setError(error);
      return { success: false, notification_ids: [], errors: [error] };
    } finally {
      setSending(false);
    }
  }, []);

  return {
    sendNotification,
    sending,
    error,
  };
}
