// Permission matrix component for granular permission assignment

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search,
  Eye,
  Plus,
  Edit,
  Trash2,
  Settings,
  Shield,
  Users,
  Building,
  Globe,
} from 'lucide-react';
import { 
  Permission, 
  PermissionModule, 
  PermissionAction, 
  PermissionScope,
  MODULE_DEFINITIONS,
} from '@/lib/permissions/rbac-system';
import { cn } from '@/lib/utils';

interface PermissionMatrixProps {
  permissions: Permission[];
  selectedPermissions: Permission[];
  onChange: (permissions: Permission[]) => void;
  readonly?: boolean;
}

const actionIcons: Record<PermissionAction, React.ElementType> = {
  view: Eye,
  create: Plus,
  edit: Edit,
  delete: Trash2,
  manage: Settings,
};

const scopeIcons: Record<PermissionScope, React.ElementType> = {
  own: Shield,
  team: Users,
  organization: Building,
  all: Globe,
};

const actionColors: Record<PermissionAction, string> = {
  view: 'text-blue-600',
  create: 'text-green-600',
  edit: 'text-yellow-600',
  delete: 'text-red-600',
  manage: 'text-purple-600',
};

const scopeColors: Record<PermissionScope, string> = {
  own: 'text-gray-600',
  team: 'text-blue-600',
  organization: 'text-purple-600',
  all: 'text-red-600',
};

