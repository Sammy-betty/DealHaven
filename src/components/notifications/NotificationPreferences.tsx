// User notification preferences management component

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bell, 
  Mail, 
  Smartphone, 
  MessageSquare, 
  Clock, 
  Settings,
  Save,
  TestTube,
  MoonIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { 
  NotificationChannel, 
  NotificationCategory, 
  NotificationPriority,
  UserNotificationPreferences,
} from '@/lib/notifications/notification-system';
import { useNotificationPreferences } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const channelInfo: Record<NotificationChannel, { icon: React.ElementType; label: string; description: string }> = {
  in_app: {
    icon: Bell,
    label: 'In-App',
    description: 'Notifications within the application',
  },
  email: {
    icon: Mail,
    label: 'Email',
    description: 'Email notifications to your registered address',
  },
  push: {
    icon: Smartphone,
    label: 'Push',
    description: 'Browser push notifications',
  },
  sms: {
    icon: MessageSquare,
    label: 'SMS',
    description: 'Text message notifications',
  },
};

const categoryInfo: Record<NotificationCategory, { label: string; description: string }> = {
  deal_update: {
    label: 'Deal Updates',
    description: 'Changes to deal status, value, or important milestones',
  },
  client_activity: {
    label: 'Client Activity',
    description: 'Client interactions, inquiries, and communications',
  },
  task_reminder: {
    label: 'Task Reminders',
    description: 'Upcoming tasks, deadlines, and follow-ups',
  },
  system_alert: {
    label: 'System Alerts',
    description: 'Important system notifications and security alerts',
  },
  property_update: {
    label: 'Property Updates',
    description: 'Changes to property listings and status',
  },
  message: {
    label: 'Messages',
    description: 'Direct messages and team communications',
  },
  appointment: {
    label: 'Appointments',
    description: 'Meeting reminders and calendar events',
  },
};

const priorityOptions: { value: NotificationPriority; label: string }[] = [
  { value: 'low', label: 'Low and above' },
  { value: 'normal', label: 'Normal and above' },
  { value: 'high', label: 'High and above' },
  { value: 'urgent', label: 'Urgent only' },
];

