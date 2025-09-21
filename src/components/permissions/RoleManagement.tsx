// Role management component for creating, editing, and managing roles

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Copy,
  Users,
  Shield,
  Settings,
  Search,
  Crown,
  AlertTriangle,
} from 'lucide-react';
import { Role, Permission } from '@/lib/permissions/rbac-system';
import { useRoles, usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PermissionMatrix } from './PermissionMatrix';

interface RoleFormData {
  name: string;
  description: string;
  color: string;
  permissions: Permission[];
}

const defaultRole: RoleFormData = {
  name: '',
  description: '',
  color: '#3b82f6',
  permissions: [],
};

const colorOptions = [
  { value: '#3b82f6', label: 'Blue', class: 'bg-blue-500' },
  { value: '#10b981', label: 'Green', class: 'bg-green-500' },
  { value: '#f59e0b', label: 'Yellow', class: 'bg-yellow-500' },
  { value: '#ef4444', label: 'Red', class: 'bg-red-500' },
  { value: '#8b5cf6', label: 'Purple', class: 'bg-purple-500' },
  { value: '#06b6d4', label: 'Cyan', class: 'bg-cyan-500' },
  { value: '#f97316', label: 'Orange', class: 'bg-orange-500' },
  { value: '#ec4899', label: 'Pink', class: 'bg-pink-500' },
];

export const RoleManagement: React.FC = () => {
  const { user } = useAuth();
  const { roles, loading, saving, createRole, updateRole, deleteRole } = useRoles(user?.id || '');
  const { permissions } = usePermissions();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState<RoleFormData>(defaultRole);
  const [dialogOpen, setDialogOpen] = useState(false);

  const filteredRoles = roles.filter(role =>
    role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    role.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateRole = () => {
    setEditingRole(null);
    setFormData(defaultRole);
    setDialogOpen(true);
  };

  const handleEditRole = (role: Role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description || '',
      color: role.color,
      permissions: role.permissions || [],
    });
    setDialogOpen(true);
  };

  const handleSaveRole = async () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Role name is required',
        variant: 'destructive',
      });
      return;
    }

    const result = editingRole
      ? await updateRole(editingRole.id, formData)
      : await createRole(formData);

    if (result.success) {
      toast({
        title: 'Success',
        description: `Role ${editingRole ? 'updated' : 'created'} successfully`,
      });
      setDialogOpen(false);
      setFormData(defaultRole);
      setEditingRole(null);
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to save role',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteRole = async (role: Role) => {
    if (role.is_system) {
      toast({
        title: 'Cannot Delete',
        description: 'System roles cannot be deleted',
        variant: 'destructive',
      });
      return;
    }

    const result = await deleteRole(role.id);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: 'Role deleted successfully',
      });
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to delete role',
        variant: 'destructive',
      });
    }
  };

  const handleDuplicateRole = (role: Role) => {
    setEditingRole(null);
    setFormData({
      name: `${role.name} (Copy)`,
      description: role.description || '',
      color: role.color,
      permissions: role.permissions || [],
    });
    setDialogOpen(true);
  };

  const handlePermissionsChange = (selectedPermissions: Permission[]) => {
    setFormData(prev => ({
      ...prev,
      permissions: selectedPermissions,
    }));
  };

  if (loading) {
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
          <h2 className="text-lg font-semibold">Role Management</h2>
          <p className="text-sm text-muted-foreground">
            Create and manage roles with specific permissions
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateRole} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Role
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingRole ? 'Edit Role' : 'Create New Role'}
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Role Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter role name"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Color</Label>
                  <div className="flex gap-2">
                    {colorOptions.map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        className={cn(
                          'w-8 h-8 rounded-full border-2 transition-all',
                          formData.color === color.value 
                            ? 'border-foreground scale-110' 
                            : 'border-border',
                          color.class
                        )}
                        onClick={() => setFormData(prev => ({ ...prev, color: color.value }))}
                        title={color.label}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the role and its responsibilities"
                  rows={3}
                />
              </div>

              {/* Permissions Matrix */}
              <div className="space-y-2">
                <Label>Permissions</Label>
                <div className="border rounded-lg p-4">
                  <PermissionMatrix
                    permissions={permissions}
                    selectedPermissions={formData.permissions}
                    onChange={handlePermissionsChange}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveRole} disabled={saving}>
                {saving ? 'Saving...' : editingRole ? 'Update Role' : 'Create Role'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search roles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRoles.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-6 text-center">
              <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No roles found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery ? 'Try adjusting your search' : 'Create your first role to get started'}
              </p>
              {!searchQuery && (
                <Button onClick={handleCreateRole} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Role
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredRoles.map((role) => (
            <Card key={role.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: role.color }}
                      />
                      <CardTitle className="text-base">{role.name}</CardTitle>
                      {role.is_system && (
                        <Badge variant="secondary" className="text-xs">
                          <Crown className="h-3 w-3 mr-1" />
                          System
                        </Badge>
                      )}
                      {role.is_default && (
                        <Badge variant="outline" className="text-xs">
                          Default
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {role.description || 'No description'}
                    </p>
                  </div>
                  
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditRole(role)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicateRole(role)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    
                    {!role.is_system && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRole(role)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Permissions</span>
                    <Badge variant="outline">
                      {role.permissions?.length || 0} assigned
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Members</span>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      <span>{role.member_count || 0}</span>
                    </div>
                  </div>
                  
                  {role.permissions && role.permissions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">Key Permissions:</p>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.slice(0, 3).map((permission) => (
                          <Badge key={permission.id} variant="outline" className="text-xs">
                            {permission.module}
                          </Badge>
                        ))}
                        {role.permissions.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{role.permissions.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
