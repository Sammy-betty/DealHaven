// Individual notification card component

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { 
  Bell, 
  Mail, 
  Smartphone, 
  MessageSquare, 
  CheckCircle2, 
  Circle,
  AlertTriangle,
  Info,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { NotificationInstance, NotificationChannel, NotificationPriority } from '@/lib/notifications/notification-system';
import { cn } from '@/lib/utils';

interface NotificationCardProps {
  notification: NotificationInstance;
  onMarkAsRead?: (id: string) => void;
  onMarkAsUnread?: (id: string) => void;
  onClick?: (notification: NotificationInstance) => void;
  compact?: boolean;
}

const channelIcons: Record<NotificationChannel, React.ElementType> = {
  in_app: Bell,
  email: Mail,
  push: Smartphone,
  sms: MessageSquare,
};

const priorityColors: Record<NotificationPriority, string> = {
  low: 'text-muted-foreground',
  normal: 'text-blue-600',
  high: 'text-orange-600',
  urgent: 'text-red-600',
};

const priorityIcons: Record<NotificationPriority, React.ElementType> = {
  low: Info,
  normal: Bell,
  high: AlertTriangle,
  urgent: AlertCircle,
};

const categoryColors: Record<string, string> = {
  deal_update: 'bg-green-100 text-green-800',
  client_activity: 'bg-blue-100 text-blue-800',
  task_reminder: 'bg-yellow-100 text-yellow-800',
  system_alert: 'bg-red-100 text-red-800',
  property_update: 'bg-purple-100 text-purple-800',
  message: 'bg-indigo-100 text-indigo-800',
  appointment: 'bg-orange-100 text-orange-800',
};

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onMarkAsRead,
  onMarkAsUnread,
  onClick,
  compact = false,
}) => {
  const ChannelIcon = channelIcons[notification.channel];
  const PriorityIcon = priorityIcons[notification.priority];
  
  const handleMarkAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (notification.read) {
      onMarkAsUnread?.(notification.id);
    } else {
      onMarkAsRead?.(notification.id);
    }
  };

  const handleClick = () => {
    onClick?.(notification);
    if (!notification.read) {
      onMarkAsRead?.(notification.id);
    }
  };

  if (compact) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 p-3 hover:bg-muted/50 cursor-pointer border-l-4 transition-colors',
          notification.read ? 'border-l-transparent' : 'border-l-primary bg-muted/20'
        )}
        onClick={handleClick}
      >
        <div className="flex-shrink-0">
          {notification.read ? (
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          ) : (
            <Circle className="h-4 w-4 text-primary" />
          )}
        </div>
        
        <div className="flex-shrink-0">
          <PriorityIcon className={cn('h-4 w-4', priorityColors[notification.priority])} />
        </div>
        
        <div className="min-w-0 flex-1">
          <p className={cn(
            'text-sm truncate',
            notification.read ? 'text-muted-foreground' : 'text-foreground font-medium'
          )}>
            {notification.title}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {notification.content}
          </p>
        </div>
        
        <div className="flex-shrink-0 flex items-center gap-2">
          <ChannelIcon className="h-3 w-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
          </span>
        </div>
      </div>
    );
  }

  return (
    <Card 
      className={cn(
        'cursor-pointer transition-all hover:shadow-md',
        !notification.read && 'ring-2 ring-primary/20 bg-primary/5'
      )}
      onClick={handleClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Read status indicator */}
          <div className="flex-shrink-0 mt-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={handleMarkAsRead}
            >
              {notification.read ? (
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Circle className="h-4 w-4 text-primary" />
              )}
            </Button>
          </div>

          {/* Notification content */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className={cn(
                'text-sm font-medium leading-none',
                notification.read ? 'text-muted-foreground' : 'text-foreground'
              )}>
                {notification.title}
              </h4>
              
              <div className="flex items-center gap-2 flex-shrink-0">
                <PriorityIcon className={cn('h-4 w-4', priorityColors[notification.priority])} />
                <ChannelIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <p className={cn(
              'text-sm mb-3',
              notification.read ? 'text-muted-foreground' : 'text-foreground/90'
            )}>
              {notification.content}
            </p>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge 
                  variant="secondary" 
                  className={cn('text-xs', categoryColors[notification.category] || 'bg-gray-100 text-gray-800')}
                >
                  {notification.category.replace('_', ' ')}
                </Badge>
                
                {notification.priority === 'urgent' && (
                  <Badge variant="destructive" className="text-xs">
                    <Zap className="h-3 w-3 mr-1" />
                    Urgent
                  </Badge>
                )}
              </div>

              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
              </span>
            </div>

            {/* Additional metadata */}
            {notification.data && Object.keys(notification.data).length > 0 && (
              <div className="mt-3 pt-3 border-t border-border/50">
                <div className="flex flex-wrap gap-2">
                  {Object.entries(notification.data).slice(0, 3).map(([key, value]) => (
                    <span key={key} className="text-xs text-muted-foreground">
                      <span className="font-medium">{key}:</span> {String(value)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
