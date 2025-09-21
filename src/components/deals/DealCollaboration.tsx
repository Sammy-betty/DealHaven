import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useDealRealtimeData, useRealtimeStore } from "@/stores/realtimeStore";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  Edit3,
  MessageSquare,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Zap,
  Bell,
  Eye,
  Activity,
  Target,
  DollarSign,
  Calendar,
  FileText,
  Send,
  Mic,
  Video,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface DealCollaborationProps {
  dealId: string;
  dealName: string;
  className?: string;
}

export function DealCollaboration({ dealId, dealName, className }: DealCollaborationProps) {
  const { recentUpdates, isActiveNegotiation, stageChanges, trackUpdate } = useDealRealtimeData(dealId);
  const { activeUsers, currentUser, emitEvent, isConnected } = useRealtimeStore();
  const [newComment, setNewComment] = useState("");
  const [isAddingComment, setIsAddingComment] = useState(false);
  const { toast } = useToast();

  // Get users actively working on this deal
  const activeCollaborators = activeUsers.filter(user => 
    user.currentModule === 'deals' && 
    user.currentRecord === dealId &&
    user.id !== currentUser?.id
  );

  const handleAddComment = async () => {
    if (!newComment.trim() || !currentUser) return;

    setIsAddingComment(true);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Track the update
      trackUpdate('comments', currentUser.name, null, newComment);
      
      // Emit real-time event
      emitEvent({
        type: 'deal_status_changed',
        data: {
          id: dealId,
          oldStatus: 'comment_added',
          newStatus: 'comment_added',
          agent: currentUser.name,
        },
      });

      toast({
        title: "Comment Added",
        description: "Your comment has been added to the deal.",
      });

      setNewComment("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add comment.",
        variant: "destructive",
      });
    } finally {
      setIsAddingComment(false);
    }
  };

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={className}
      >
        <div className="space-y-6">
          {/* Active Collaboration Status */}
          <Card className={`border-l-4 ${isActiveNegotiation ? 'border-l-orange-500' : 'border-l-blue-500'}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5" />
                Deal Collaboration
                {isActiveNegotiation && (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    Active Negotiation
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Connection Status */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={isConnected ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                    className={`w-2 h-2 rounded-full ${
                      isConnected ? 'bg-green-500' : 'bg-gray-400'
                    }`}
                  />
                  <span className="text-sm font-medium">
                    {isConnected ? 'Live Collaboration Active' : 'Offline Mode'}
                  </span>
                </div>
                
                <Badge variant="outline">
                  {activeCollaborators.length + 1} active
                </Badge>
              </div>

              {/* Active Collaborators */}
              <AnimatePresence>
                {activeCollaborators.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <Eye className="h-4 w-4" />
                        Currently Working on This Deal
                      </h4>
                      
                      {activeCollaborators.map((user, index) => (
                        <motion.div
                          key={user.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-center gap-3 p-2 bg-white border rounded-lg"
                        >
                          <div className="relative">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={user.avatar} />
                              <AvatarFallback className="text-xs">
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
                            <div className="font-medium text-sm">{user.name}</div>
                            <div className="text-xs text-muted-foreground">
                              Active {formatDistanceToNow(new Date(user.lastActivity), { addSuffix: true })}
                            </div>
                          </div>
                          
                          <div className="flex gap-1">
                            <Tooltip>
                              <TooltipTrigger>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MessageSquare className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Send message to {user.name}</p>
                              </TooltipContent>
                            </Tooltip>
                            
                            <Tooltip>
                              <TooltipTrigger>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <Video className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Start video call with {user.name}</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Recent Updates */}
              {recentUpdates.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Recent Changes
                  </h4>
                  
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {recentUpdates.map((update, index) => (
                      <motion.div
                        key={`${update.timestamp}-${index}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex items-center gap-3 p-2 bg-blue-50 border border-blue-200 rounded-lg"
                      >
                        <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm">
                            <span className="font-medium">{update.user}</span>
                            <span className="text-muted-foreground"> updated </span>
                            <span className="font-medium">{update.field}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(update.timestamp), { addSuffix: true })}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage Changes */}
              {stageChanges.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Stage Progression
                  </h4>
                  
                  {stageChanges.slice(0, 3).map((change, index) => (
                    <motion.div
                      key={`${change.timestamp}-${index}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center gap-3 p-2 bg-green-50 border border-green-200 rounded-lg"
                    >
                      <TrendingUp className="h-4 w-4 text-green-600 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="text-sm">
                          <span className="font-medium">{change.from}</span>
                          <span className="text-muted-foreground"> → </span>
                          <span className="font-medium text-green-600">{change.to}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(change.timestamp), 'MMM d, h:mm a')}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Quick Comment */}
              <div className="space-y-2 pt-4 border-t">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Add Comment
                </h4>
                
                <div className="space-y-2">
                  <Textarea
                    placeholder="Add a comment about this deal..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                  
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      <Tooltip>
                        <TooltipTrigger>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <Mic className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Voice note</p>
                        </TooltipContent>
                      </Tooltip>
                      
                      <Tooltip>
                        <TooltipTrigger>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <FileText className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Attach document</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    
                    <Button
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || isAddingComment}
                      size="sm"
                      className="flex items-center gap-2"
                    >
                      {isAddingComment ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        >
                          <Clock className="h-4 w-4" />
                        </motion.div>
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {isAddingComment ? 'Adding...' : 'Add Comment'}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Deal Health Monitor */}
          <DealHealthMonitor dealId={dealId} dealName={dealName} />
        </div>
      </motion.div>
    </TooltipProvider>
  );
}

// Deal Health Monitor Component
interface DealHealthMonitorProps {
  dealId: string;
  dealName: string;
}

function DealHealthMonitor({ dealId, dealName }: DealHealthMonitorProps) {
  const { recentUpdates, isActiveNegotiation } = useDealRealtimeData(dealId);
  const [healthScore, setHealthScore] = useState(75);
  const [alerts, setAlerts] = useState<Array<{ type: 'warning' | 'error' | 'info'; message: string }>>([]);

  useEffect(() => {
    // Calculate health score based on recent activity
    const recentActivityCount = recentUpdates.length;
    const baseScore = 50;
    const activityBonus = Math.min(recentActivityCount * 10, 40);
    const negotiationBonus = isActiveNegotiation ? 10 : 0;
    
    const newScore = Math.min(baseScore + activityBonus + negotiationBonus, 100);
    setHealthScore(newScore);

    // Generate alerts based on deal status
    const newAlerts = [];
    
    if (recentActivityCount === 0) {
      newAlerts.push({
        type: 'warning' as const,
        message: 'No recent activity on this deal'
      });
    }
    
    if (isActiveNegotiation) {
      newAlerts.push({
        type: 'info' as const,
        message: 'Deal is in active negotiation'
      });
    }
    
    if (newScore < 40) {
      newAlerts.push({
        type: 'error' as const,
        message: 'Deal health is critical - immediate attention needed'
      });
    }
    
    setAlerts(newAlerts);
  }, [recentUpdates, isActiveNegotiation]);

  const getHealthColor = () => {
    if (healthScore >= 70) return 'text-green-600 bg-green-50 border-green-200';
    if (healthScore >= 40) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getHealthIcon = () => {
    if (healthScore >= 70) return CheckCircle;
    if (healthScore >= 40) return AlertTriangle;
    return AlertTriangle;
  };

  const HealthIcon = getHealthIcon();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Activity className="h-5 w-5" />
          Deal Health Monitor
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Health Score */}
        <div className={`p-4 border rounded-lg ${getHealthColor()}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <HealthIcon className="h-5 w-5" />
              <span className="font-medium">Health Score</span>
            </div>
            
            <motion.div
              key={healthScore}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-2xl font-bold"
            >
              {healthScore}%
            </motion.div>
          </div>
          
          <div className="w-full bg-white/50 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${healthScore}%` }}
              transition={{ duration: 0.8 }}
              className={`h-2 rounded-full ${
                healthScore >= 70 ? 'bg-green-500' :
                healthScore >= 40 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
            />
          </div>
        </div>

        {/* Alerts */}
        <AnimatePresence>
          {alerts.map((alert, index) => (
            <motion.div
              key={`${alert.message}-${index}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className={`p-3 border rounded-lg ${
                alert.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' :
                alert.type === 'warning' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
                'bg-blue-50 border-blue-200 text-blue-700'
              }`}
            >
              <div className="flex items-center gap-2">
                {alert.type === 'error' ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : alert.type === 'warning' ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                <span className="text-sm font-medium">{alert.message}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Quick Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-lg font-bold">{recentUpdates.length}</div>
            <div className="text-xs text-muted-foreground">Recent Updates</div>
          </div>
          
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-lg font-bold">
              {isActiveNegotiation ? 'Active' : 'Stable'}
            </div>
            <div className="text-xs text-muted-foreground">Status</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
