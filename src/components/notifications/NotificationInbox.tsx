import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { NotificationData } from "@/hooks/useNotificationsEnhanced";
import {
  Inbox,
  Search,
  Filter,
  MoreVertical,
  Mail,
  MailOpen,
  Archive,
  Trash2,
  ExternalLink,
  Bell,
  Clock,
  AlertTriangle,
  CheckCircle,
  X,
  ChevronDown,
  Eye,
  MessageSquare,
  Calendar,
  Users,
  Home,
  Zap,
  Settings,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface NotificationInboxProps {
  notifications: NotificationData[];
  totalCount: number;
  unreadCount: number;
  loading: boolean;
  filters: {
    search: string;
    status: "all" | "unread" | "read" | "archived";
    category: string;
    channel: string;
    priority: string;
  };
  onFiltersChange: (filters: any) => void;
  onMarkAsRead: (ids: string[]) => void;
  onMarkAllAsRead: () => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  className?: string;
}

const CATEGORY_ICONS = {
  deal_updates: Zap,
  client_activity: Users,
  task_reminders: Clock,
  system_alerts: Settings,
  property_updates: Home,
  messages: MessageSquare,
  appointments: Calendar,
};

const CATEGORY_COLORS = {
  deal_updates: "bg-blue-100 text-blue-800",
  client_activity: "bg-green-100 text-green-800",
  task_reminders: "bg-orange-100 text-orange-800",
  system_alerts: "bg-red-100 text-red-800",
  property_updates: "bg-purple-100 text-purple-800",
  messages: "bg-cyan-100 text-cyan-800",
  appointments: "bg-yellow-100 text-yellow-800",
};

const PRIORITY_COLORS = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-600",
  high: "bg-orange-100 text-orange-600",
  urgent: "bg-red-100 text-red-600",
};

const CHANNEL_ICONS = {
  in_app: Bell,
  email: Mail,
  push: Zap,
  sms: MessageSquare,
};

