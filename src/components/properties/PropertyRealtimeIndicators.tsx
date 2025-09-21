import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { usePropertyRealtimeData, useRealtimeStore } from "@/stores/realtimeStore";
import {
  Eye,
  Users,
  Clock,
  TrendingUp,
  Pulse,
  Activity,
  Bell,
  Edit3,
  MessageSquare,
  Phone,
  Calendar,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface PropertyRealtimeIndicatorsProps {
  propertyId: string;
  className?: string;
}

export function PropertyRealtimeIndicators({ propertyId, className }: PropertyRealtimeIndicatorsProps) {
  const { viewerCount, recentViews, activeEditors, trackView } = usePropertyRealtimeData(propertyId);
  const { currentUser, activeUsers, isConnected } = useRealtimeStore();
  const [hasTrackedView, setHasTrackedView] = useState(false);

  // Track view when component mounts
  useEffect(() => {
    if (!hasTrackedView && currentUser && isConnected) {
      trackView(currentUser.name);
      setHasTrackedView(true);
    }
  }, [hasTrackedView, currentUser, isConnected, trackView]);

  // Get active viewers (users currently viewing this property)
  const activeViewers = activeUsers.filter(user => 
    user.currentModule === 'properties' && 
    user.currentRecord === propertyId &&
    user.id !== currentUser?.id
  );

  const recentViewsWithoutCurrent = recentViews.filter(view => 
    view.user !== currentUser?.name
  );

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={className}
      >
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="space-y-4">
              {/* Connection Status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={isConnected ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                    className={`w-2 h-2 rounded-full ${
                      isConnected ? 'bg-green-500' : 'bg-gray-400'
                    }`}
                  />
                  <span className="text-sm text-muted-foreground">
                    {isConnected ? 'Live Updates' : 'Offline'}
                  </span>
                </div>

                <Badge variant="outline" className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {viewerCount} views
                </Badge>
              </div>

              {/* Active Viewers */}
              <AnimatePresence>
                {activeViewers.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t pt-3"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">
                        Currently Viewing ({activeViewers.length})
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {activeViewers.slice(0, 3).map((user, index) => (
                        <Tooltip key={user.id}>
                          <TooltipTrigger>
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ delay: index * 0.1 }}
                            >
                              <div className="relative">
                                <Avatar className="h-6 w-6">
                                  <AvatarImage src={user.avatar} />
                                  <AvatarFallback className="text-xs bg-blue-100">
                                    {user.name.split(' ').map(n => n[0]).join('')}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                              </div>
                            </motion.div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{user.name} is viewing this property</p>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                      
                      {activeViewers.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{activeViewers.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Active Editors */}
              <AnimatePresence>
                {activeEditors.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t pt-3"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Edit3 className="h-4 w-4 text-orange-600" />
                      <span className="text-sm font-medium">
                        Currently Editing ({activeEditors.length})
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {activeEditors.slice(0, 3).map((editor, index) => (
                        <motion.div
                          key={`${editor}-${index}`}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <Badge variant="outline" className="text-xs bg-orange-50">
                            <Edit3 className="h-3 w-3 mr-1" />
                            {editor}
                          </Badge>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Recent Activity */}
              {recentViewsWithoutCurrent.length > 0 && (
                <div className="border-t pt-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium">Recent Activity</span>
                  </div>
                  
                  <div className="space-y-1">
                    {recentViewsWithoutCurrent.slice(0, 3).map((view, index) => (
                      <motion.div
                        key={`${view.user}-${view.timestamp}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                          <span className="font-medium">{view.user}</span>
                          <span className="text-muted-foreground">viewed</span>
                        </div>
                        <span className="text-muted-foreground">
                          {formatDistanceToNow(new Date(view.timestamp), { addSuffix: true })}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </TooltipProvider>
  );
}

// Property Engagement Metrics Component
interface PropertyEngagementMetricsProps {
  propertyId: string;
  className?: string;
}

export function PropertyEngagementMetrics({ propertyId, className }: PropertyEngagementMetricsProps) {
  const { viewerCount } = usePropertyRealtimeData(propertyId);
  const [engagementScore, setEngagementScore] = useState(0);
  const [trendDirection, setTrendDirection] = useState<'up' | 'down' | 'stable'>('stable');

  // Calculate engagement score based on various factors
  useEffect(() => {
    const baseScore = Math.min(viewerCount * 5, 100); // Views contribute to score
    const timeOfDay = new Date().getHours();
    const timeMultiplier = timeOfDay >= 9 && timeOfDay <= 17 ? 1.2 : 0.8; // Business hours bonus
    
    const newScore = Math.round(baseScore * timeMultiplier);
    
    if (newScore > engagementScore) {
      setTrendDirection('up');
    } else if (newScore < engagementScore) {
      setTrendDirection('down');
    } else {
      setTrendDirection('stable');
    }
    
    setEngagementScore(newScore);
  }, [viewerCount, engagementScore]);

  const getTrendIcon = () => {
    switch (trendDirection) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingUp className="h-4 w-4 text-red-600 rotate-180" />;
      default:
        return <Pulse className="h-4 w-4 text-blue-600" />;
    }
  };

  const getTrendColor = () => {
    switch (trendDirection) {
      case 'up':
        return 'text-green-600 bg-green-50';
      case 'down':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-blue-600 bg-blue-50';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={className}
    >
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium">Engagement Score</span>
                {getTrendIcon()}
              </div>
              
              <motion.div
                key={engagementScore}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.2 }}
                className="text-2xl font-bold"
              >
                {engagementScore}
              </motion.div>
              
              <div className="text-xs text-muted-foreground mt-1">
                Based on views and activity
              </div>
            </div>

            <div className={`p-3 rounded-full ${getTrendColor()}`}>
              <Activity className="h-6 w-6" />
            </div>
          </div>

          {/* Engagement Level Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Low</span>
              <span>High</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${engagementScore}%` }}
                transition={{ duration: 0.5 }}
                className={`h-2 rounded-full ${
                  engagementScore >= 70 ? 'bg-green-500' :
                  engagementScore >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Property Live Actions Component
interface PropertyLiveActionsProps {
  propertyId: string;
  onScheduleShowing?: () => void;
  onSendMessage?: () => void;
  onMakeCall?: () => void;
  className?: string;
}

export function PropertyLiveActions({ 
  propertyId, 
  onScheduleShowing, 
  onSendMessage, 
  onMakeCall,
  className 
}: PropertyLiveActionsProps) {
  const { emitEvent, currentUser } = useRealtimeStore();
  
  const handleAction = (action: string, callback?: () => void) => {
    // Emit real-time event
    emitEvent({
      type: 'property_updated',
      data: {
        id: propertyId,
        field: 'user_action',
        oldValue: null,
        newValue: action,
      },
    });

    // Call the provided callback
    callback?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className={className}
    >
      <Card>
        <CardContent className="p-4">
          <div className="space-y-3">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Quick Actions
            </h4>
            
            <div className="grid grid-cols-1 gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleAction('schedule_showing', onScheduleShowing)}
                className="flex items-center gap-2 p-3 text-left border rounded-lg hover:bg-blue-50 transition-colors"
              >
                <Calendar className="h-4 w-4 text-blue-600" />
                <div>
                  <div className="text-sm font-medium">Schedule Showing</div>
                  <div className="text-xs text-muted-foreground">Book a property visit</div>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleAction('send_message', onSendMessage)}
                className="flex items-center gap-2 p-3 text-left border rounded-lg hover:bg-green-50 transition-colors"
              >
                <MessageSquare className="h-4 w-4 text-green-600" />
                <div>
                  <div className="text-sm font-medium">Send Message</div>
                  <div className="text-xs text-muted-foreground">Contact about this property</div>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleAction('make_call', onMakeCall)}
                className="flex items-center gap-2 p-3 text-left border rounded-lg hover:bg-orange-50 transition-colors"
              >
                <Phone className="h-4 w-4 text-orange-600" />
                <div>
                  <div className="text-sm font-medium">Make Call</div>
                  <div className="text-xs text-muted-foreground">Call about this property</div>
                </div>
              </motion.button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