export const NotificationPreferences: React.FC = () => {
  const { preferences, loading, saving, updatePreferences } = useNotificationPreferences();
  const { toast } = useToast();
  const [activeChannel, setActiveChannel] = useState<NotificationChannel>('in_app');

  const handleChannelToggle = async (channel: NotificationChannel, enabled: boolean) => {
    if (!preferences) return;

    await updatePreferences({
      channel_preferences: {
        ...preferences.channel_preferences,
        [channel]: {
          ...preferences.channel_preferences[channel],
          enabled,
        },
      },
    });

    toast({
      title: 'Preferences updated',
      description: `${channelInfo[channel].label} notifications ${enabled ? 'enabled' : 'disabled'}`,
    });
  };

  const handleCategoryToggle = async (channel: NotificationChannel, category: NotificationCategory, enabled: boolean) => {
    if (!preferences) return;

    await updatePreferences({
      channel_preferences: {
        ...preferences.channel_preferences,
        [channel]: {
          ...preferences.channel_preferences[channel],
          categories: {
            ...preferences.channel_preferences[channel].categories,
            [category]: enabled,
          },
        },
      },
    });
  };

  const handlePriorityChange = async (channel: NotificationChannel, priority: NotificationPriority) => {
    if (!preferences) return;

    await updatePreferences({
      channel_preferences: {
        ...preferences.channel_preferences,
        [channel]: {
          ...preferences.channel_preferences[channel],
          priority_filter: priority,
        },
      },
    });
  };

  const handleDeliveryModeChange = async (channel: NotificationChannel, mode: 'real_time' | 'digest' | 'scheduled') => {
    if (!preferences) return;

    await updatePreferences({
      channel_preferences: {
        ...preferences.channel_preferences,
        [channel]: {
          ...preferences.channel_preferences[channel],
          delivery_mode: mode,
        },
      },
    });
  };

  const handleDigestFrequencyChange = async (channel: NotificationChannel, frequency: 'hourly' | 'daily' | 'weekly') => {
    if (!preferences) return;

    await updatePreferences({
      channel_preferences: {
        ...preferences.channel_preferences,
        [channel]: {
          ...preferences.channel_preferences[channel],
          digest_frequency: frequency,
        },
      },
    });
  };

  const handleGlobalSettingToggle = async (setting: keyof UserNotificationPreferences['global_settings'], value: boolean | number) => {
    if (!preferences) return;

    await updatePreferences({
      global_settings: {
        ...preferences.global_settings,
        [setting]: value,
      },
    });

    toast({
      title: 'Global setting updated',
      description: `${setting.replace('_', ' ')} has been ${typeof value === 'boolean' ? (value ? 'enabled' : 'disabled') : 'updated'}`,
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!preferences) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Failed to load preferences</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Global Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Do Not Disturb</Label>
              <p className="text-sm text-muted-foreground">Pause all notifications temporarily</p>
            </div>
            <div className="flex items-center gap-2">
              {preferences.global_settings.do_not_disturb && <MoonIcon className="h-4 w-4 text-muted-foreground" />}
              <Switch
                checked={preferences.global_settings.do_not_disturb}
                onCheckedChange={(checked) => handleGlobalSettingToggle('do_not_disturb', checked)}
              />
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Vacation Mode</Label>
              <p className="text-sm text-muted-foreground">Reduce non-urgent notifications</p>
            </div>
            <Switch
              checked={preferences.global_settings.vacation_mode}
              onCheckedChange={(checked) => handleGlobalSettingToggle('vacation_mode', checked)}
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Maximum notifications per hour</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="1"
                max="100"
                value={preferences.global_settings.max_notifications_per_hour}
                onChange={(e) => handleGlobalSettingToggle('max_notifications_per_hour', parseInt(e.target.value) || 10)}
                className="w-20"
              />
              <span className="text-sm text-muted-foreground">notifications/hour</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Channel Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeChannel} onValueChange={(value) => setActiveChannel(value as NotificationChannel)}>
            <TabsList className="grid grid-cols-4 w-full">
              {Object.entries(channelInfo).map(([channel, info]) => {
                const Icon = info.icon;
                const isEnabled = preferences.channel_preferences[channel as NotificationChannel]?.enabled;
                
                return (
                  <TabsTrigger 
                    key={channel} 
                    value={channel}
                    className={cn(
                      'flex items-center gap-2',
                      !isEnabled && 'opacity-50'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {info.label}
                    {!isEnabled && <VolumeX className="h-3 w-3" />}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {Object.entries(channelInfo).map(([channel, info]) => {
              const channelKey = channel as NotificationChannel;
              const channelPrefs = preferences.channel_preferences[channelKey];
              const Icon = info.icon;

              return (
                <TabsContent key={channel} value={channel} className="space-y-6">
                  {/* Channel Enable/Disable */}
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5" />
                      <div>
                        <h3 className="font-medium">{info.label} Notifications</h3>
                        <p className="text-sm text-muted-foreground">{info.description}</p>
                      </div>
                    </div>
                    <Switch
                      checked={channelPrefs?.enabled || false}
                      onCheckedChange={(checked) => handleChannelToggle(channelKey, checked)}
                    />
                  </div>

                  {channelPrefs?.enabled && (
                    <>
                      {/* Priority Filter */}
                      <div className="space-y-2">
                        <Label>Priority Filter</Label>
                        <Select
                          value={channelPrefs.priority_filter}
                          onValueChange={(value) => handlePriorityChange(channelKey, value as NotificationPriority)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {priorityOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Delivery Mode */}
                      <div className="space-y-2">
                        <Label>Delivery Mode</Label>
                        <Select
                          value={channelPrefs.delivery_mode}
                          onValueChange={(value) => handleDeliveryModeChange(channelKey, value as 'real_time' | 'digest' | 'scheduled')}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="real_time">Real-time</SelectItem>
                            <SelectItem value="digest">Digest</SelectItem>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Digest Frequency */}
                      {channelPrefs.delivery_mode === 'digest' && (
                        <div className="space-y-2">
                          <Label>Digest Frequency</Label>
                          <Select
                            value={channelPrefs.digest_frequency || 'daily'}
                            onValueChange={(value) => handleDigestFrequencyChange(channelKey, value as 'hourly' | 'daily' | 'weekly')}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="hourly">Hourly</SelectItem>
                              <SelectItem value="daily">Daily</SelectItem>
                              <SelectItem value="weekly">Weekly</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* Categories */}
                      <div className="space-y-3">
                        <Label>Notification Categories</Label>
                        <div className="space-y-3">
                          {Object.entries(categoryInfo).map(([category, catInfo]) => {
                            const categoryKey = category as NotificationCategory;
                            const isEnabled = channelPrefs.categories[categoryKey];

                            return (
                              <div key={category} className="flex items-center justify-between p-3 border rounded">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-sm">{catInfo.label}</span>
                                    <Badge variant={isEnabled ? 'default' : 'secondary'} className="text-xs">
                                      {isEnabled ? 'On' : 'Off'}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground">{catInfo.description}</p>
                                </div>
                                <Switch
                                  checked={isEnabled}
                                  onCheckedChange={(checked) => handleCategoryToggle(channelKey, categoryKey, checked)}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button disabled={saving} className="gap-2">
          {saving ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? 'Saving...' : 'Save Preferences'}
        </Button>
      </div>
    </div>
  );
};
