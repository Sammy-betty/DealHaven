import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BrandActivity, useBrand } from "@/hooks/useBrand";
import {
  Clock,
  Search,
  Filter,
  Palette,
  Users,
  Route,
  FileText,
  Edit,
  Plus,
  Trash2,
  Share2,
  Download,
  Upload,
  Eye,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  MoreHorizontal,
  Calendar,
  TrendingUp,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface BrandActivityFeedProps {
  className?: string;
  maxItems?: number;
  showFilters?: boolean;
}

export function BrandActivityFeed({ 
  className, 
  maxItems = 50,
  showFilters = true 
}: BrandActivityFeedProps) {
  const {
    filteredActivities,
    filters,
    updateFilters,
    loading,
  } = useBrand();

  const [localSearch, setLocalSearch] = useState("");
  const [localTypeFilter, setLocalTypeFilter] = useState("all");

  const getActivityIcon = (activity: BrandActivity) => {
    switch (activity.action) {
      case 'created': return Plus;
      case 'updated': return Edit;
      case 'deleted': return Trash2;
      case 'shared': return Share2;
      case 'exported': return Download;
      case 'imported': return Upload;
      case 'approved': return CheckCircle;
      case 'archived': return RefreshCw;
      default: return Edit;
    }
  };

  const getResourceIcon = (resourceType: BrandActivity['resource_type']) => {
    switch (resourceType) {
      case 'guideline': return Palette;
      case 'persona': return Users;
      case 'journey': return Route;
      case 'asset': return FileText;
      default: return FileText;
    }
  };

  const getActivityColor = (action: BrandActivity['action']) => {
    switch (action) {
      case 'created': return 'text-green-600 bg-green-100';
      case 'updated': return 'text-blue-600 bg-blue-100';
      case 'deleted': return 'text-red-600 bg-red-100';
      case 'shared': return 'text-purple-600 bg-purple-100';
      case 'exported': return 'text-orange-600 bg-orange-100';
      case 'imported': return 'text-cyan-600 bg-cyan-100';
      case 'approved': return 'text-green-600 bg-green-100';
      case 'archived': return 'text-gray-600 bg-gray-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  const getResourceTypeColor = (resourceType: BrandActivity['resource_type']) => {
    switch (resourceType) {
      case 'guideline': return 'text-blue-700 bg-blue-100';
      case 'persona': return 'text-green-700 bg-green-100';
      case 'journey': return 'text-purple-700 bg-purple-100';
      case 'asset': return 'text-orange-700 bg-orange-100';
      default: return 'text-gray-700 bg-gray-100';
    }
  };

  const getActionDescription = (activity: BrandActivity) => {
    const actions: Record<string, string> = {
      'created': 'created',
      'updated': 'updated',
      'deleted': 'deleted',
      'shared': 'shared',
      'exported': 'exported',
      'imported': 'imported',
      'approved': 'approved',
      'archived': 'archived',
    };
    
    return actions[activity.action] || activity.action;
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
  };

  // Filter activities based on local filters
  const displayActivities = filteredActivities
    .filter(activity => {
      if (localSearch && !activity.resource_name.toLowerCase().includes(localSearch.toLowerCase()) && 
          !activity.actor_name.toLowerCase().includes(localSearch.toLowerCase())) {
        return false;
      }
      if (localTypeFilter !== "all" && activity.resource_type !== localTypeFilter) {
        return false;
      }
      return true;
    })
    .slice(0, maxItems);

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
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Track all changes and updates to your brand assets
              </p>
            </div>

            {showFilters && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View All
                </Button>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {showFilters && (
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search activities..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select
                value={localTypeFilter}
                onValueChange={setLocalTypeFilter}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="guideline">Guidelines</SelectItem>
                  <SelectItem value="persona">Personas</SelectItem>
                  <SelectItem value="journey">Journeys</SelectItem>
                  <SelectItem value="asset">Assets</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Activity Timeline */}
          {displayActivities.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-8"
            >
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No activity found
              </h3>
              <p className="text-muted-foreground">
                {localSearch || localTypeFilter !== "all"
                  ? 'Try adjusting your filters to see activity.'
                  : 'Activity will appear here as you work with brand assets.'
                }
              </p>
            </motion.div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-4">
                <AnimatePresence>
                  {displayActivities.map((activity, index) => {
                    const ActivityIcon = getActivityIcon(activity);
                    const ResourceIcon = getResourceIcon(activity.resource_type);
                    
                    return (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        {/* Avatar */}
                        <Avatar className="h-10 w-10 flex-shrink-0">
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-sm">
                            {getInitials(activity.actor_name)}
                          </AvatarFallback>
                        </Avatar>

                        {/* Activity Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 mb-2">
                            {/* Action Icon */}
                            <div className={`p-1 rounded-full ${getActivityColor(activity.action)}`}>
                              <ActivityIcon className="h-3 w-3" />
                            </div>

                            {/* Resource Type Icon */}
                            <div className={`p-1 rounded-full ${getResourceTypeColor(activity.resource_type)}`}>
                              <ResourceIcon className="h-3 w-3" />
                            </div>

                            {/* Activity Description */}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm">
                                <span className="font-medium">{activity.actor_name}</span>
                                {' '}
                                <span className="text-muted-foreground">
                                  {getActionDescription(activity)}
                                </span>
                                {' '}
                                <span className="font-medium">{activity.resource_name}</span>
                              </p>
                              
                              {/* Activity Details */}
                              {activity.details && Object.keys(activity.details).length > 0 && (
                                <div className="mt-1">
                                  {Object.entries(activity.details).map(([key, value]) => (
                                    <div key={key} className="text-xs text-muted-foreground">
                                      {key.replace('_', ' ')}: {String(value)}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Timestamp */}
                            <div className="flex flex-col items-end text-xs text-muted-foreground">
                              <span>{formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}</span>
                              <span>{format(new Date(activity.timestamp), 'MMM d, HH:mm')}</span>
                            </div>
                          </div>

                          {/* Resource Type Badge */}
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={`text-xs ${getResourceTypeColor(activity.resource_type)}`}
                            >
                              {activity.resource_type}
                            </Badge>
                            
                            <Badge
                              variant="outline"
                              className={`text-xs ${getActivityColor(activity.action)}`}
                            >
                              {activity.action}
                            </Badge>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </ScrollArea>
          )}

          {/* Show More Button */}
          {filteredActivities.length > maxItems && (
            <div className="text-center mt-4">
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4 mr-2" />
                Load More Activities
              </Button>
            </div>
          )}

          {/* Activity Summary */}
          {displayActivities.length > 0 && (
            <div className="mt-6 pt-4 border-t">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-lg font-bold text-blue-600"
                  >
                    {displayActivities.filter(a => a.action === 'created').length}
                  </motion.div>
                  <div className="text-xs text-muted-foreground">Created</div>
                </div>
                
                <div>
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="text-lg font-bold text-green-600"
                  >
                    {displayActivities.filter(a => a.action === 'updated').length}
                  </motion.div>
                  <div className="text-xs text-muted-foreground">Updated</div>
                </div>
                
                <div>
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="text-lg font-bold text-purple-600"
                  >
                    {displayActivities.filter(a => a.action === 'shared').length}
                  </motion.div>
                  <div className="text-xs text-muted-foreground">Shared</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Quick Actions Component for Overview
export function BrandQuickActions({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className={className}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2"
            size="sm"
          >
            <Palette className="h-4 w-4" />
            Create Brand Guidelines
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2"
            size="sm"
          >
            <Users className="h-4 w-4" />
            Add User Persona
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2"
            size="sm"
          >
            <Route className="h-4 w-4" />
            Map User Journey
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2"
            size="sm"
          >
            <Upload className="h-4 w-4" />
            Upload Brand Asset
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2"
            size="sm"
          >
            <Share2 className="h-4 w-4" />
            Share Guidelines
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2"
            size="sm"
          >
            <Download className="h-4 w-4" />
            Export Assets
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
