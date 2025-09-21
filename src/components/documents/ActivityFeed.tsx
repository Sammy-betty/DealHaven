import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DocumentActivity } from "@/hooks/useDocuments";
import {
  Activity,
  Search,
  Filter,
  FileText,
  Upload,
  CheckCircle,
  Archive,
  Share,
  Zap,
  Clock,
  User,
  Calendar,
  ExternalLink,
  X,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface ActivityFeedProps {
  activities: DocumentActivity[];
  className?: string;
}

const ACTIVITY_TYPES = [
  { value: 'created', label: 'Created', icon: FileText, color: 'text-blue-600' },
  { value: 'uploaded', label: 'Uploaded', icon: Upload, color: 'text-green-600' },
  { value: 'signed', label: 'Signed', icon: CheckCircle, color: 'text-emerald-600' },
  { value: 'archived', label: 'Archived', icon: Archive, color: 'text-gray-600' },
  { value: 'shared', label: 'Shared', icon: Share, color: 'text-purple-600' },
  { value: 'template_used', label: 'Template Used', icon: Zap, color: 'text-orange-600' },
];

const TIME_FILTERS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
];

export function ActivityFeed({ activities, className }: ActivityFeedProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Get unique users for filter
  const uniqueUsers = useMemo(() => {
    return Array.from(new Set(activities.map(a => a.user_name))).filter(Boolean);
  }, [activities]);

  // Filter activities
  const filteredActivities = useMemo(() => {
    return activities.filter(activity => {
      // Search filter
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase();
        if (!activity.document_name.toLowerCase().includes(searchLower) &&
            !activity.user_name.toLowerCase().includes(searchLower) &&
            !activity.details?.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      // Action filter
      if (selectedAction !== 'all' && activity.action !== selectedAction) {
        return false;
      }

      // User filter
      if (selectedUser !== 'all' && activity.user_name !== selectedUser) {
        return false;
      }

      // Time filter
      if (timeFilter !== 'all') {
        const activityDate = new Date(activity.timestamp);
        const now = new Date();
        
        switch (timeFilter) {
          case 'today':
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            if (activityDate < today) return false;
            break;
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            if (activityDate < weekAgo) return false;
            break;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            if (activityDate < monthAgo) return false;
            break;
        }
      }

      return true;
    });
  }, [activities, searchQuery, selectedAction, selectedUser, timeFilter]);

  const getActivityTypeInfo = (action: string) => {
    return ACTIVITY_TYPES.find(type => type.value === action) || {
      value: action,
      label: action.charAt(0).toUpperCase() + action.slice(1),
      icon: Activity,
      color: 'text-gray-600'
    };
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedAction('all');
    setSelectedUser('all');
    setTimeFilter('all');
  };

  const activeFilterCount = [
    searchQuery,
    selectedAction !== 'all' ? selectedAction : null,
    selectedUser !== 'all' ? selectedUser : null,
    timeFilter !== 'all' ? timeFilter : null,
  ].filter(Boolean).length;

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                <Filter className="h-3 w-3 mr-1" />
                {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''}
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4" />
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
                  placeholder="Search activities..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-10"
                />
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>

              {/* Filter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select value={selectedAction} onValueChange={setSelectedAction}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Actions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Actions</SelectItem>
                    {ACTIVITY_TYPES.map(type => {
                      const Icon = type.icon;
                      return (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {type.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>

                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Users" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    {uniqueUsers.map(user => (
                      <SelectItem key={user} value={user}>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          {user}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={timeFilter} onValueChange={setTimeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Time" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_FILTERS.map(filter => (
                      <SelectItem key={filter.value} value={filter.value}>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          {filter.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters */}
              {activeFilterCount > 0 && (
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    Clear all filters
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </CardHeader>

      <CardContent>
        {/* Activity List */}
        <div className="space-y-4 max-h-96 overflow-y-auto">
          <AnimatePresence mode="popLayout">
            {filteredActivities.map((activity, index) => {
              const typeInfo = getActivityTypeInfo(activity.action);
              const Icon = typeInfo.icon;

              return (
                <motion.div
                  key={activity.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2, delay: index * 0.05 }}
                  whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                  className="flex items-start gap-3 p-3 rounded-lg transition-colors duration-200"
                >
                  {/* Activity Icon */}
                  <div className={`p-2 rounded-full bg-gray-100 ${typeInfo.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>

                  {/* Activity Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-5">
                          <span className="font-semibold">{activity.user_name}</span>
                          {' '}
                          <span className="text-muted-foreground lowercase">
                            {activity.action.replace('_', ' ')}
                          </span>
                          {' '}
                          <button
                            className="font-medium text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                            onClick={() => {
                              // Navigate to document or open details
                              console.log('Navigate to document:', activity.document_id);
                            }}
                          >
                            {activity.document_name}
                          </button>
                        </p>

                        {activity.details && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {activity.details}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mt-2">
                          <Badge variant="outline" className={`text-xs ${typeInfo.color}`}>
                            <Icon className="h-3 w-3 mr-1" />
                            {typeInfo.label}
                          </Badge>
                          
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <time dateTime={activity.timestamp}>
                              {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                            </time>
                          </div>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => {
                            // Navigate to document
                            console.log('Navigate to document:', activity.document_id);
                          }}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Empty State */}
          {filteredActivities.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8"
            >
              <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-sm font-medium text-gray-900 mb-1">
                No activity found
              </h3>
              <p className="text-sm text-muted-foreground">
                {activeFilterCount > 0
                  ? 'Try adjusting your filters to see more activity.'
                  : 'Document activity will appear here as they happen.'}
              </p>
            </motion.div>
          )}
        </div>

        {/* Activity Summary */}
        {filteredActivities.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="text-xs text-muted-foreground text-center">
              Showing {filteredActivities.length} of {activities.length} activities
              {activeFilterCount > 0 && ' (filtered)'}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
