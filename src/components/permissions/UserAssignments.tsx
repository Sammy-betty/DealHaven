// User assignment component for managing role assignments

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search,
  Users,
  UserPlus,
  Calendar,
  Crown,
  Shield,
  AlertTriangle,
  Clock,
  Filter,
} from 'lucide-react';
import { Role, RoleAssignment } from '@/lib/permissions/rbac-system';
import { useRoles, useRoleAssignments } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  status: 'active' | 'inactive' | 'pending';
  last_login?: string;
}

interface UserAssignmentFormData {
  userId: string;
  roleIds: string[];
  expiresAt?: string;
}

const defaultFormData: UserAssignmentFormData = {
  userId: '',
  roleIds: [],
  expiresAt: undefined,
};

// Mock users data - in real app this would come from API
const mockUsers: User[] = [
  {
    id: '1',
    name: 'John Smith',
    email: 'john.smith@example.com',
    avatar: '',
    status: 'active',
    last_login: '2024-01-15T10:30:00Z',
  },
  {
    id: '2',
    name: 'Sarah Johnson',
    email: 'sarah.johnson@example.com',
    avatar: '',
    status: 'active',
    last_login: '2024-01-14T15:45:00Z',
  },
  {
    id: '3',
    name: 'Mike Wilson',
    email: 'mike.wilson@example.com',
    avatar: '',
    status: 'inactive',
    last_login: '2024-01-10T09:15:00Z',
  },
  {
    id: '4',
    name: 'Emily Davis',
    email: 'emily.davis@example.com',
    avatar: '',
    status: 'pending',
  },
];

