import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Role, Permission, usePermissionsEnhanced } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Users,
  Shield,
  Crown,
  Settings,
  Eye,
  Copy,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Lock,
  Unlock,
  UserPlus,
  Activity,
} from "lucide-react";
import { z } from "zod";

interface RoleManagementEnhancedProps {
  className?: string;
}

const createRoleSchema = z.object({
  name: z.string().min(1, "Role name is required").max(50, "Role name too long"),
  description: z.string().min(1, "Description is required").max(200, "Description too long"),
  category: z.enum(["sales", "management", "admin", "support", "custom"]),
  permissions: z.array(z.string()).min(1, "At least one permission is required"),
});

type CreateRoleForm = z.infer<typeof createRoleSchema>;

export function RoleManagementEnhanced({ className }: RoleManagementEnhancedProps) {
  const {
    filteredRoles,
    permissions,
    stats,
    filters,
    updateFilters,
    createRole,
    updateRole,
    deleteRole,
    loading,
  } = usePermissionsEnhanced();

  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [formData, setFormData] = useState<CreateRoleForm>({
    name: "",
    description: "",
    category: "custom",
    permissions: [],
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const { toast } = useToast();

  const handleCreateRole = async () => {
    try {
      const validatedData = createRoleSchema.parse(formData);
      
      await createRole({
        ...validatedData,
        is_system: false,
        is_active: true,
        created_by: "current-user",
      });

      toast({
        title: "Role Created",
        description: `${validatedData.name} has been created successfully.`,
      });

      setIsCreateModalOpen(false);
      setFormData({
        name: "",
        description: "",
        category: "custom",
        permissions: [],
      });
      setFormErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      } else {
        toast({
          title: "Error",
          description: "Failed to create role.",
          variant: "destructive",
        });
      }
    }
  };

  const handleEditRole = async () => {
    if (!selectedRole) return;

    try {
      const validatedData = createRoleSchema.parse(formData);
      
      await updateRole(selectedRole.id, validatedData);

      toast({
        title: "Role Updated",
        description: `${validatedData.name} has been updated successfully.`,
      });

      setIsEditModalOpen(false);
      setSelectedRole(null);
      setFormErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      } else {
        toast({
          title: "Error",
          description: "Failed to update role.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDeleteRole = async () => {
    if (!selectedRole) return;

    if (selectedRole.is_system) {
      toast({
        title: "Cannot Delete",
        description: "System roles cannot be deleted.",
        variant: "destructive",
      });
      return;
    }

    try {
      await deleteRole(selectedRole.id);

      toast({
        title: "Role Deleted",
        description: `${selectedRole.name} has been deleted.`,
      });

      setIsDeleteConfirmOpen(false);
      setSelectedRole(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete role.",
        variant: "destructive",
      });
    }
  };

  const openEditModal = (role: Role) => {
    setSelectedRole(role);
    setFormData({
      name: role.name,
      description: role.description,
      category: role.category,
      permissions: role.permissions,
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const togglePermission = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const getCategoryIcon = (category: Role['category']) => {
    switch (category) {
      case 'admin': return Crown;
      case 'management': return Users;
      case 'sales': return Activity;
      case 'support': return Shield;
      default: return Settings;
    }
  };

  const getCategoryColor = (category: Role['category']) => {
    switch (category) {
      case 'admin': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'management': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'sales': return 'bg-green-100 text-green-700 border-green-200';
      case 'support': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getPermissionsByModule = () => {
    const grouped: Record<string, Permission[]> = {};
    permissions.forEach(permission => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = [];
      }
      grouped[permission.module].push(permission);
    });
    return grouped;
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
                  <Shield className="h-5 w-5" />
                  Role Management
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Create and manage roles for your organization
                </p>
              </div>

              <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Create Role
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Role</DialogTitle>
                  </DialogHeader>

                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Role Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Enter role name"
                          className={formErrors.name ? "border-red-500" : ""}
                        />
                        {formErrors.name && (
                          <p className="text-sm text-red-500">{formErrors.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Select
                          value={formData.category}
                          onValueChange={(value: any) => setFormData(prev => ({ ...prev, category: value }))}
                        >
                          <SelectTrigger className={formErrors.category ? "border-red-500" : ""}>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sales">Sales</SelectItem>
                            <SelectItem value="management">Management</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="support">Support</SelectItem>
                            <SelectItem value="custom">Custom</SelectItem>
                          </SelectContent>
                        </Select>
                        {formErrors.category && (
                          <p className="text-sm text-red-500">{formErrors.category}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description *</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe this role's purpose and responsibilities"
                        rows={3}
                        className={formErrors.description ? "border-red-500" : ""}
                      />
                      {formErrors.description && (
                        <p className="text-sm text-red-500">{formErrors.description}</p>
                      )}
                    </div>

                    {/* Permissions Selection */}
                    <div className="space-y-4">
                      <div>
                        <Label className="text-base font-medium">Permissions *</Label>
                        <p className="text-sm text-muted-foreground">
                          Select the permissions this role should have
                        </p>
                        {formErrors.permissions && (
                          <p className="text-sm text-red-500">{formErrors.permissions}</p>
                        )}
                      </div>

                      <div className="max-h-96 overflow-y-auto border rounded-lg p-4">
                        {Object.entries(getPermissionsByModule()).map(([module, modulePermissions]) => (
                          <div key={module} className="mb-6 last:mb-0">
                            <div className="flex items-center gap-2 mb-3">
                              <h4 className="font-medium capitalize">{module}</h4>
                              <Badge variant="outline" className="text-xs">
                                {modulePermissions.length} permissions
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {modulePermissions.map(permission => (
                                <div key={permission.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={permission.id}
                                    checked={formData.permissions.includes(permission.id)}
                                    onCheckedChange={() => togglePermission(permission.id)}
                                  />
                                  <Label
                                    htmlFor={permission.id}
                                    className="text-sm font-normal cursor-pointer flex-1"
                                  >
                                    {permission.name}
                                    <span className="text-muted-foreground block text-xs">
                                      {permission.description}
                                    </span>
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsCreateModalOpen(false);
                          setFormData({
                            name: "",
                            description: "",
                            category: "custom",
                            permissions: [],
                          });
                          setFormErrors({});
                        }}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleCreateRole}>
                        Create Role
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>

          <CardContent>
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search roles..."
                  value={filters.roleSearch}
                  onChange={(e) => updateFilters({ roleSearch: e.target.value })}
                  className="pl-10"
                />
              </div>

              <Select
                value={filters.roleCategory}
                onValueChange={(value) => updateFilters({ roleCategory: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="sales">Sales</SelectItem>
                  <SelectItem value="management">Management</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="support">Support</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                {filteredRoles.length} role{filteredRoles.length !== 1 ? 's' : ''} found
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{stats.system_roles} system</Badge>
                <Badge variant="outline">{stats.custom_roles} custom</Badge>
              </div>
            </div>

            {/* Roles Grid */}
            {filteredRoles.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No roles found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {filters.roleSearch || filters.roleCategory !== "all"
                    ? 'Try adjusting your filters to find what you\'re looking for.'
                    : 'Create your first role to get started with role management.'
                  }
                </p>
                {(!filters.roleSearch && filters.roleCategory === "all") && (
                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Role
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence>
                  {filteredRoles.map((role, index) => {
                    const CategoryIcon = getCategoryIcon(role.category);
                    
                    return (
                      <motion.div
                        key={role.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02 }}
                        className="transition-transform duration-200"
                      >
                        <Card className="h-full">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${getCategoryColor(role.category)}`}>
                                  <CategoryIcon className="h-4 w-4" />
                                </div>
                                <div>
                                  <h4 className="font-medium">{role.name}</h4>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge
                                      variant="outline"
                                      className={`text-xs ${getCategoryColor(role.category)}`}
                                    >
                                      {role.category}
                                    </Badge>
                                    {role.is_system && (
                                      <Tooltip>
                                        <TooltipTrigger>
                                          <Lock className="h-3 w-3 text-muted-foreground" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>System role - cannot be deleted</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => openEditModal(role)}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Role
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Copy className="h-4 w-4 mr-2" />
                                    Duplicate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <UserPlus className="h-4 w-4 mr-2" />
                                    Assign Users
                                  </DropdownMenuItem>
                                  {!role.is_system && (
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedRole(role);
                                        setIsDeleteConfirmOpen(true);
                                      }}
                                      className="text-red-600"
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete Role
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                              {role.description}
                            </p>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Users:</span>
                                <span className="font-medium">{role.user_count}</span>
                              </div>
                              
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Permissions:</span>
                                <span className="font-medium">{role.permissions.length}</span>
                              </div>

                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Status:</span>
                                <div className="flex items-center gap-1">
                                  {role.is_active ? (
                                    <>
                                      <CheckCircle className="h-3 w-3 text-green-500" />
                                      <span className="text-green-600">Active</span>
                                    </>
                                  ) : (
                                    <>
                                      <AlertTriangle className="h-3 w-3 text-yellow-500" />
                                      <span className="text-yellow-600">Inactive</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Role Modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Role: {selectedRole?.name}</DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* Same form content as create modal but with pre-filled data */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Role Name *</Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter role name"
                    className={formErrors.name ? "border-red-500" : ""}
                  />
                  {formErrors.name && (
                    <p className="text-sm text-red-500">{formErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value: any) => setFormData(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger className={formErrors.category ? "border-red-500" : ""}>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sales">Sales</SelectItem>
                      <SelectItem value="management">Management</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="support">Support</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-description">Description *</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe this role's purpose and responsibilities"
                  rows={3}
                  className={formErrors.description ? "border-red-500" : ""}
                />
              </div>

              {/* Permissions Selection - Same as create modal */}
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Permissions *</Label>
                  <p className="text-sm text-muted-foreground">
                    Select the permissions this role should have
                  </p>
                </div>

                <div className="max-h-96 overflow-y-auto border rounded-lg p-4">
                  {Object.entries(getPermissionsByModule()).map(([module, modulePermissions]) => (
                    <div key={module} className="mb-6 last:mb-0">
                      <div className="flex items-center gap-2 mb-3">
                        <h4 className="font-medium capitalize">{module}</h4>
                        <Badge variant="outline" className="text-xs">
                          {modulePermissions.length} permissions
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {modulePermissions.map(permission => (
                          <div key={permission.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`edit-${permission.id}`}
                              checked={formData.permissions.includes(permission.id)}
                              onCheckedChange={() => togglePermission(permission.id)}
                            />
                            <Label
                              htmlFor={`edit-${permission.id}`}
                              className="text-sm font-normal cursor-pointer flex-1"
                            >
                              {permission.name}
                              <span className="text-muted-foreground block text-xs">
                                {permission.description}
                              </span>
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setSelectedRole(null);
                    setFormErrors({});
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleEditRole}>
                  Update Role
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Delete Role
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p>
                Are you sure you want to delete the role <strong>{selectedRole?.name}</strong>?
              </p>
              
              {selectedRole && selectedRole.user_count > 0 && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-800">
                      Warning: This role is assigned to {selectedRole.user_count} user{selectedRole.user_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="text-sm text-yellow-700 mt-1">
                    Deleting this role will remove it from all assigned users.
                  </p>
                </div>
              )}

              <p className="text-sm text-muted-foreground">
                This action cannot be undone.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setSelectedRole(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteRole}
              >
                Delete Role
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    </TooltipProvider>
  );
}
