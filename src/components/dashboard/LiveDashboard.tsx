import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useRealtimeStore } from "@/stores/realtimeStore";
import {
  Activity,
  Users,
  TrendingUp,
  DollarSign,
  Bell,
  Zap,
  Eye,
  MessageSquare,
  Calendar,
  FileText,
  Target,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  Globe,
  Wifi,
  WifiOff,
  Minus,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface LiveDashboardProps {
  className?: string;
}

export function LiveDashboard({ className }: LiveDashboardProps) {
  const {
    activeUsers,
    activities,
    unreadActivities,
    isConnected,
    liveData,
    metrics,
    markActivitiesAsRead,
    emitEvent,
  } = useRealtimeStore();

  const [liveStats, setLiveStats] = useState({
    totalViews: 0,
    activeDeals: 0,
    messagesCount: 0,
    documentsShared: 0,
    teamActivity: 0,
  });

  // Update live stats periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveStats(prev => ({
        totalViews: Object.values(liveData.properties.viewerCounts).reduce((sum, count) => sum + count, 0),
        activeDeals: liveData.deals.activeNegotiations.length,
        messagesCount: Object.values(liveData.messages.unreadCounts).reduce((sum, count) => sum + count, 0),
        documentsShared: Object.keys(liveData.documents.activeCollaborators).length,
        teamActivity: activeUsers.filter(user => user.status === 'online').length,
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [liveData, activeUsers]);

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={className}
      >
        <div className="space-y-6">
          {/* Connection Status Header */}
          <Card className={`border-l-4 ${isConnected ? 'border-l-green-500' : 'border-l-red-500'}`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <motion.div
                    animate={isConnected ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                    className={`p-2 rounded-lg ${
                      isConnected ? 'bg-green-500/20' : 'bg-red-500/20'
                    }`}
                  >
                    {isConnected ? (
                      <Wifi className="h-5 w-5 text-green-600" />
                    ) : (
                      <WifiOff className="h-5 w-5 text-red-600" />
                    )}
                  </motion.div>
                  
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Real-Time Dashboard
                      <Badge variant={isConnected ? "default" : "destructive"}>
                        {isConnected ? 'Live' : 'Offline'}
                      </Badge>
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {isConnected 
                        ? `Connected • ${activeUsers.length} users online • Avg latency: ${metrics.averageLatency.toFixed(0)}ms`
                        : 'Disconnected • Real-time features unavailable'
                      }
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Activity className="h-3 w-3" />
                    {metrics.eventRate.toFixed(0)} events/min
                  </Badge>
                  
                  {unreadActivities > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={markActivitiesAsRead}
                      className="flex items-center gap-1"
                    >
                      <Bell className="h-4 w-4" />
                      {unreadActivities} new
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Live Stats Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <LiveStatCard
              title="Property Views"
              value={liveStats.totalViews}
              icon={Eye}
              color="blue"
              trend="up"
              change={12}
            />
            
            <LiveStatCard
              title="Active Deals"
              value={liveStats.activeDeals}
              icon={Target}
              color="green"
              trend="up"
              change={8}
            />
            
            <LiveStatCard
              title="Unread Messages"
              value={liveStats.messagesCount}
              icon={MessageSquare}
              color="purple"
              trend="neutral"
              change={0}
            />
            
            <LiveStatCard
              title="Document Sessions"
              value={liveStats.documentsShared}
              icon={FileText}
              color="orange"
              trend="up"
              change={4}
            />
            
            <LiveStatCard
              title="Team Online"
              value={liveStats.teamActivity}
              icon={Users}
              color="cyan"
              trend="stable"
              change={0}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Live Activity Feed */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Live Activity Feed
                  {unreadActivities > 0 && (
                    <Badge variant="destructive">{unreadActivities}</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  <AnimatePresence>
                    {activities.slice(0, 10).map((activity, index) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="p-1 rounded-full bg-blue-100">
                          <Activity className="h-3 w-3 text-blue-600" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="text-sm">
                            <span className="font-medium">{activity.userName}</span>
                            <span className="text-muted-foreground"> performed </span>
                            <span className="font-medium">{activity.event.type.replace('_', ' ')}</span>
                            <span className="text-muted-foreground"> in </span>
                            <Badge variant="outline" className="text-xs">
                              {activity.module}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  
                  {activities.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No recent activity</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Active Users */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Active Users
                  <Badge variant="outline">{activeUsers.length} online</Badge>
                </CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {activeUsers.map((user, index) => (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center gap-3 p-3 border rounded-lg"
                    >
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={user.avatar} />
                          <AvatarFallback>
                            {user.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`absolute -bottom-1 -right-1 w-3 h-3 border-2 border-white rounded-full ${
                          user.status === 'online' ? 'bg-green-500' :
                          user.status === 'busy' ? 'bg-red-500' :
                          user.status === 'away' ? 'bg-yellow-500' : 'bg-gray-400'
                        }`} />
                      </div>
                      
                      <div className="flex-1">
                        <div className="font-medium">{user.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {user.currentModule ? (
                            <span className="flex items-center gap-1">
                              Working in
                              <Badge variant="outline" className="text-xs">
                                {user.currentModule}
                              </Badge>
                            </span>
                          ) : (
                            <span className="capitalize">{user.status}</span>
                          )}
                        </div>
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(user.lastActivity), { addSuffix: true })}
                      </div>
                    </motion.div>
                  ))}
                  
                  {activeUsers.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No users online</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Performance Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                System Performance
              </CardTitle>
            </CardHeader>
            
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Latency</span>
                    <span className="text-sm font-medium">{metrics.averageLatency.toFixed(0)}ms</span>
                  </div>
                  <Progress 
                    value={Math.min((metrics.averageLatency / 200) * 100, 100)} 
                    className="h-2"
                  />
                  <div className="text-xs text-muted-foreground">
                    {metrics.averageLatency < 50 ? 'Excellent' : 
                     metrics.averageLatency < 100 ? 'Good' : 
                     metrics.averageLatency < 200 ? 'Fair' : 'Poor'}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Event Rate</span>
                    <span className="text-sm font-medium">{metrics.eventRate.toFixed(0)}/min</span>
                  </div>
                  <Progress 
                    value={Math.min((metrics.eventRate / 100) * 100, 100)} 
                    className="h-2"
                  />
                  <div className="text-xs text-muted-foreground">
                    {metrics.eventRate > 50 ? 'High Activity' : 
                     metrics.eventRate > 20 ? 'Moderate' : 'Low Activity'}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Error Rate</span>
                    <span className="text-sm font-medium">{metrics.errorRate.toFixed(1)}%</span>
                  </div>
                  <Progress 
                    value={metrics.errorRate} 
                    className="h-2"
                  />
                  <div className="text-xs text-muted-foreground">
                    {metrics.errorRate < 1 ? 'Excellent' : 
                     metrics.errorRate < 3 ? 'Good' : 
                     metrics.errorRate < 5 ? 'Warning' : 'Critical'}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Uptime</span>
                    <span className="text-sm font-medium">99.9%</span>
                  </div>
                  <Progress value={99.9} className="h-2" />
                  <div className="text-xs text-muted-foreground">
                    Last 30 days
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </TooltipProvider>
  );
}

// Live Stat Card Component
interface LiveStatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'cyan';
  trend: 'up' | 'down' | 'stable' | 'neutral';
  change: number;
}

function LiveStatCard({ title, value, icon: Icon, color, trend, change }: LiveStatCardProps) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const steps = 30;
    const increment = value / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  const getColorClasses = () => {
    switch (color) {
      case 'blue':
        return 'bg-blue-500/20 text-blue-600';
      case 'green':
        return 'bg-green-500/20 text-green-600';
      case 'purple':
        return 'bg-purple-500/20 text-purple-600';
      case 'orange':
        return 'bg-orange-500/20 text-orange-600';
      case 'cyan':
        return 'bg-cyan-500/20 text-cyan-600';
      default:
        return 'bg-gray-500/20 text-gray-600';
    }
  };

  const getTrendIcon = () => {
    if (trend === 'up') return TrendingUp;
    if (trend === 'down') return TrendingUp; // Will be rotated
    return Minus;
  };

  const getTrendColor = () => {
    if (trend === 'up') return 'text-green-600';
    if (trend === 'down') return 'text-red-600';
    return 'text-gray-600';
  };

  const TrendIcon = getTrendIcon();

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">{title}</p>
              
              <motion.div
                key={displayValue}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-2xl font-bold mb-1"
              >
                {displayValue}
              </motion.div>

              {change !== 0 && (
                <div className={`flex items-center gap-1 text-xs ${getTrendColor()}`}>
                  <TrendIcon className={`h-3 w-3 ${trend === 'down' ? 'rotate-180' : ''}`} />
                  <span>{change > 0 ? '+' : ''}{change}%</span>
                </div>
              )}
            </div>

            <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${getColorClasses()}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
