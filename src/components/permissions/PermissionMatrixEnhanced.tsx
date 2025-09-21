import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Permission, usePermissionsEnhanced } from "@/hooks/usePermissions";
import {
  Search,
  Filter,
  Grid,
  List,
  Check,
  X,
  Eye,
  Plus,
  Edit,
  Trash2,
  Settings,
  Users,
  Target,
  Globe,
  Calendar,
  FileText,
  DollarSign,
  BarChart3,
  MessageSquare,
  Zap,
  Bell,
  Shield,
  Crown,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Download,
  Upload,
} from "lucide-react";

interface PermissionMatrixEnhancedProps {
  selectedPermissions?: string[];
  onChange?: (permissions: string[]) => void;
  readonly?: boolean;
  showFilters?: boolean;
  showValidation?: boolean;
  className?: string;
}

type ViewMode = "grid" | "list";

export function PermissionMatrixEnhanced({
  selectedPermissions = [],
  onChange,
  readonly = false,
  showFilters = true,
  showValidation = true,
  className
}: PermissionMatrixEnhancedProps) {
  const { filteredPermissions, permissions, loading, filters, updateFilters } = usePermissionsEnhanced();
  
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [selectedAction, setSelectedAction] = useState<string>("all");
  const [selectedScope, setSelectedScope] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSystemOnly, setShowSystemOnly] = useState(false);

  // Get unique values for filters
  const modules = Array.from(new Set(permissions.map(p => p.module)));
  const actions = Array.from(new Set(permissions.map(p => p.action)));
  const scopes = Array.from(new Set(permissions.map(p => p.scope)));

  // Filter permissions based on local filters
  const filteredByLocal = useMemo(() => {
    return permissions.filter(permission => {
      const matchesSearch = !searchQuery || 
        permission.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        permission.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesModule = selectedModule === "all" || permission.module === selectedModule;
      const matchesAction = selectedAction === "all" || permission.action === selectedAction;
      const matchesScope = selectedScope === "all" || permission.scope === selectedScope;
      const matchesSystemFilter = !showSystemOnly || permission.is_system;
      
      return matchesSearch && matchesModule && matchesAction && matchesScope && matchesSystemFilter;
    });
  }, [permissions, searchQuery, selectedModule, selectedAction, selectedScope, showSystemOnly]);

  // Group permissions by module for grid view
  const permissionsByModule = useMemo(() => {
    const grouped: Record<string, Permission[]> = {};
    filteredByLocal.forEach(permission => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = [];
      }
      grouped[permission.module].push(permission);
    });
    
    // Sort permissions within each module by action
    Object.keys(grouped).forEach(module => {
      grouped[module].sort((a, b) => {
        const actionOrder = ['view', 'create', 'edit', 'delete', 'manage'];
        return actionOrder.indexOf(a.action) - actionOrder.indexOf(b.action);
      });
    });
    
    return grouped;
  }, [filteredByLocal]);

  const handlePermissionToggle = (permissionId: string) => {
    if (readonly || !onChange) return;

    const newSelected = selectedPermissions.includes(permissionId)
      ? selectedPermissions.filter(id => id !== permissionId)
      : [...selectedPermissions, permissionId];
    
    onChange(newSelected);
  };

  const handleSelectAll = (module?: string) => {
    if (readonly || !onChange) return;

    const relevantPermissions = module 
      ? filteredByLocal.filter(p => p.module === module)
      : filteredByLocal;
    
    const allSelected = relevantPermissions.every(p => selectedPermissions.includes(p.id));
    
    if (allSelected) {
      // Deselect all in this module/all
      const toRemove = new Set(relevantPermissions.map(p => p.id));
      onChange(selectedPermissions.filter(id => !toRemove.has(id)));
    } else {
      // Select all in this module/all
      const toAdd = relevantPermissions.map(p => p.id);
      onChange([...new Set([...selectedPermissions, ...toAdd])]);
    }
  };

  const getModuleIcon = (module: string) => {
    switch (module) {
      case 'deals': return Target;
      case 'properties': return Globe;
      case 'clients': return Users;
      case 'leads': return Users;
      case 'calendar': return Calendar;
      case 'documents': return FileText;
      case 'finance': return DollarSign;
      case 'reports': return BarChart3;
      case 'team': return Users;
      case 'settings': return Settings;
      case 'permissions': return Shield;
      case 'messaging': return MessageSquare;
      case 'notifications': return Bell;
      default: return Settings;
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'view': return Eye;
      case 'create': return Plus;
      case 'edit': return Edit;
      case 'delete': return Trash2;
      case 'manage': return Crown;
      default: return Settings;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'view': return 'text-blue-600 bg-blue-100';
      case 'create': return 'text-green-600 bg-green-100';
      case 'edit': return 'text-yellow-600 bg-yellow-100';
      case 'delete': return 'text-red-600 bg-red-100';
      case 'manage': return 'text-purple-600 bg-purple-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getScopeColor = (scope: string) => {
    switch (scope) {
      case 'own': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'team': return 'bg-green-100 text-green-700 border-green-200';
      case 'all': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  // Validation rules
  const getValidationWarnings = () => {
    if (!showValidation) return [];
    
    const warnings: string[] = [];
    const selectedPerms = permissions.filter(p => selectedPermissions.includes(p.id));
    
    // Check for management permissions without view permissions
    const hasManage = selectedPerms.some(p => p.action === 'manage');
    const hasView = selectedPerms.some(p => p.action === 'view');
    
    if (hasManage && !hasView) {
      warnings.push("Management permissions should include view permissions");
    }
    
    // Check for delete without edit
    const hasDelete = selectedPerms.some(p => p.action === 'delete');
    const hasEdit = selectedPerms.some(p => p.action === 'edit');
    
    if (hasDelete && !hasEdit) {
      warnings.push("Delete permissions should include edit permissions");
    }
    
    // Check for minimal permissions
    if (selectedPerms.length < 3) {
      warnings.push("Very few permissions selected - role may be too restrictive");
    }
    
    return warnings;
  };

  const validationWarnings = getValidationWarnings();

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
                  <Grid className="h-5 w-5" />
                  Permission Matrix
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage permissions across modules and actions
                </p>
              </div>

              <div className="flex items-center gap-2">
                {!readonly && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectAll()}
                    className="flex items-center gap-2"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Select All
                  </Button>
                )}
                
                <div className="flex border rounded-lg p-1">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="h-7 px-2"
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="h-7 px-2"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Filters */}
            {showFilters && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search permissions..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <Select value={selectedModule} onValueChange={setSelectedModule}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Modules" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Modules</SelectItem>
                      {modules.map(module => (
                        <SelectItem key={module} value={module}>
                          <div className="flex items-center gap-2 capitalize">
                            {(() => {
                              const ModuleIcon = getModuleIcon(module);
                              return <ModuleIcon className="h-4 w-4" />;
                            })()}
                            {module}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedAction} onValueChange={setSelectedAction}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      {actions.map(action => (
                        <SelectItem key={action} value={action}>
                          <div className="flex items-center gap-2 capitalize">
                            {(() => {
                              const ActionIcon = getActionIcon(action);
                              return <ActionIcon className="h-4 w-4" />;
                            })()}
                            {action}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedScope} onValueChange={setSelectedScope}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Scopes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Scopes</SelectItem>
                      {scopes.map(scope => (
                        <SelectItem key={scope} value={scope}>
                          <span className="capitalize">{scope}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="system-only"
                      checked={showSystemOnly}
                      onCheckedChange={setShowSystemOnly}
                    />
                    <Label htmlFor="system-only" className="text-sm">
                      Show system permissions only
                    </Label>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{filteredByLocal.length} permissions</span>
                    {!readonly && (
                      <span>{selectedPermissions.length} selected</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Validation Warnings */}
            {showValidation && validationWarnings.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ duration: 0.3 }}
              >
                <div className="space-y-2">
                  {validationWarnings.map((warning, index) => (
                    <div key={index} className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <AlertTriangle className="h-4 w-4 text-yellow-600 flex-shrink-0" />
                      <span className="text-sm text-yellow-800">{warning}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Grid View */}
            {viewMode === "grid" && (
              <div className="space-y-6">
                {Object.entries(permissionsByModule).map(([module, modulePermissions]) => {
                  const ModuleIcon = getModuleIcon(module);
                  const allSelected = modulePermissions.every(p => selectedPermissions.includes(p.id));
                  const someSelected = modulePermissions.some(p => selectedPermissions.includes(p.id));
                  
                  return (
                    <motion.div
                      key={module}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="border rounded-lg p-4"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gray-100 rounded-lg">
                            <ModuleIcon className="h-5 w-5 text-gray-600" />
                          </div>
                          <div>
                            <h3 className="font-medium capitalize">{module}</h3>
                            <p className="text-sm text-muted-foreground">
                              {modulePermissions.length} permission{modulePermissions.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>

                        {!readonly && (
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {modulePermissions.filter(p => selectedPermissions.includes(p.id)).length} / {modulePermissions.length}
                            </Badge>
                            <Checkbox
                              checked={allSelected}
                              indeterminate={someSelected && !allSelected}
                              onCheckedChange={() => handleSelectAll(module)}
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {modulePermissions.map(permission => {
                          const ActionIcon = getActionIcon(permission.action);
                          const isSelected = selectedPermissions.includes(permission.id);
                          
                          return (
                            <motion.div
                              key={permission.id}
                              whileHover={{ scale: readonly ? 1 : 1.02 }}
                              transition={{ duration: 0.2 }}
                              className={`p-3 border rounded-lg cursor-pointer transition-all ${
                                isSelected 
                                  ? 'border-blue-500 bg-blue-50' 
                                  : 'border-gray-200 hover:border-gray-300'
                              } ${readonly ? 'cursor-default' : ''}`}
                              onClick={() => handlePermissionToggle(permission.id)}
                            >
                              <div className="flex items-start gap-3">
                                {!readonly && (
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() => handlePermissionToggle(permission.id)}
                                    className="mt-0.5"
                                  />
                                )}
                                
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className={`p-1 rounded ${getActionColor(permission.action)}`}>
                                      <ActionIcon className="h-3 w-3" />
                                    </div>
                                    <span className="font-medium text-sm">{permission.name}</span>
                                  </div>
                                  
                                  <p className="text-xs text-muted-foreground mb-2">
                                    {permission.description}
                                  </p>
                                  
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className={`text-xs ${getScopeColor(permission.scope)}`}>
                                      {permission.scope}
                                    </Badge>
                                    {permission.is_system && (
                                      <Tooltip>
                                        <TooltipTrigger>
                                          <Shield className="h-3 w-3 text-gray-500" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>System permission</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* List View */}
            {viewMode === "list" && (
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-4 p-3 bg-gray-50 rounded-lg text-sm font-medium">
                  {!readonly && <div className="col-span-1"></div>}
                  <div className="col-span-3">Permission</div>
                  <div className="col-span-2">Module</div>
                  <div className="col-span-2">Action</div>
                  <div className="col-span-2">Scope</div>
                  <div className="col-span-2">Description</div>
                </div>

                <div className="space-y-1">
                  <AnimatePresence>
                    {filteredByLocal.map((permission, index) => {
                      const ModuleIcon = getModuleIcon(permission.module);
                      const ActionIcon = getActionIcon(permission.action);
                      const isSelected = selectedPermissions.includes(permission.id);
                      
                      return (
                        <motion.div
                          key={permission.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          transition={{ duration: 0.2, delay: index * 0.02 }}
                          className={`grid grid-cols-12 gap-4 p-3 border rounded-lg transition-all ${
                            isSelected 
                              ? 'border-blue-500 bg-blue-50' 
                              : 'border-gray-200 hover:border-gray-300'
                          } ${readonly ? '' : 'cursor-pointer'}`}
                          onClick={() => handlePermissionToggle(permission.id)}
                        >
                          {!readonly && (
                            <div className="col-span-1 flex items-center">
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => handlePermissionToggle(permission.id)}
                              />
                            </div>
                          )}
                          
                          <div className="col-span-3 flex items-center gap-2">
                            <span className="font-medium text-sm">{permission.name}</span>
                            {permission.is_system && (
                              <Shield className="h-3 w-3 text-gray-500" />
                            )}
                          </div>
                          
                          <div className="col-span-2 flex items-center gap-2">
                            <ModuleIcon className="h-4 w-4 text-gray-500" />
                            <span className="text-sm capitalize">{permission.module}</span>
                          </div>
                          
                          <div className="col-span-2 flex items-center gap-2">
                            <div className={`p-1 rounded ${getActionColor(permission.action)}`}>
                              <ActionIcon className="h-3 w-3" />
                            </div>
                            <span className="text-sm capitalize">{permission.action}</span>
                          </div>
                          
                          <div className="col-span-2">
                            <Badge variant="outline" className={`text-xs ${getScopeColor(permission.scope)}`}>
                              {permission.scope}
                            </Badge>
                          </div>
                          
                          <div className="col-span-2">
                            <span className="text-sm text-muted-foreground">
                              {permission.description}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {filteredByLocal.length === 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No permissions found
                </h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your filters to find permissions.
                </p>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </TooltipProvider>
  );
}