export const UserAssignments: React.FC = () => {
  const { user } = useAuth();
  const { roles, loading: rolesLoading } = useRoles(user?.id || '');
  const { assignments, loading: assignmentsLoading, assignRole, removeRole, bulkAssignRole } = useRoleAssignments();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'pending'>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [formData, setFormData] = useState<UserAssignmentFormData>(defaultFormData);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('');

  // Filter users
  const filteredUsers = mockUsers.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
    
    let matchesRole = true;
    if (roleFilter !== 'all') {
      const userAssignments = assignments.filter(a => a.user_id === user.id);
      matchesRole = userAssignments.some(a => a.role_id === roleFilter);
    }
    
    return matchesSearch && matchesStatus && matchesRole;
  });

  const getUserRoles = (userId: string): Role[] => {
    const userAssignments = assignments.filter(a => a.user_id === userId && a.is_active);
    return userAssignments
      .map(assignment => roles.find(role => role.id === assignment.role_id))
      .filter(Boolean) as Role[];
  };

  const handleAssignRole = async () => {
    if (!formData.userId || formData.roleIds.length === 0) {
      toast({
        title: 'Validation Error',
        description: 'Please select a user and at least one role',
        variant: 'destructive',
      });
      return;
    }

    // Assign each selected role
    const results = await Promise.all(
      formData.roleIds.map(roleId => assignRole(roleId, formData.expiresAt))
    );

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    if (successful > 0) {
      toast({
        title: 'Success',
        description: `${successful} role(s) assigned successfully${failed > 0 ? `, ${failed} failed` : ''}`,
      });
    }

    if (failed === results.length) {
      toast({
        title: 'Error',
        description: 'Failed to assign roles',
        variant: 'destructive',
      });
    }

    setDialogOpen(false);
    setFormData(defaultFormData);
  };

  const handleRemoveRole = async (userId: string, roleId: string) => {
    const result = await removeRole(roleId);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: 'Role removed successfully',
      });
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to remove role',
        variant: 'destructive',
      });
    }
  };

  const handleBulkAssign = async () => {
    if (selectedUsers.length === 0 || !selectedRole) {
      toast({
        title: 'Validation Error',
        description: 'Please select users and a role',
        variant: 'destructive',
      });
      return;
    }

    const result = await bulkAssignRole(selectedUsers, selectedRole);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: `Role assigned to ${result.successful} user(s)`,
      });
    } else {
      toast({
        title: 'Partial Success',
        description: `${result.successful} successful, ${result.failed} failed`,
        variant: 'destructive',
      });
    }

    setBulkDialogOpen(false);
    setSelectedUsers([]);
    setSelectedRole('');
  };

  const getStatusColor = (status: User['status']) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-500';
      case 'pending': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: User['status']) => {
    switch (status) {
      case 'active': return 'Active';
      case 'inactive': return 'Inactive';
      case 'pending': return 'Pending';
      default: return 'Unknown';
    }
  };

  if (rolesLoading || assignmentsLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">User Assignments</h2>
          <p className="text-sm text-muted-foreground">
            Manage role assignments for users in your organization
          </p>
        </div>
        
        <div className="flex gap-2">
          {selectedUsers.length > 0 && (
            <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Bulk Assign ({selectedUsers.length})
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Bulk Assign Role</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={selectedRole} onValueChange={setSelectedRole}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2 h-2 rounded-full" 
                                style={{ backgroundColor: role.color }}
                              />
                              {role.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Selected Users ({selectedUsers.length})</Label>
                    <div className="max-h-32 overflow-y-auto border rounded p-2">
                      {selectedUsers.map(userId => {
                        const user = mockUsers.find(u => u.id === userId);
                        return user ? (
                          <div key={userId} className="text-sm py-1">
                            {user.name} ({user.email})
                          </div>
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleBulkAssign}>
                    Assign Role
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Assign Role
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Assign Role to User</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>User</Label>
                  <Select value={formData.userId} onValueChange={(value) => setFormData(prev => ({ ...prev, userId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a user" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockUsers.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={user.avatar} />
                              <AvatarFallback className="text-xs">
                                {user.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{user.name}</div>
                              <div className="text-xs text-muted-foreground">{user.email}</div>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Roles</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2">
                    {roles.map((role) => (
                      <div key={role.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={role.id}
                          checked={formData.roleIds.includes(role.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setFormData(prev => ({
                                ...prev,
                                roleIds: [...prev.roleIds, role.id]
                              }));
                            } else {
                              setFormData(prev => ({
                                ...prev,
                                roleIds: prev.roleIds.filter(id => id !== role.id)
                              }));
                            }
                          }}
                        />
                        <label htmlFor={role.id} className="flex items-center gap-2 cursor-pointer">
                          <div 
                            className="w-2 h-2 rounded-full" 
                            style={{ backgroundColor: role.color }}
                          />
                          <span className="text-sm">{role.name}</span>
                          {role.is_system && (
                            <Badge variant="secondary" className="text-xs">
                              <Crown className="h-3 w-3 mr-1" />
                              System
                            </Badge>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expires-at">Expires At (Optional)</Label>
                  <Input
                    id="expires-at"
                    type="datetime-local"
                    value={formData.expiresAt || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, expiresAt: e.target.value || undefined }))}
                  />
                </div>
              </div>
              
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAssignRole}>
                  Assign Role(s)
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as any)}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
        
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            {roles.map((role) => (
              <SelectItem key={role.id} value={role.id}>
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: role.color }}
                  />
                  {role.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Users List */}
      <div className="space-y-4">
        {filteredUsers.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No users found</h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery ? 'Try adjusting your search or filters' : 'No users match the current filters'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredUsers.map((user) => {
            const userRoles = getUserRoles(user.id);
            
            return (
              <Card key={user.id} className="group hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={selectedUsers.includes(user.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedUsers(prev => [...prev, user.id]);
                          } else {
                            setSelectedUsers(prev => prev.filter(id => id !== user.id));
                          }
                        }}
                      />
                      
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback>
                          {user.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{user.name}</h3>
                          <div className={cn('w-2 h-2 rounded-full', getStatusColor(user.status))} />
                          <Badge variant="outline" className="text-xs">
                            {getStatusText(user.status)}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        {user.last_login && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <Clock className="h-3 w-3" />
                            Last login: {new Date(user.last_login).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="flex flex-wrap gap-1 justify-end mb-1">
                          {userRoles.length > 0 ? (
                            userRoles.slice(0, 2).map((role) => (
                              <Badge key={role.id} variant="outline" className="text-xs">
                                <div 
                                  className="w-2 h-2 rounded-full mr-1" 
                                  style={{ backgroundColor: role.color }}
                                />
                                {role.name}
                              </Badge>
                            ))
                          ) : (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                              No roles
                            </Badge>
                          )}
                          {userRoles.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{userRoles.length - 2} more
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {userRoles.length} role(s) assigned
                        </p>
                      </div>
                      
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setFormData({ ...defaultFormData, userId: user.id });
                            setDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};
