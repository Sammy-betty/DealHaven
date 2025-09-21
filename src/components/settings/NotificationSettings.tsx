import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";
import {
  Bell,
  Mail,
  Smartphone,
  MessageSquare,
  Volume2,
  Clock,
  Calendar,
  Users,
  Shield,
  Newspaper,
  RefreshCw,
  TestTube,
  Settings,
  CheckCircle,
  XCircle,
  Info,
  Zap,
  Moon,
  Sun,
} from "lucide-react";

interface NotificationSettingsProps {
  className?: string;
}

export function NotificationSettings({ className }: NotificationSettingsProps) {
  const { notifications, updateNotifications, testNotification, loading } = useSettings();
  const [testingChannels, setTestingChannels] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const handleChannelUpdate = async (channel: string, enabled: boolean) => {
    try {
      await updateNotifications({
        channels: {
          ...notifications?.channels,
          [channel]: enabled,
        },
      });
      
      toast({
        title: `${channel.toUpperCase()} ${enabled ? 'Enabled' : 'Disabled'}`,
        description: `${channel} notifications have been ${enabled ? 'enabled' : 'disabled'}.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update notification settings. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCategoryUpdate = async (category: string, subcategory: string, enabled: boolean) => {
    try {
      await updateNotifications({
        categories: {
          ...notifications?.categories,
          [category]: {
            ...notifications?.categories?.[category as keyof typeof notifications.categories],
            [subcategory]: enabled,
          },
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update notification preferences.",
        variant: "destructive",
      });
    }
  };

  const handleScheduleUpdate = async (field: string, value: any) => {
    try {
      await updateNotifications({
        schedule: {
          ...notifications?.schedule!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update notification schedule.",
        variant: "destructive",
      });
    }
  };

  const handleSoundUpdate = async (field: string, value: any) => {
    try {
      await updateNotifications({
        soundVisuals: {
          ...notifications?.soundVisuals!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update sound settings.",
        variant: "destructive",
      });
    }
  };

  const handleTestNotification = async (channel: string) => {
    setTestingChannels(prev => new Set(prev).add(channel));
    try {
      await testNotification(channel as keyof typeof notifications.channels);
      
      toast({
        title: "Test Notification Sent",
        description: `A test notification has been sent via ${channel}.`,
      });
    } catch (error) {
      toast({
        title: "Test Failed",
        description: "Failed to send test notification. Please try again.",
        variant: "destructive",
      });
    } finally {
      setTestingChannels(prev => {
        const newSet = new Set(prev);
        newSet.delete(channel);
        return newSet;
      });
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case "email":
        return <Mail className="h-4 w-4" />;
      case "push":
        return <Bell className="h-4 w-4" />;
      case "sms":
        return <Smartphone className="h-4 w-4" />;
      case "inApp":
        return <MessageSquare className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "businessDeals":
        return <Zap className="h-5 w-5" />;
      case "calendarSchedule":
        return <Calendar className="h-5 w-5" />;
      case "teamCollaboration":
        return <Users className="h-5 w-5" />;
      case "systemUpdates":
        return <Shield className="h-5 w-5" />;
      case "digestMarketing":
        return <Newspaper className="h-5 w-5" />;
      default:
        return <Bell className="h-5 w-5" />;
    }
  };

  const timezones = [
    { value: "America/Toronto", label: "Eastern Time (Toronto)" },
    { value: "America/New_York", label: "Eastern Time (New York)" },
    { value: "America/Chicago", label: "Central Time (Chicago)" },
    { value: "America/Denver", label: "Mountain Time (Denver)" },
    { value: "America/Los_Angeles", label: "Pacific Time (Los Angeles)" },
    { value: "America/Vancouver", label: "Pacific Time (Vancouver)" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <div className="space-y-6">
        {/* Notification Channels */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notification Channels
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Choose how you want to receive notifications
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(notifications?.channels || {}).map(([channel, enabled]) => (
                <motion.div
                  key={channel}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                      {getChannelIcon(channel)}
                    </div>
                    <div>
                      <div className="font-medium capitalize">{channel === 'inApp' ? 'In-App' : channel}</div>
                      <div className="text-sm text-muted-foreground">
                        {channel === 'email' && 'Email notifications'}
                        {channel === 'push' && 'Browser push notifications'}
                        {channel === 'sms' && 'Text message notifications'}
                        {channel === 'inApp' && 'In-app notifications'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={enabled}
                      onCheckedChange={(checked) => handleChannelUpdate(channel, checked)}
                    />
                    {enabled && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestNotification(channel)}
                        disabled={testingChannels.has(channel)}
                        className="flex items-center gap-1"
                      >
                        {testingChannels.has(channel) ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : (
                          <TestTube className="h-3 w-3" />
                        )}
                        Test
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notification Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              What to Get Notified About
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Customize which types of notifications you receive
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {Object.entries(notifications?.categories || {}).map(([categoryKey, categoryData]) => {
              const categoryConfig = {
                businessDeals: {
                  title: "Business & Deals",
                  description: "Deal updates, task reminders, and client messages",
                  items: [
                    { key: "dealUpdates", label: "Deal Updates", description: "When deals are updated or status changes" },
                    { key: "taskReminders", label: "Task Reminders", description: "Reminders for upcoming tasks and deadlines" },
                    { key: "clientMessages", label: "Client Messages", description: "New messages from clients" },
                  ],
                },
                calendarSchedule: {
                  title: "Calendar & Schedule",
                  description: "Meeting reminders and appointment notifications",
                  items: [
                    { key: "meetingReminders", label: "Meeting Reminders", description: "Reminders for upcoming meetings" },
                    { key: "appointmentNotifications", label: "Appointment Notifications", description: "New or updated appointments" },
                    { key: "scheduleChanges", label: "Schedule Changes", description: "When your schedule is modified" },
                  ],
                },
                teamCollaboration: {
                  title: "Team & Collaboration",
                  description: "Mentions, comments, and team updates",
                  items: [
                    { key: "mentions", label: "Mentions", description: "When you're mentioned in comments or discussions" },
                    { key: "comments", label: "Comments", description: "New comments on items you're following" },
                    { key: "assignments", label: "Assignments", description: "When you're assigned to new tasks or deals" },
                    { key: "teamUpdates", label: "Team Updates", description: "General team announcements and updates" },
                  ],
                },
                systemUpdates: {
                  title: "System & Updates",
                  description: "Maintenance, features, and security alerts",
                  items: [
                    { key: "maintenance", label: "Maintenance", description: "Scheduled maintenance and downtime notices" },
                    { key: "features", label: "New Features", description: "Announcements about new features and improvements" },
                    { key: "security", label: "Security Alerts", description: "Important security notifications and alerts" },
                    { key: "backups", label: "Backup Status", description: "Data backup completion and status updates" },
                  ],
                },
                digestMarketing: {
                  title: "Digest & Marketing",
                  description: "Daily digests, reports, and product updates",
                  items: [
                    { key: "dailyDigest", label: "Daily Digest", description: "Daily summary of your activities and updates" },
                    { key: "weeklyReport", label: "Weekly Report", description: "Weekly performance and activity reports" },
                    { key: "productUpdates", label: "Product Updates", description: "News about product improvements and changes" },
                    { key: "newsletters", label: "Newsletters", description: "Company newsletters and announcements" },
                  ],
                },
              };

              const config = categoryConfig[categoryKey as keyof typeof categoryConfig];
              if (!config) return null;

              return (
                <motion.div
                  key={categoryKey}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-muted rounded-lg">
                        {getCategoryIcon(categoryKey)}
                      </div>
                      <div>
                        <h4 className="font-medium">{config.title}</h4>
                        <p className="text-sm text-muted-foreground">{config.description}</p>
                      </div>
                    </div>
                    <Switch
                      checked={categoryData.enabled}
                      onCheckedChange={(checked) => handleCategoryUpdate(categoryKey, 'enabled', checked)}
                    />
                  </div>

                  {categoryData.enabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="ml-14 space-y-3"
                    >
                      {config.items.map((item) => (
                        <div key={item.key} className="flex items-center justify-between">
                          <div className="space-y-1">
                            <Label className="text-sm font-medium">{item.label}</Label>
                            <p className="text-xs text-muted-foreground">{item.description}</p>
                          </div>
                          <Switch
                            checked={categoryData[item.key as keyof typeof categoryData] as boolean}
                            onCheckedChange={(checked) => handleCategoryUpdate(categoryKey, item.key, checked)}
                          />
                        </div>
                      ))}
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </CardContent>
        </Card>

        {/* Schedule Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Schedule
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Set your notification schedule and quiet hours
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Select
                  value={notifications?.schedule.startTime}
                  onValueChange={(value) => handleScheduleUpdate('startTime', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select start time" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => {
                      const hour = i.toString().padStart(2, '0');
                      return (
                        <SelectItem key={hour} value={`${hour}:00`}>
                          {`${hour}:00`}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>End Time</Label>
                <Select
                  value={notifications?.schedule.endTime}
                  onValueChange={(value) => handleScheduleUpdate('endTime', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select end time" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => {
                      const hour = i.toString().padStart(2, '0');
                      return (
                        <SelectItem key={hour} value={`${hour}:00`}>
                          {`${hour}:00`}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Timezone</Label>
                <Select
                  value={notifications?.schedule.timezone}
                  onValueChange={(value) => handleScheduleUpdate('timezone', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Days of Week */}
            <div className="space-y-3">
              <Label>Days of the week</Label>
              <div className="flex flex-wrap gap-2">
                {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, index) => {
                  const isSelected = notifications?.schedule.daysOfWeek.includes(index);
                  return (
                    <motion.button
                      key={day}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        const newDays = isSelected
                          ? notifications?.schedule.daysOfWeek.filter(d => d !== index)
                          : [...(notifications?.schedule.daysOfWeek || []), index];
                        handleScheduleUpdate('daysOfWeek', newDays);
                      }}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {day.slice(0, 3)}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Quiet Hours Toggle */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Quiet Hours</Label>
                <p className="text-sm text-muted-foreground">
                  Respect quiet hours and pause notifications outside your schedule
                </p>
              </div>
              <Switch
                checked={notifications?.schedule.quietHours}
                onCheckedChange={(checked) => handleScheduleUpdate('quietHours', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Sound & Visual Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5" />
              Sound & Visuals
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Customize notification sounds and visual indicators
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Notification Sounds</Label>
                  <p className="text-sm text-muted-foreground">
                    Play sounds when notifications arrive
                  </p>
                </div>
                <Switch
                  checked={notifications?.soundVisuals.notificationSounds}
                  onCheckedChange={(checked) => handleSoundUpdate('notificationSounds', checked)}
                />
              </div>

              {notifications?.soundVisuals.notificationSounds && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-3"
                >
                  <div className="space-y-2">
                    <Label>Sound Volume</Label>
                    <div className="px-2">
                      <Slider
                        value={[notifications?.soundVisuals.soundVolume || 50]}
                        onValueChange={(value) => handleSoundUpdate('soundVolume', value[0])}
                        max={100}
                        min={0}
                        step={5}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>0%</span>
                        <span>{notifications?.soundVisuals.soundVolume || 50}%</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Desktop Badges</Label>
                  <p className="text-sm text-muted-foreground">
                    Show notification badges on browser tabs
                  </p>
                </div>
                <Switch
                  checked={notifications?.soundVisuals.desktopBadges}
                  onCheckedChange={(checked) => handleSoundUpdate('desktopBadges', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Vibration</Label>
                  <p className="text-sm text-muted-foreground">
                    Vibrate on mobile devices when notifications arrive
                  </p>
                </div>
                <Switch
                  checked={notifications?.soundVisuals.vibration}
                  onCheckedChange={(checked) => handleSoundUpdate('vibration', checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notification Summary */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div className="font-medium">Notification Summary</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Active Channels: </span>
                  <Badge variant="outline">
                    {Object.values(notifications?.channels || {}).filter(Boolean).length}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Active Categories: </span>
                  <Badge variant="outline">
                    {Object.values(notifications?.categories || {}).filter(cat => cat.enabled).length}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Schedule: </span>
                  <Badge variant="outline">
                    {notifications?.schedule.startTime} - {notifications?.schedule.endTime}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Quiet Hours: </span>
                  <Badge variant={notifications?.schedule.quietHours ? "secondary" : "outline"}>
                    {notifications?.schedule.quietHours ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </motion.div>
  );
}
