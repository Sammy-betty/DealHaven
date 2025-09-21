import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AuditLog, usePermissionsEnhanced } from "@/hooks/usePermissions";
import {
  History,
  Search,
  Filter,
  Download,
  Calendar,
  User,
  Shield,
  Plus,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Settings,
  Crown,
  FileText,
  RefreshCw,
  Clock,
  ChevronRight,
  Eye,
  AlertTriangle,
  CheckCircle,
  Info,
  XCircle,
  Zap,
  Globe,
  Monitor,
  Smartphone,
} from "lucide-react";
import { formatDistanceToNow, format, subDays, subHours, subMinutes } from "date-fns";
import { cn } from "@/lib/utils";

interface AuditLogsEnhancedProps {
  className?: string;
}

export function AuditLogsEnhanced({ className }: AuditLogsEnhancedProps) {
  const { filteredAuditLogs, stats, filters, updateFilters, loading } = usePermissionsEnhanced();
  
  const [selectedTimeRange, setSelectedTimeRange] = useState("all");
  const [selectedActionType, setSelectedActionType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Filter logs by time range
  const filteredByTime = filteredAuditLogs.filter(log => {
    const logDate = new Date(log.timestamp);
    const now = new Date();
    
    switch (selectedTimeRange) {
      case "1hour":
        return logDate >= subHours(now, 1);
      case "24hours":
        return logDate >= subHours(now, 24);
      case "7days":
        return logDate >= subDays(now, 7);
      case "30days":
        return logDate >= subDays(now, 30);
      default:
        return true;
    }
  });

  // Further filter by action type and search
  const finalFilteredLogs = filteredByTime.filter(log => {
    const matchesAction = selectedActionType === "all" || log.action === selectedActionType;
    const matchesSearch = !searchQuery || 
      log.actor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesAction && matchesSearch;
  });

  const getActionIcon = (action: AuditLog['action']) => {
    switch (action) {
      case 'role_created': return Plus;
      case 'role_updated': return Edit;
      case 'role_deleted': return Trash2;
      case 'permission_granted': return CheckCircle;
      case 'permission_revoked': return XCircle;
      case 'user_assigned': return UserCheck;
      case 'user_unassigned': return UserX;
      case 'template_used': return Crown;
      case 'settings_changed': return Settings;
      default: return History;
    }
  };

  const getActionColor = (action: AuditLog['action']) => {
    switch (action) {
      case 'role_created':
      case 'permission_granted':
      case 'user_assigned':
      case 'template_used':
        return 'text-green-600 bg-green-100 border-green-200';
      case 'role_updated':
      case 'settings_changed':
        return 'text-blue-600 bg-blue-100 border-blue-200';
      case 'role_deleted':
      case 'permission_revoked':
      case 'user_unassigned':
        return 'text-red-600 bg-red-100 border-red-200';
      default:
        return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getSeverityLevel = (action: AuditLog['action']) => {
    switch (action) {
      case 'role_deleted':
      case 'permission_revoked':
      case 'user_unassigned':
        return 'high';
      case 'role_created':
      case 'user_assigned':
      case 'permission_granted':
        return 'medium';
      default:
        return 'low';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high': return AlertTriangle;
      case 'medium': return Info;
      default: return CheckCircle;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-600';
      case 'medium': return 'text-yellow-600';
      default: return 'text-green-600';
    }
  };

  const formatActionText = (log: AuditLog) => {
    const actionMap: Record<string, string> = {
      'role_created': 'created role',
      'role_updated': 'updated role',
      'role_deleted': 'deleted role',
      'permission_granted': 'granted permission',
      'permission_revoked': 'revoked permission',
      'user_assigned': 'assigned user to role',
      'user_unassigned': 'removed user from role',
      'template_used': 'used template',
      'settings_changed': 'changed settings',
    };

    return actionMap[log.action] || log.action.replace('_', ' ');
  };

  const getDeviceIcon = (userAgent?: string) => {
    if (!userAgent) return Monitor;
    
    if (userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone')) {
      return Smartphone;
    }
    
    return Monitor;
  };

  const openDetailsModal = (log: AuditLog) => {
    setSelectedLog(log);
    setIsDetailsModalOpen(true);
  };

  const exportLogs = () => {
    const csvContent = [
      ['Timestamp', 'Actor', 'Action', 'Target', 'Target Type', 'IP Address'].join(','),
      ...finalFilteredLogs.map(log => [
        format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss'),
        log.actor_name,
        formatActionText(log),
        log.target_name || '',
        log.target_type,
        log.ip_address || ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit_logs_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Group logs by date for timeline view
  const groupedLogs = finalFilteredLogs.reduce((groups, log) => {
    const date = format(new Date(log.timestamp), 'yyyy-MM-dd');
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(log);
    return groups;
  }, {} as Record<string, AuditLog[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <TooltipProvider>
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
                  <History className="h-5 w-5" />
                  Audit Logs
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Track all permission and role changes in your organization
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={exportLogs}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
                
                <Badge variant="outline" className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {finalFilteredLogs.length} events
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
                <SelectTrigger>
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Time Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="1hour">Last Hour</SelectItem>
                  <SelectItem value="24hours">Last 24 Hours</SelectItem>
                  <SelectItem value="7days">Last 7 Days</SelectItem>
                  <SelectItem value="30days">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedActionType} onValueChange={setSelectedActionType}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Action Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="role_created">Role Created</SelectItem>
                  <SelectItem value="role_updated">Role Updated</SelectItem>
                  <SelectItem value="role_deleted">Role Deleted</SelectItem>
                  <SelectItem value="user_assigned">User Assigned</SelectItem>
                  <SelectItem value="user_unassigned">User Unassigned</SelectItem>
                  <SelectItem value="permission_granted">Permission Granted</SelectItem>
                  <SelectItem value="permission_revoked">Permission Revoked</SelectItem>
                  <SelectItem value="template_used">Template Used</SelectItem>
                  <SelectItem value="settings_changed">Settings Changed</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex items-center justify-end">
                <span className="text-sm text-muted-foreground">
                  {finalFilteredLogs.length} of {filteredAuditLogs.length} events
                </span>
              </div>
            </div>

            {/* Timeline View */}
            {Object.keys(groupedLogs).length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <History className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No audit logs found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery || selectedTimeRange !== "all" || selectedActionType !== "all"
                    ? 'Try adjusting your filters to find audit logs.'
                    : 'Permission changes will appear here when they occur.'
                  }
                </p>
              </motion.div>
            ) : (
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-6">
                  {Object.entries(groupedLogs)
                    .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
                    .map(([date, logs]) => (
                      <motion.div
                        key={date}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <div className="sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 mb-4">
                          <div className="flex items-center gap-2 py-2">
                            <div className="h-px bg-border flex-1" />
                            <Badge variant="outline" className="px-3 py-1">
                              {format(new Date(date), 'EEEE, MMMM d, yyyy')}
                            </Badge>
                            <div className="h-px bg-border flex-1" />
                          </div>
                        </div>

                        <div className="relative">
                          {/* Timeline line */}
                          <div className="absolute left-6 top-0 bottom-0 w-px bg-border" />

                          <div className="space-y-4">
                            <AnimatePresence>
                              {logs.map((log, index) => {
                                const ActionIcon = getActionIcon(log.action);
                                const severity = getSeverityLevel(log.action);
                                const SeverityIcon = getSeverityIcon(severity);
                                const DeviceIcon = getDeviceIcon(log.user_agent);
                                
                                return (
                                  <motion.div
                                    key={log.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    transition={{ duration: 0.3, delay: index * 0.05 }}
                                    className="relative flex items-start gap-4 group"
                                  >
                                    {/* Timeline dot */}
                                    <div className={cn(
                                      "relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-4 border-background",
                                      getActionColor(log.action)
                                    )}>
                                      <ActionIcon className="h-5 w-5" />
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                      <motion.div
                                        whileHover={{ scale: 1.01 }}
                                        className="p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors cursor-pointer"
                                        onClick={() => openDetailsModal(log)}
                                      >
                                        <div className="flex items-start justify-between mb-2">
                                          <div className="flex items-center gap-2">
                                            <div className="flex items-center gap-2">
                                              <Avatar className="h-6 w-6">
                                                <AvatarFallback className="text-xs">
                                                  {log.actor_name.split(' ').map(n => n[0]).join('')}
                                                </AvatarFallback>
                                              </Avatar>
                                              <span className="font-medium text-sm">{log.actor_name}</span>
                                            </div>
                                            
                                            <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                            
                                            <span className="text-sm text-muted-foreground">
                                              {formatActionText(log)}
                                            </span>
                                            
                                            {log.target_name && (
                                              <>
                                                <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                                <span className="font-medium text-sm">{log.target_name}</span>
                                              </>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-2">
                                            <Tooltip>
                                              <TooltipTrigger>
                                                <SeverityIcon className={cn("h-4 w-4", getSeverityColor(severity))} />
                                              </TooltipTrigger>
                                              <TooltipContent>
                                                <p className="capitalize">{severity} impact</p>
                                              </TooltipContent>
                                            </Tooltip>
                                            
                                            <span className="text-xs text-muted-foreground">
                                              {format(new Date(log.timestamp), 'HH:mm:ss')}
                                            </span>
                                          </div>
                                        </div>

                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1">
                                              <Badge variant="outline" className="text-xs">
                                                {log.target_type}
                                              </Badge>
                                            </div>
                                            
                                            {log.ip_address && (
                                              <div className="flex items-center gap-1">
                                                <Globe className="h-3 w-3" />
                                                <span>{log.ip_address}</span>
                                              </div>
                                            )}
                                            
                                            <div className="flex items-center gap-1">
                                              <DeviceIcon className="h-3 w-3" />
                                              <span>Device</span>
                                            </div>
                                          </div>

                                          <div className="text-xs text-muted-foreground">
                                            {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                                          </div>
                                        </div>

                                        {/* Additional details preview */}
                                        {Object.keys(log.details).length > 0 && (
                                          <div className="mt-2 pt-2 border-t border-border/50">
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                              <FileText className="h-3 w-3" />
                                              <span>
                                                {Object.entries(log.details).slice(0, 2).map(([key, value]) => 
                                                  `${key}: ${value}`
                                                ).join(', ')}
                                              </span>
                                              {Object.keys(log.details).length > 2 && (
                                                <span>+ {Object.keys(log.details).length - 2} more</span>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </motion.div>
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </AnimatePresence>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Audit Log Details Modal */}
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Audit Log Details
              </DialogTitle>
            </DialogHeader>

            {selectedLog && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Actor</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {selectedLog.actor_name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{selectedLog.actor_name}</span>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium">Action</Label>
                    <div className="flex items-center gap-2 mt-1">
                      {(() => {
                        const ActionIcon = getActionIcon(selectedLog.action);
                        return <ActionIcon className="h-4 w-4" />;
                      })()}
                      <span className="text-sm">{formatActionText(selectedLog)}</span>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium">Target</Label>
                    <div className="mt-1">
                      <Badge variant="outline" className="text-xs">
                        {selectedLog.target_type}
                      </Badge>
                      {selectedLog.target_name && (
                        <span className="text-sm ml-2">{selectedLog.target_name}</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium">Timestamp</Label>
                    <p className="text-sm mt-1">
                      {format(new Date(selectedLog.timestamp), 'PPpp')}
                    </p>
                  </div>
                </div>

                {/* Technical Details */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Technical Details</Label>
                  <div className="grid grid-cols-1 gap-3 p-3 bg-gray-50 rounded-lg">
                    {selectedLog.ip_address && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">IP Address:</span>
                        <span className="text-sm font-mono">{selectedLog.ip_address}</span>
                      </div>
                    )}
                    
                    {selectedLog.user_agent && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">User Agent:</span>
                        <span className="text-xs font-mono max-w-xs truncate" title={selectedLog.user_agent}>
                          {selectedLog.user_agent}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Event ID:</span>
                      <span className="text-xs font-mono">{selectedLog.id}</span>
                    </div>
                  </div>
                </div>

                {/* Additional Details */}
                {Object.keys(selectedLog.details).length > 0 && (
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Additional Information</Label>
                    <div className="space-y-2">
                      {Object.entries(selectedLog.details).map(([key, value]) => (
                        <div key={key} className="flex justify-between p-2 bg-gray-50 rounded">
                          <span className="text-sm text-muted-foreground capitalize">
                            {key.replace('_', ' ')}:
                          </span>
                          <span className="text-sm font-medium">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setIsDetailsModalOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </motion.div>
    </TooltipProvider>
  );
}