export const PermissionMatrix: React.FC<PermissionMatrixProps> = ({
  permissions,
  selectedPermissions,
  onChange,
  readonly = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'core' | 'business' | 'admin'>('all');

  // Group permissions by module
  const permissionsByModule = useMemo(() => {
    const grouped: Record<PermissionModule, Permission[]> = {} as any;
    
    permissions.forEach(permission => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = [];
      }
      grouped[permission.module].push(permission);
    });

    // Initialize empty arrays for modules that don't have permissions yet
    Object.keys(MODULE_DEFINITIONS).forEach(module => {
      if (!grouped[module as PermissionModule]) {
        grouped[module as PermissionModule] = [];
      }
    });

    return grouped;
  }, [permissions]);

  // Filter modules based on search and category
  const filteredModules = useMemo(() => {
    let modules = Object.keys(MODULE_DEFINITIONS) as PermissionModule[];

    if (selectedCategory !== 'all') {
      modules = modules.filter(module => 
        MODULE_DEFINITIONS[module].category === selectedCategory
      );
    }

    if (searchQuery) {
      modules = modules.filter(module =>
        MODULE_DEFINITIONS[module].name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        MODULE_DEFINITIONS[module].description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return modules;
  }, [searchQuery, selectedCategory]);

  const isPermissionSelected = (permission: Permission): boolean => {
    return selectedPermissions.some(p => p.id === permission.id);
  };

  const togglePermission = (permission: Permission) => {
    if (readonly) return;

    const isSelected = isPermissionSelected(permission);
    
    if (isSelected) {
      // Remove permission
      onChange(selectedPermissions.filter(p => p.id !== permission.id));
    } else {
      // Add permission
      onChange([...selectedPermissions, permission]);
    }
  };

  const toggleAllModulePermissions = (module: PermissionModule) => {
    if (readonly) return;

    const modulePermissions = permissionsByModule[module] || [];
    const allSelected = modulePermissions.every(p => isPermissionSelected(p));

    if (allSelected) {
      // Remove all module permissions
      onChange(selectedPermissions.filter(p => p.module !== module));
    } else {
      // Add all module permissions
      const newPermissions = modulePermissions.filter(p => !isPermissionSelected(p));
      onChange([...selectedPermissions, ...newPermissions]);
    }
  };

  const toggleAllPermissions = () => {
    if (readonly) return;

    if (selectedPermissions.length === permissions.length) {
      // Deselect all
      onChange([]);
    } else {
      // Select all
      onChange([...permissions]);
    }
  };

  const getPermissionMatrix = (module: PermissionModule) => {
    const moduleDefinition = MODULE_DEFINITIONS[module];
    const modulePermissions = permissionsByModule[module] || [];
    
    // Create matrix structure
    const matrix: Record<PermissionAction, Record<PermissionScope, Permission | null>> = {} as any;
    
    moduleDefinition.actions.forEach(action => {
      matrix[action] = {} as any;
      moduleDefinition.scopes.forEach(scope => {
        const permission = modulePermissions.find(p => p.action === action && p.scope === scope);
        matrix[action][scope] = permission || null;
      });
    });

    return matrix;
  };

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search modules..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 w-64"
            />
          </div>
          
          <Tabs value={selectedCategory} onValueChange={(value) => setSelectedCategory(value as any)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="core">Core</TabsTrigger>
              <TabsTrigger value="business">Business</TabsTrigger>
              <TabsTrigger value="admin">Admin</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {!readonly && (
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              {selectedPermissions.length} of {permissions.length} selected
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleAllPermissions}
            >
              {selectedPermissions.length === permissions.length ? 'Deselect All' : 'Select All'}
            </Button>
          </div>
        )}
      </div>

      {/* Permission Matrix */}
      <div className="space-y-4">
        {filteredModules.map(module => {
          const moduleDefinition = MODULE_DEFINITIONS[module];
          const modulePermissions = permissionsByModule[module] || [];
          const selectedCount = modulePermissions.filter(p => isPermissionSelected(p)).length;
          const totalCount = modulePermissions.length;
          const matrix = getPermissionMatrix(module);

          return (
            <Card key={module}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-base">{moduleDefinition.name}</CardTitle>
                    <Badge variant="outline" className={cn(
                      'text-xs',
                      moduleDefinition.category === 'core' && 'border-blue-200 text-blue-700',
                      moduleDefinition.category === 'business' && 'border-green-200 text-green-700',
                      moduleDefinition.category === 'admin' && 'border-red-200 text-red-700'
                    )}>
                      {moduleDefinition.category}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {selectedCount}/{totalCount}
                    </Badge>
                  </div>
                  
                  {!readonly && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleAllModulePermissions(module)}
                    >
                      {selectedCount === totalCount ? 'Deselect All' : 'Select All'}
                    </Button>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {moduleDefinition.description}
                </p>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3">
                  {/* Scopes Header */}
                  <div className="grid grid-cols-5 gap-2 text-xs font-medium text-muted-foreground">
                    <div>Action</div>
                    {moduleDefinition.scopes.map(scope => {
                      const ScopeIcon = scopeIcons[scope];
                      return (
                        <div key={scope} className="flex items-center gap-1 justify-center">
                          <ScopeIcon className="h-3 w-3" />
                          {scope}
                        </div>
                      );
                    })}
                  </div>

                  {/* Permission Grid */}
                  <div className="space-y-2">
                    {moduleDefinition.actions.map(action => {
                      const ActionIcon = actionIcons[action];
                      
                      return (
                        <div key={action} className="grid grid-cols-5 gap-2 items-center">
                          <div className={cn('flex items-center gap-2 text-sm font-medium', actionColors[action])}>
                            <ActionIcon className="h-4 w-4" />
                            {action}
                          </div>
                          
                          {moduleDefinition.scopes.map(scope => {
                            const permission = matrix[action]?.[scope];
                            
                            return (
                              <div key={scope} className="flex justify-center">
                                {permission ? (
                                  <Switch
                                    checked={isPermissionSelected(permission)}
                                    onCheckedChange={() => togglePermission(permission)}
                                    disabled={readonly}
                                    className="data-[state=checked]:bg-primary"
                                  />
                                ) : (
                                  <div className="w-10 h-5 bg-gray-100 rounded-full flex items-center justify-center">
                                    <span className="text-xs text-gray-400">N/A</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredModules.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center">
            <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-medium mb-2">No modules found</h3>
            <p className="text-sm text-muted-foreground">
              {searchQuery ? 'Try adjusting your search terms' : 'No modules available in this category'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {selectedPermissions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Permission Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {selectedPermissions.slice(0, 10).map(permission => (
                <Badge key={permission.id} variant="outline" className="text-xs">
                  {permission.module}.{permission.action}.{permission.scope}
                </Badge>
              ))}
              {selectedPermissions.length > 10 && (
                <Badge variant="outline" className="text-xs">
                  +{selectedPermissions.length - 10} more
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