export function NotificationInbox({
  notifications,
  totalCount,
  unreadCount,
  loading,
  filters,
  onFiltersChange,
  onMarkAsRead,
  onMarkAllAsRead,
  onArchive,
  onDelete,
  className,
}: NotificationInboxProps) {
  const [selectedNotifications, setSelectedNotifications] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const { toast } = useToast();

  const handleSelectNotification = (id: string) => {
    setSelectedNotifications(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedNotifications.size === notifications.length) {
      setSelectedNotifications(new Set());
    } else {
      setSelectedNotifications(new Set(notifications.map(n => n.id)));
    }
  };

  const handleBulkAction = (action: "read" | "archive" | "delete") => {
    const ids = Array.from(selectedNotifications);
    
    switch (action) {
      case "read":
        onMarkAsRead(ids);
        break;
      case "archive":
        ids.forEach(id => onArchive(id));
        break;
      case "delete":
        ids.forEach(id => onDelete(id));
        break;
    }
    
    setSelectedNotifications(new Set());
    toast({
      title: `Bulk Action Complete`,
      description: `${ids.length} notification${ids.length !== 1 ? 's' : ''} ${action === 'read' ? 'marked as read' : action === 'archive' ? 'archived' : 'deleted'}`,
    });
  };

  const handleNotificationClick = (notification: NotificationData) => {
    if (!notification.read) {
      onMarkAsRead([notification.id]);
    }
    
    if (notification.action_url) {
      // In a real app, this would navigate to the URL
      toast({
        title: "Opening Related Item",
        description: `Navigating to ${notification.action_url}`,
      });
    }
  };

  const getCategoryIcon = (category: string) => {
    const Icon = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] || Bell;
    return Icon;
  };

  const getChannelIcon = (channel: string) => {
    const Icon = CHANNEL_ICONS[channel as keyof typeof CHANNEL_ICONS] || Bell;
    return Icon;
  };

  const formatNotificationTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return formatDistanceToNow(date, { addSuffix: true });
    } else {
      return format(date, 'MMM d, h:mm a');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Inbox className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle>Notification Inbox</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {totalCount} total • {unreadCount} unread
                  {selectedNotifications.size > 0 && ` • ${selectedNotifications.size} selected`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedNotifications.size > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      Bulk Actions
                      <ChevronDown className="h-4 w-4 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleBulkAction('read')}>
                      <MailOpen className="h-4 w-4 mr-2" />
                      Mark as Read
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkAction('archive')}>
                      <Archive className="h-4 w-4 mr-2" />
                      Archive
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkAction('delete')}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={onMarkAllAsRead}>
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Mark All Read
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4 mr-1" />
                Filters
              </Button>
            </div>
          </div>

          {/* Search and Filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 pt-4 border-t"
              >
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search notifications..."
                    value={filters.search}
                    onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
                    className="pl-10 pr-10"
                  />
                  {filters.search && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onFiltersChange({ ...filters, search: "" })}
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>

                {/* Filter Controls */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Select value={filters.status} onValueChange={(value) => onFiltersChange({ ...filters, status: value as any })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="unread">Unread</SelectItem>
                      <SelectItem value="read">Read</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filters.category} onValueChange={(value) => onFiltersChange({ ...filters, category: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="deal_updates">Deal Updates</SelectItem>
                      <SelectItem value="client_activity">Client Activity</SelectItem>
                      <SelectItem value="task_reminders">Task Reminders</SelectItem>
                      <SelectItem value="system_alerts">System Alerts</SelectItem>
                      <SelectItem value="property_updates">Property Updates</SelectItem>
                      <SelectItem value="messages">Messages</SelectItem>
                      <SelectItem value="appointments">Appointments</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filters.channel} onValueChange={(value) => onFiltersChange({ ...filters, channel: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Channel" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Channels</SelectItem>
                      <SelectItem value="in_app">In-App</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="push">Push</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filters.priority} onValueChange={(value) => onFiltersChange({ ...filters, priority: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            </div>
          ) : notifications.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center py-12"
            >
              <motion.div
                animate={{ 
                  y: [0, -10, 0],
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              </motion.div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                You're all caught up! 🎉
              </h3>
              <p className="text-muted-foreground">
                {Object.values(filters).some(f => f !== "all" && f !== "") 
                  ? "No notifications match your current filters."
                  : "No new notifications at the moment."}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-1">
              {/* Select All Header */}
              {notifications.length > 0 && (
                <div className="flex items-center gap-3 p-3 border-b bg-gray-50 rounded-t-lg">
                  <input
                    type="checkbox"
                    checked={selectedNotifications.size === notifications.length}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm font-medium">
                    {selectedNotifications.size === notifications.length ? 'Deselect All' : 'Select All'}
                  </span>
                </div>
              )}

              {/* Notifications List */}
              <AnimatePresence>
                {notifications.map((notification, index) => {
                  const CategoryIcon = getCategoryIcon(notification.category);
                  const ChannelIcon = getChannelIcon(notification.channel);
                  const isSelected = selectedNotifications.has(notification.id);
                  
                  return (
                    <motion.div
                      key={notification.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.2, delay: index * 0.02 }}
                      whileHover={{ 
                        backgroundColor: 'rgba(0, 0, 0, 0.02)',
                        scale: 1.005,
                      }}
                      className={`p-4 border rounded-lg transition-all duration-200 cursor-pointer ${
                        isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                      } ${!notification.read ? 'bg-blue-50/50' : ''}`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-3">
                        {/* Selection Checkbox */}
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleSelectNotification(notification.id);
                          }}
                          className="mt-1 rounded border-gray-300"
                        />

                        {/* Sender Avatar */}
                        <Avatar className="h-10 w-10 flex-shrink-0">
                          <AvatarImage src={notification.sender_avatar} />
                          <AvatarFallback className="bg-gray-100">
                            {notification.sender_name?.split(' ').map(n => n[0]).join('') || '?'}
                          </AvatarFallback>
                        </Avatar>

                        {/* Notification Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className={`font-medium ${!notification.read ? 'font-semibold' : ''}`}>
                                {notification.title}
                              </h4>
                              
                              <Badge variant="outline" className={CATEGORY_COLORS[notification.category]}>
                                <CategoryIcon className="h-3 w-3 mr-1" />
                                {notification.category.replace('_', ' ')}
                              </Badge>

                              <Badge variant="outline" className={PRIORITY_COLORS[notification.priority]}>
                                {notification.priority}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-2">
                              <ChannelIcon className="h-4 w-4 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">
                                {formatNotificationTime(notification.created_at)}
                              </span>
                            </div>
                          </div>

                          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                            {notification.message}
                          </p>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {notification.sender_name && (
                                <span className="text-xs text-muted-foreground">
                                  from {notification.sender_name}
                                </span>
                              )}
                              
                              {notification.related_module && (
                                <Badge variant="secondary" className="text-xs">
                                  {notification.related_module}
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {!notification.read && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              )}
                              
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {!notification.read && (
                                    <DropdownMenuItem onClick={(e) => {
                                      e.stopPropagation();
                                      onMarkAsRead([notification.id]);
                                    }}>
                                      <MailOpen className="h-4 w-4 mr-2" />
                                      Mark as Read
                                    </DropdownMenuItem>
                                  )}
                                  
                                  {notification.action_url && (
                                    <DropdownMenuItem onClick={(e) => {
                                      e.stopPropagation();
                                      // Navigate to URL
                                    }}>
                                      <ExternalLink className="h-4 w-4 mr-2" />
                                      View Details
                                    </DropdownMenuItem>
                                  )}
                                  
                                  <DropdownMenuItem onClick={(e) => {
                                    e.stopPropagation();
                                    onArchive(notification.id);
                                  }}>
                                    <Archive className="h-4 w-4 mr-2" />
                                    Archive
                                  </DropdownMenuItem>
                                  
                                  <DropdownMenuItem 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDelete(notification.id);
                                    }}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
