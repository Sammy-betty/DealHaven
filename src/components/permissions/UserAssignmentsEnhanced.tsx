import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RoleAssignment, usePermissionsEnhanced } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  Search,
  Filter,
  Plus,
  MoreVertical,
  UserCheck,
  UserX,
  Edit,
  Mail,
  Phone,
  Calendar,
  Shield,
  Crown,
  Activity,
  Settings,
  CheckCircle,
  AlertTriangle,
  Clock,
  Circle,
  UserPlus,
  Download,
  Upload,
  RefreshCw,
  Eye,
  Ban,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface UserAssignmentsEnhancedProps {
  className?: string;
}

export function UserAssignmentsEnhanced({ className }: UserAssignmentsEnhancedProps) {
  const {
    filteredAssignments,
    roles,
    stats,
    filters,
    updateFilters,
    assignRole,
    unassignRole,
    loading,
  } = usePermissionsEnhanced();

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isBulkAssignModalOpen, setIsBulkAssignModalOpen] = useState(false);
  const [selectedRoleForAssign, setSelectedRoleForAssign] = useState<string>("");
  const [selectedAssignment, setSelectedAssignment] = useState<RoleAssignment | null>(null);

  const { toast } = useToast();

  const handleAssignRole = async (userId: string, roleId: string) => {
    try {
      await assignRole(userId, roleId);
      const role = roles.find(r => r.id === roleId);
      
      toast({
        title: "Role Assigned",
        description: `User has been assigned the ${role?.name} role.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to assign role.",
        variant: "destructive",
      });
    }
  };

  const handleUnassignRole = async (userId: string) => {
    try {
      await unassignRole(userId);
      
      toast({
        title: "Role Unassigned",
        description: "User role has been removed.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to unassign role.",
        variant: "destructive",
      });
    }
  };

  const handleBulkAssign = async () => {
    if (!selectedRoleForAssign || selectedUsers.length === 0) return;

    try {
      await Promise.all(
        selectedUsers.map(userId => assignRole(userId, selectedRoleForAssign))
      );

      const role = roles.find(r => r.id === selectedRoleForAssign);
      
      toast({
        title: "Bulk Assignment Complete",
        description: `${selectedUsers.length} users assigned to ${role?.name}.`,
      });

      setIsBulkAssignModalOpen(false);
      setSelectedUsers([]);
      setSelectedRoleForAssign("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to complete bulk assignment.",
        variant: "destructive",
      });
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAllUsers = () => {
    const allUserIds = filteredAssignments.map(a => a.user_id);
    setSelectedUsers(selectedUsers.length === allUserIds.length ? [] : allUserIds);
  };

  const getRoleIcon = (roleName: string) => {
    if (roleName.toLowerCase().includes('admin')) return Crown;
    if (roleName.toLowerCase().includes('manager') || roleName.toLowerCase().includes('leader')) return Users;
    if (roleName.toLowerCase().includes('sales')) return Activity;
    if (roleName.toLowerCase().includes('support')) return Shield;
    return UserCheck;
  };

  const getRoleColor = (roleName: string) => {
    if (roleName.toLowerCase().includes('admin')) return 'bg-purple-100 text-purple-700 border-purple-200';
    if (roleName.toLowerCase().includes('manager') || roleName.toLowerCase().includes('leader')) return 'bg-blue-100 text-blue-700 border-blue-200';
    if (roleName.toLowerCase().includes('sales')) return 'bg-green-100 text-green-700 border-green-200';
    if (roleName.toLowerCase().includes('support')) return 'bg-orange-100 text-orange-700 border-orange-200';
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const getStatusIcon = (status: RoleAssignment['status']) => {
    switch (status) {
      case 'active': return CheckCircle;
      case 'inactive': return Ban;
      case 'pending': return Clock;
      default: return Circle;
    }
  };

  const getStatusColor = (status: RoleAssignment['status']) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'inactive': return 'text-red-600 bg-red-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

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
                  <Users className="h-5 w-5" />
                  User Assignments
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage role assignments for team members
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Dialog open={isAssignModalOpen} onOpenChange={setIsAssignModalOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4" />
                      Assign Role
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Assign Role to User</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Select User</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a user" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user-1">Sarah Johnson</SelectItem>
                            <SelectItem value="user-2">Mike Rodriguez</SelectItem>
                            <SelectItem value="user-3">Lisa Wang</SelectItem>
                            <SelectItem value="user-4">David Chen</SelectItem>
                            <SelectItem value="user-5">Emma Wilson</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Select Role</Label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a role" />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map(role => (
                              <SelectItem key={role.id} value={role.id}>
                                <div className="flex items-center gap-2">
                                  {(() => {
                                    const RoleIcon = getRoleIcon(role.name);
                                    return <RoleIcon className="h-4 w-4" />;
                                  })()}
                                  <span>{role.name}</span>
                                  <Badge variant="outline" className="text-xs">
                                    {role.permissions.length} permissions
                                  </Badge>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsAssignModalOpen(false)}>
                          Cancel
                        </Button>
                        <Button>
                          Assign Role
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                {selectedUsers.length > 0 && (
                  <Dialog open={isBulkAssignModalOpen} onOpenChange={setIsBulkAssignModalOpen}>
                    <DialogTrigger asChild>
                      <Button className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Bulk Assign ({selectedUsers.length})
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Bulk Assign Role</DialogTitle>
                      </DialogHeader>

                      <div className="space-y-4">
                        <div className="p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm text-blue-800">
                            You are about to assign a role to {selectedUsers.length} selected user{selectedUsers.length !== 1 ? 's' : ''}.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label>Select Role</Label>
                          <Select value={selectedRoleForAssign} onValueChange={setSelectedRoleForAssign}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a role" />
                            </SelectTrigger>
                            <SelectContent>
                              {roles.map(role => (
                                <SelectItem key={role.id} value={role.id}>
                                  <div className="flex items-center gap-2">
                                    {(() => {
                                      const RoleIcon = getRoleIcon(role.name);
                                      return <RoleIcon className="h-4 w-4" />;
                                    })()}
                                    <span>{role.name}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {role.permissions.length} permissions
                                    </Badge>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex justify-end gap-3">
                          <Button variant="outline" onClick={() => setIsBulkAssignModalOpen(false)}>
                            Cancel
                          </Button>
                          <Button 
                            onClick={handleBulkAssign}
                            disabled={!selectedRoleForAssign}
                          >
                            Assign to {selectedUsers.length} Users
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={filters.userSearch}
                  onChange={(e) => updateFilters({ userSearch: e.target.value })}
                  className="pl-10"
                />
              </div>

              <Select
                value={filters.assignmentStatus}
                onValueChange={(value) => updateFilters({ assignmentStatus: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bulk Actions Bar */}
            {selectedUsers.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ duration: 0.3 }}
                className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4"
              >
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selectedUsers.length === filteredAssignments.length}
                    indeterminate={selectedUsers.length > 0 && selectedUsers.length < filteredAssignments.length}
                    onCheckedChange={selectAllUsers}
                  />
                  <span className="text-sm font-medium">
                    {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsBulkAssignModalOpen(true)}
                  >
                    Bulk Assign
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedUsers([])}
                  >
                    Clear Selection
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                {filteredAssignments.length} assignment{filteredAssignments.length !== 1 ? 's' : ''} found
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{stats.active_users} active</Badge>
                <Badge variant="outline">{stats.total_assignments} total</Badge>
              </div>
            </div>

            {/* Assignments Table */}
            {filteredAssignments.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No assignments found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {filters.userSearch || filters.assignmentStatus !== "all"
                    ? 'Try adjusting your filters to find assignments.'
                    : 'Start by assigning roles to team members.'
                  }
                </p>
                {(!filters.userSearch && filters.assignmentStatus === "all") && (
                  <Button
                    onClick={() => setIsAssignModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <UserPlus className="h-4 w-4" />
                    Assign First Role
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {filteredAssignments.map((assignment, index) => {
                    const RoleIcon = getRoleIcon(assignment.role_name);
                    const StatusIcon = getStatusIcon(assignment.status);
                    const isSelected = selectedUsers.includes(assignment.user_id);
                    
                    return (
                      <motion.div
                        key={assignment.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3, delay: index * 0.02 }}
                        whileHover={{ scale: 1.01 }}
                        className={`p-4 border rounded-lg transition-all ${
                          isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleUserSelection(assignment.user_id)}
                          />

                          <div className="flex items-center gap-3 flex-1">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={assignment.user_avatar} />
                              <AvatarFallback>
                                {assignment.user_name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium">{assignment.user_name}</h4>
                                <div className={`p-1 rounded-full ${getStatusColor(assignment.status)}`}>
                                  <StatusIcon className="h-3 w-3" />
                                </div>
                              </div>
                              <p className="text-sm text-muted-foreground">{assignment.user_email}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className="flex items-center gap-2">
                                <div className={`p-1 rounded ${getRoleColor(assignment.role_name)}`}>
                                  <RoleIcon className="h-3 w-3" />
                                </div>
                                <span className="font-medium text-sm">{assignment.role_name}</span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Assigned {formatDistanceToNow(new Date(assignment.assigned_at), { addSuffix: true })}
                              </p>
                            </div>

                            <div className="text-right">
                              <Badge variant="outline" className={`text-xs ${getStatusColor(assignment.status)}`}>
                                {assignment.status}
                              </Badge>
                              {assignment.last_login && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Last login: {formatDistanceToNow(new Date(assignment.last_login), { addSuffix: true })}
                                </p>
                              )}
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Change Role
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Mail className="h-4 w-4 mr-2" />
                                  Send Email
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleUnassignRole(assignment.user_id)}
                                  className="text-red-600"
                                >
                                  <UserX className="h-4 w-4 mr-2" />
                                  Remove Role
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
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
    </TooltipProvider>
  );
}
