// Activity Feed Component
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ActivityItem } from '@/hooks/useDashboard';
import { 
  Search, 
  Filter, 
  X,
  Users,
  UserPlus,
  Handshake,
  Calendar,
  MessageCircle,
  CheckSquare,
  DollarSign,
  FileText,
  Activity,
  Clock,
  User
} from 'lucide-react';
import { format, isToday, isYesterday, formatDistanceToNow } from 'date-fns';

interface ActivityFeedProps {
  activities: ActivityItem[];
  onActivityClick?: (activity: ActivityItem) => void;
  searchFunction: (query: string) => ActivityItem[];
  filterFunction: (filter: string) => ActivityItem[];
  className?: string;
  maxHeight?: string;
}

const ACTIVITY_ICONS = {
  client: Users,
  lead: UserPlus,
  deal: Handshake,
  appointment: Calendar,
  message: MessageCircle,
  task: CheckSquare,
  commission: DollarSign,
  invoice: FileText,
};

const ACTIVITY_COLORS = {
  client: 'text-blue-600 bg-blue-50',
  lead: 'text-green-600 bg-green-50',
  deal: 'text-purple-600 bg-purple-50',
  appointment: 'text-orange-600 bg-orange-50',
  message: 'text-cyan-600 bg-cyan-50',
  task: 'text-yellow-600 bg-yellow-50',
  commission: 'text-emerald-600 bg-emerald-50',
  invoice: 'text-red-600 bg-red-50',
};

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Activities', icon: Activity },
  { value: 'client', label: 'Clients', icon: Users },
  { value: 'lead', label: 'Leads', icon: UserPlus },
  { value: 'deal', label: 'Deals', icon: Handshake },
  { value: 'appointment', label: 'Appointments', icon: Calendar },
  { value: 'message', label: 'Messages', icon: MessageCircle },
  { value: 'task', label: 'Tasks', icon: CheckSquare },
  { value: 'commission', label: 'Commissions', icon: DollarSign },
  { value: 'invoice', label: 'Invoices', icon: FileText },
];

export function ActivityFeed({ 
  activities, 
  onActivityClick,
  searchFunction,
  filterFunction,
  className = '',
  maxHeight = '600px'
}: ActivityFeedProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  // Apply filters and search
  const filteredActivities = useMemo(() => {
    let filtered = filterType === 'all' ? activities : filterFunction(filterType);
    
    if (searchQuery.trim()) {
      filtered = searchFunction(searchQuery);
      // Further filter by type if not 'all'
      if (filterType !== 'all') {
        filtered = filtered.filter(activity => activity.type === filterType);
      }
    }
    
    return filtered;
  }, [activities, filterType, searchQuery, filterFunction, searchFunction]);

  const handleActivityClick = (activity: ActivityItem) => {
    if (onActivityClick) {
      onActivityClick(activity);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setShowFilters(false);
  };

  const hasActiveFilters = searchQuery.trim() !== '' || filterType !== 'all';

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    
    if (isToday(date)) {
      return format(date, 'h:mm a');
    }
    
    if (isYesterday(date)) {
      return 'Yesterday';
    }
    
    const daysAgo = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (daysAgo < 7) {
      return format(date, 'EEE');
    }
    
    return format(date, 'MMM d');
  };

  const getActivityIcon = (type: ActivityItem['type']) => {
    const IconComponent = ACTIVITY_ICONS[type] || Activity;
    return <IconComponent className="h-4 w-4" />;
  };

  const getActivityColors = (type: ActivityItem['type']) => {
    return ACTIVITY_COLORS[type] || 'text-gray-600 bg-gray-50';
  };

  const getUserInitials = (userName: string) => {
    return userName
      .split(' ')
      .map(name => name.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search and Filter Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search activities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={`${showFilters ? 'bg-gray-100' : ''}`}
          >
            <Filter className="h-4 w-4" />
          </Button>
          
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Filter Options */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Filter by:</span>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[160px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FILTER_OPTIONS.map(option => {
                      const Icon = option.icon;
                      return (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {option.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Summary */}
        {(searchQuery || filterType !== 'all') && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{filteredActivities.length} activities found</span>
            {hasActiveFilters && (
              <Badge variant="outline" className="text-xs">
                Filtered
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Activity List */}
      <div 
        className="space-y-2 overflow-y-auto pr-2"
        style={{ maxHeight }}
      >
        <AnimatePresence>
          {filteredActivities.map((activity, index) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, delay: index * 0.02 }}
              whileHover={{ scale: 1.01, backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
              className={`p-3 rounded-lg border transition-all duration-200 ${
                onActivityClick ? 'cursor-pointer hover:shadow-sm' : ''
              }`}
              onClick={() => handleActivityClick(activity)}
            >
              <div className="flex items-start gap-3">
                {/* Activity Icon */}
                <div className={`p-2 rounded-lg ${getActivityColors(activity.type)}`}>
                  {getActivityIcon(activity.type)}
                </div>

                {/* Activity Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-medium text-gray-900 truncate">
                      {activity.title}
                    </h4>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(activity.timestamp)}
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                    {activity.description}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getActivityColors(activity.type)}`}
                      >
                        {activity.type}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src="" alt={activity.user} />
                        <AvatarFallback className="text-xs bg-gray-100">
                          {getUserInitials(activity.user)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground">
                        {activity.user}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Empty State */}
        {filteredActivities.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <Activity className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchQuery || filterType !== 'all' ? 'No activities found' : 'No recent activity'}
            </h3>
            <p className="text-muted-foreground max-w-sm">
              {searchQuery || filterType !== 'all'
                ? 'Try adjusting your search or filters to find what you\'re looking for.'
                : 'Activity will appear here as you work with clients, leads, and deals.'
              }
            </p>
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-4"
              >
                Clear Filters
              </Button>
            )}
          </motion.div>
        )}
      </div>

      {/* Activity Stats Footer */}
      {filteredActivities.length > 0 && (
        <div className="pt-3 border-t">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-gray-900">
                {filteredActivities.filter(a => isToday(new Date(a.timestamp))).length}
              </div>
              <div className="text-xs text-muted-foreground">Today</div>
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900">
                {filteredActivities.filter(a => {
                  const date = new Date(a.timestamp);
                  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                  return date >= weekAgo;
                }).length}
              </div>
              <div className="text-xs text-muted-foreground">This Week</div>
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900">
                {filteredActivities.length}
              </div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}





