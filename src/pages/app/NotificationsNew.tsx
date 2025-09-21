import { useState } from "react";
import { motion } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useNotificationsEnhanced } from "@/hooks/useNotificationsEnhanced";
import { NotificationStatsCards, QuickStatsSummary } from "@/components/notifications/NotificationStatsCards";
import { NotificationInbox } from "@/components/notifications/NotificationInbox";
import { NotificationPreferences } from "@/components/notifications/NotificationPreferences";
import { NotificationRules } from "@/components/notifications/NotificationRules";
import { NotificationTemplates } from "@/components/notifications/NotificationTemplates";
import {
  Bell,
  Settings,
  Route,
  FileText,
  BarChart3,
  TestTube,
  Inbox,
  Zap,
  Share2,
  Download,
  Calendar,
  Activity,
} from "lucide-react";

export default function Notifications() {
  const [activeTab, setActiveTab] = useState("inbox");
  const [isTestingNotification, setIsTestingNotification] = useState(false);
  const { toast } = useToast();

  const {
    notifications,
    filteredNotifications,
    rules,
    templates,
    preferences,
    stats,
    activities,
    loading,
    error,
    filters,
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
  } = useNotificationsEnhanced();

  const handleTestNotification = async () => {
    try {
      setIsTestingNotification(true);
      
      // Create a test notification
      const testNotification = createNotification({
        title: "Test Notification",
        message: "This is a test notification to verify the system is working correctly. All features are functioning as expected.",
        category: "system_alerts" as const,
        channel: "in_app" as const,
        status: "delivered" as const,
        priority: "medium" as const,
        read: false,
        archived: false,
        sender_name: "System",
        metadata: { test: true },
      });

      toast({
        title: "Test Notification Sent",
        description: "A test notification has been created in your inbox.",
      });

      // Auto-switch to inbox tab to show the notification
      setActiveTab("inbox");
      
    } catch (error) {
      toast({
        title: "Test Failed",
        description: "Could not create test notification.",
        variant: "destructive",
      });
    } finally {
      setIsTestingNotification(false);
    }
  };

  const handleExportData = () => {
    try {
      const exportData = {
        notifications: filteredNotifications,
        stats,
        rules: rules.filter(r => r.is_active),
        templates: templates.filter(t => t.is_active),
        exportedAt: new Date().toISOString(),
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `notifications_export_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: "Notification data has been exported successfully.",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not export notification data.",
        variant: "destructive",
      });
    }
  };

  const handleShareSettings = async () => {
    try {
      const settingsUrl = `${window.location.origin}/app/notifications?tab=preferences`;
      
      if (navigator.share) {
        await navigator.share({
          title: 'Notification Settings - DealHaven CRM',
          text: 'Check out my notification preferences',
          url: settingsUrl,
        });
      } else {
        await navigator.clipboard.writeText(settingsUrl);
        toast({
          title: "Link Copied",
          description: "Settings link copied to clipboard",
        });
      }
    } catch (error) {
      toast({
        title: "Share Failed",
        description: "Could not share settings",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <div className="text-muted-foreground">Loading notifications...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <Bell className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Failed to load notifications
          </h3>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo 
        title="Notifications | DealHaven CRM" 
        description="Comprehensive notification management with real-time inbox, preferences, rules, templates, and analytics." 
        canonicalPath="/app/notifications" 
      />
      
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Notifications</h1>
            <p className="text-muted-foreground mt-1">
              Manage your notification preferences, rules, templates, and real-time inbox
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Quick Stats Badge */}
            <Badge variant={stats.unread_count > 0 ? 'destructive' : 'secondary'} className="flex items-center gap-1">
              <Bell className="h-3 w-3" />
              {stats.unread_count} unread
            </Badge>

            {/* Action Buttons */}
            <Button 
              variant="outline" 
              onClick={handleTestNotification} 
              disabled={isTestingNotification}
            >
              <TestTube className="h-4 w-4 mr-2" />
              {isTestingNotification ? 'Testing...' : 'Test'}
            </Button>

            <Button variant="outline" onClick={handleExportData}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>

            <Button variant="outline" onClick={handleShareSettings}>
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </Button>
          </div>
        </div>

        {/* Live Stats */}
        <NotificationStatsCards stats={stats} />

        {/* Performance Summary */}
        <QuickStatsSummary stats={stats} />

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="inbox" className="flex items-center gap-2">
              <Inbox className="h-4 w-4" />
              Inbox
              {stats.unread_count > 0 && (
                <Badge variant="destructive" className="h-5 w-5 p-0 text-xs">
                  {stats.unread_count > 99 ? '99+' : stats.unread_count}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="preferences" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="rules" className="flex items-center gap-2">
              <Route className="h-4 w-4" />
              Rules
              <Badge variant="outline" className="text-xs">
                {rules.filter(r => r.is_active).length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="templates" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Templates
              <Badge variant="outline" className="text-xs">
                {templates.filter(t => t.is_active).length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* Inbox Tab */}
          <TabsContent value="inbox" className="space-y-6">
            <NotificationInbox
              notifications={filteredNotifications}
              totalCount={notifications.length}
              unreadCount={stats.unread_count}
              loading={loading}
              filters={filters}
              onFiltersChange={updateFilters}
              onMarkAsRead={markAsRead}
              onMarkAllAsRead={markAllAsRead}
              onArchive={archiveNotification}
              onDelete={deleteNotification}
            />
          </TabsContent>

          {/* Preferences Tab */}
          <TabsContent value="preferences" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <NotificationPreferences />
            </motion.div>
          </TabsContent>

          {/* Rules Tab */}
          <TabsContent value="rules" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <NotificationRules />
            </motion.div>
          </TabsContent>

          {/* Templates Tab */}
          <TabsContent value="templates" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <NotificationTemplates />
            </motion.div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="grid gap-6">
                {/* Channel Performance */}
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Performance by Channel</h3>
                    <div className="space-y-3">
                      {Object.entries(stats.by_channel).map(([channel, data]) => (
                        <div key={channel} className="flex items-center justify-between p-4 border rounded-lg bg-white">
                          <div className="flex items-center gap-3">
                            <div className="capitalize font-medium">{channel.replace('_', ' ')}</div>
                            <Badge variant="outline">{data.sent} sent</Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-green-600">
                              {data.sent > 0 ? Math.round((data.delivered / data.sent) * 100) : 0}% delivered
                            </span>
                            <span className="text-blue-600">
                              {data.delivered > 0 ? Math.round((data.read / data.delivered) * 100) : 0}% read
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Category Performance */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Performance by Category</h3>
                    <div className="space-y-3">
                      {Object.entries(stats.by_category).map(([category, data]) => (
                        <div key={category} className="flex items-center justify-between p-4 border rounded-lg bg-white">
                          <div className="flex items-center gap-3">
                            <div className="capitalize font-medium">{category.replace('_', ' ')}</div>
                            <Badge variant="outline">{data.sent} sent</Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-green-600">
                              {data.sent > 0 ? Math.round((data.delivered / data.sent) * 100) : 0}% delivered
                            </span>
                            <span className="text-blue-600">
                              {data.delivered > 0 ? Math.round((data.read / data.delivered) * 100) : 0}% read
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Recent Activity</h3>
                  <div className="space-y-2">
                    {activities.slice(0, 10).map((activity, index) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="flex items-center gap-3 p-3 border rounded-lg bg-white"
                      >
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <span className="font-medium">{activity.user_name}</span>
                          <span className="text-muted-foreground"> {activity.type} </span>
                          {activity.notification_title && (
                            <span className="font-medium">"{activity.notification_title}"</span>
                          )}
                          {activity.channel && (
                            <Badge variant="outline" className="ml-2 text-xs">
                              {activity.channel}
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(activity.timestamp).toLocaleDateString()}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>

        {/* Footer Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="text-center py-4 text-sm text-muted-foreground border-t"
        >
          <div className="flex items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span>System Status: Online</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-500" />
              <span>Real-time updates active</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-500" />
              <span>Last updated: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
