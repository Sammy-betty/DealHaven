// Role templates component for creating roles from predefined templates

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Plus, 
  Crown,
  Users,
  Shield,
  HeadphonesIcon,
  Briefcase,
  Star,
  Search,
  Copy,
} from 'lucide-react';
import { RoleTemplate } from '@/lib/permissions/rbac-system';
import { useRoleTemplates, useRoles } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface CreateFromTemplateFormData {
  templateId: string;
  roleName: string;
  roleDescription: string;
}

const defaultFormData: CreateFromTemplateFormData = {
  templateId: '',
  roleName: '',
  roleDescription: '',
};

const categoryIcons: Record<RoleTemplate['category'], React.ElementType> = {
  sales: Briefcase,
  management: Users,
  admin: Crown,
  support: HeadphonesIcon,
  custom: Star,
};

const categoryColors: Record<RoleTemplate['category'], string> = {
  sales: 'border-green-200 text-green-700 bg-green-50',
  management: 'border-blue-200 text-blue-700 bg-blue-50',
  admin: 'border-red-200 text-red-700 bg-red-50',
  support: 'border-yellow-200 text-yellow-700 bg-yellow-50',
  custom: 'border-purple-200 text-purple-700 bg-purple-50',
};

export const RoleTemplates: React.FC = () => {
  const { user } = useAuth();
  const { templates, loading, createRoleFromTemplate } = useRoleTemplates();
  const { roles } = useRoles(user?.id || '');
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<RoleTemplate['category'] | 'all'>('all');
  const [formData, setFormData] = useState<CreateFromTemplateFormData>(defaultFormData);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // Filter templates
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCreateFromTemplate = async () => {
    if (!formData.templateId || !formData.roleName.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please select a template and provide a role name',
        variant: 'destructive',
      });
      return;
    }

    // Check if role name already exists
    if (roles.some(role => role.name.toLowerCase() === formData.roleName.toLowerCase())) {
      toast({
        title: 'Validation Error',
        description: 'A role with this name already exists',
        variant: 'destructive',
      });
      return;
    }

    try {
      setCreating(true);
      const result = await createRoleFromTemplate(
        user?.id || '',
        formData.templateId,
        formData.roleName,
        formData.roleDescription || undefined
      );

      if (result.success) {
        toast({
          title: 'Success',
          description: 'Role created successfully from template',
        });
        setDialogOpen(false);
        setFormData(defaultFormData);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create role from template',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleUseTemplate = (template: RoleTemplate) => {
    setFormData({
      templateId: template.id,
      roleName: template.name,
      roleDescription: template.description,
    });
    setDialogOpen(true);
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
          <h2 className="text-lg font-semibold">Role Templates</h2>
          <p className="text-sm text-muted-foreground">
            Create roles from predefined templates with common permission sets
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Role from Template</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="role-name">Role Name</Label>
                <Input
                  id="role-name"
                  value={formData.roleName}
                  onChange={(e) => setFormData(prev => ({ ...prev, roleName: e.target.value }))}
                  placeholder="Enter role name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role-description">Description (Optional)</Label>
                <Textarea
                  id="role-description"
                  value={formData.roleDescription}
                  onChange={(e) => setFormData(prev => ({ ...prev, roleDescription: e.target.value }))}
                  placeholder="Describe the role and its responsibilities"
                  rows={3}
                />
              </div>

              {formData.templateId && (
                <div className="space-y-2">
                  <Label>Template Preview</Label>
                  <div className="border rounded-lg p-3">
                    {(() => {
                      const template = templates.find(t => t.id === formData.templateId);
                      if (!template) return null;
                      
                      const CategoryIcon = categoryIcons[template.category];
                      
                      return (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <CategoryIcon className="h-4 w-4" />
                            <span className="font-medium">{template.name}</span>
                            <Badge className={cn('text-xs', categoryColors[template.category])}>
                              {template.category}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {template.description}
                          </p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Shield className="h-3 w-3" />
                            {template.permissions.length} permissions included
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setDialogOpen(false);
                  setFormData(defaultFormData);
                }}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleCreateFromTemplate}
                disabled={creating || !formData.templateId || !formData.roleName.trim()}
              >
                {creating ? 'Creating...' : 'Create Role'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        
        <div className="flex gap-2">
          <Button
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory('all')}
          >
            All
          </Button>
          {(['sales', 'management', 'admin', 'support', 'custom'] as const).map((category) => {
            const count = templates.filter(t => t.category === category).length;
            if (count === 0) return null;
            
            return (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className="gap-1"
              >
                <span className="capitalize">{category}</span>
                <Badge variant="secondary" className="text-xs ml-1">
                  {count}
                </Badge>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-6 text-center">
              <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No templates found</h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery ? 'Try adjusting your search terms' : 'No templates available in this category'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredTemplates.map((template) => {
            const CategoryIcon = categoryIcons[template.category];
            
            return (
              <Card key={template.id} className="group hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CategoryIcon className="h-4 w-4" />
                        <CardTitle className="text-base">{template.name}</CardTitle>
                      </div>
                      <Badge className={cn('text-xs w-fit', categoryColors[template.category])}>
                        {template.category}
                      </Badge>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleUseTemplate(template)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity gap-1"
                    >
                      <Copy className="h-3 w-3" />
                      Use
                    </Button>
                  </div>
                  
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {template.description}
                  </p>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Permissions</span>
                      <div className="flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        <span>{template.permissions.length}</span>
                      </div>
                    </div>
                    
                    {template.permissions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">Includes permissions for:</p>
                        <div className="flex flex-wrap gap-1">
                          {Array.from(new Set(template.permissions.map(p => p.module))).slice(0, 3).map((module) => (
                            <Badge key={module} variant="outline" className="text-xs">
                              {module}
                            </Badge>
                          ))}
                          {Array.from(new Set(template.permissions.map(p => p.module))).length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{Array.from(new Set(template.permissions.map(p => p.module))).length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                    
                    <Button 
                      className="w-full gap-2" 
                      onClick={() => handleUseTemplate(template)}
                    >
                      <Plus className="h-4 w-4" />
                      Create Role
                    </Button>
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
