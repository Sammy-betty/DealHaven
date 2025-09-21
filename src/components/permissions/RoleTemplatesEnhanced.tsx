import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RoleTemplate, usePermissionsEnhanced } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import {
  Crown,
  Users,
  Activity,
  Shield,
  Settings,
  Search,
  Sparkles,
  ArrowRight,
  CheckCircle,
  Star,
  TrendingUp,
  Zap,
  Eye,
  Download,
  Copy,
  Plus,
  Filter,
  BarChart3,
  Target,
  Globe,
  MessageSquare,
  Calendar,
  FileText,
  DollarSign,
  MoreVertical,
} from "lucide-react";
import { z } from "zod";

interface RoleTemplatesEnhancedProps {
  className?: string;
}

const useTemplateSchema = z.object({
  roleName: z.string().min(1, "Role name is required").max(50, "Role name too long"),
});

type UseTemplateForm = z.infer<typeof useTemplateSchema>;

export function RoleTemplatesEnhanced({ className }: RoleTemplatesEnhancedProps) {
  const { templates, useTemplate, loading } = usePermissionsEnhanced();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedTemplate, setSelectedTemplate] = useState<RoleTemplate | null>(null);
  const [isUseTemplateModalOpen, setIsUseTemplateModalOpen] = useState(false);
  const [useTemplateForm, setUseTemplateForm] = useState<UseTemplateForm>({ roleName: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const { toast } = useToast();

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = !searchQuery || 
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.recommended_for.some(rec => rec.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: RoleTemplate['category']) => {
    switch (category) {
      case 'admin': return Crown;
      case 'management': return Users;
      case 'sales': return Activity;
      case 'support': return Shield;
      default: return Settings;
    }
  };

  const getCategoryColor = (category: RoleTemplate['category']) => {
    switch (category) {
      case 'admin': return 'bg-gradient-to-br from-purple-500/10 to-purple-600/20 border-purple-200 text-purple-700';
      case 'management': return 'bg-gradient-to-br from-blue-500/10 to-blue-600/20 border-blue-200 text-blue-700';
      case 'sales': return 'bg-gradient-to-br from-green-500/10 to-green-600/20 border-green-200 text-green-700';
      case 'support': return 'bg-gradient-to-br from-orange-500/10 to-orange-600/20 border-orange-200 text-orange-700';
      default: return 'bg-gradient-to-br from-gray-500/10 to-gray-600/20 border-gray-200 text-gray-700';
    }
  };

  const getModuleIcon = (module: string) => {
    switch (module) {
      case 'deals': return Target;
      case 'properties': return Globe;
      case 'clients': return Users;
      case 'calendar': return Calendar;
      case 'documents': return FileText;
      case 'finance': return DollarSign;
      case 'reports': return BarChart3;
      case 'team': return Users;
      case 'messaging': return MessageSquare;
      case 'notifications': return Zap;
      default: return Settings;
    }
  };

  const handleUseTemplate = async () => {
    if (!selectedTemplate) return;

    try {
      const validatedData = useTemplateSchema.parse(useTemplateForm);
      
      const newRole = await useTemplate(selectedTemplate.id, validatedData.roleName);
      
      if (newRole) {
        toast({
          title: "Role Created from Template",
          description: `${validatedData.roleName} has been created using the ${selectedTemplate.name} template.`,
        });

        setIsUseTemplateModalOpen(false);
        setSelectedTemplate(null);
        setUseTemplateForm({ roleName: "" });
        setFormErrors({});
      }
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
          description: "Failed to create role from template.",
          variant: "destructive",
        });
      }
    }
  };

  const openUseTemplateModal = (template: RoleTemplate) => {
    setSelectedTemplate(template);
    setUseTemplateForm({ roleName: template.name });
    setFormErrors({});
    setIsUseTemplateModalOpen(true);
  };

  const categories = ["all", "sales", "management", "admin", "support"];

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
                  <Sparkles className="h-5 w-5" />
                  Role Templates
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Pre-configured role templates for quick setup
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="outline" className="flex items-center gap-1">
                  <Star className="h-3 w-3" />
                  {templates.filter(t => t.is_popular).length} popular
                </Badge>
                <Badge variant="outline">
                  {templates.length} templates
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex gap-2">
                {categories.map(category => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className="capitalize"
                  >
                    {category === "all" ? "All" : category}
                  </Button>
                ))}
              </div>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-muted-foreground">
                {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} found
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Total uses:</span>
                <Badge variant="secondary">
                  {templates.reduce((sum, t) => sum + t.usage_count, 0)}
                </Badge>
              </div>
            </div>

            {/* Templates Grid */}
            {filteredTemplates.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Sparkles className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No templates found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery || selectedCategory !== "all"
                    ? 'Try adjusting your search or filters to find templates.'
                    : 'Templates help you quickly create roles with predefined permissions.'
                  }
                </p>
              </motion.div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                <AnimatePresence>
                  {filteredTemplates.map((template, index) => {
                    const CategoryIcon = getCategoryIcon(template.category);
                    
                    return (
                      <motion.div
                        key={template.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02 }}
                        className="transition-transform duration-200"
                      >
                        <Card className={`h-full relative overflow-hidden ${getCategoryColor(template.category)}`}>
                          {template.is_popular && (
                            <div className="absolute top-3 right-3 z-10">
                              <Badge className="bg-yellow-500 text-yellow-900 border-yellow-400">
                                <Star className="h-3 w-3 mr-1 fill-current" />
                                Popular
                              </Badge>
                            </div>
                          )}

                          <CardContent className="p-6">
                            {/* Header */}
                            <div className="flex items-start gap-4 mb-4">
                              <div className={`p-3 rounded-xl bg-white/50 border ${getCategoryColor(template.category)}`}>
                                <CategoryIcon className="h-6 w-6" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg mb-1">{template.name}</h3>
                                <Badge variant="outline" className="mb-2 capitalize">
                                  {template.category}
                                </Badge>
                                <p className="text-sm text-muted-foreground">
                                  {template.description}
                                </p>
                              </div>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div className="text-center p-3 bg-white/50 rounded-lg">
                                <div className="text-xl font-bold">{template.permissions.length}</div>
                                <div className="text-xs text-muted-foreground">Permissions</div>
                              </div>
                              <div className="text-center p-3 bg-white/50 rounded-lg">
                                <div className="text-xl font-bold">{template.usage_count}</div>
                                <div className="text-xs text-muted-foreground">Times Used</div>
                              </div>
                            </div>

                            {/* Modules */}
                            <div className="mb-4">
                              <h4 className="text-sm font-medium mb-2">Included Modules</h4>
                              <div className="flex flex-wrap gap-1">
                                {template.modules.slice(0, 6).map(module => {
                                  const ModuleIcon = getModuleIcon(module);
                                  return (
                                    <Tooltip key={module}>
                                      <TooltipTrigger>
                                        <Badge variant="secondary" className="text-xs flex items-center gap-1">
                                          <ModuleIcon className="h-3 w-3" />
                                          {module}
                                        </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p className="capitalize">{module} module access</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  );
                                })}
                                {template.modules.length > 6 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{template.modules.length - 6} more
                                  </Badge>
                                )}
                              </div>
                            </div>

                            {/* Recommended For */}
                            <div className="mb-6">
                              <h4 className="text-sm font-medium mb-2">Recommended For</h4>
                              <div className="space-y-1">
                                {template.recommended_for.slice(0, 3).map((recommendation, idx) => (
                                  <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="h-3 w-3 text-green-500" />
                                    {recommendation}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3">
                              <Button
                                onClick={() => openUseTemplateModal(template)}
                                className="flex-1 flex items-center gap-2"
                              >
                                <Zap className="h-4 w-4" />
                                Use Template
                                <ArrowRight className="h-4 w-4" />
                              </Button>
                              
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="outline" size="icon">
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Preview permissions</p>
                                </TooltipContent>
                              </Tooltip>
                            </div>

                            {/* Usage Trend */}
                            {template.usage_count > 0 && (
                              <div className="mt-4 pt-4 border-t border-white/20">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <TrendingUp className="h-3 w-3" />
                                    <span>Growing popularity</span>
                                  </div>
                                  <span>Used {template.usage_count} times</span>
                                </div>
                              </div>
                            )}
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

        {/* Use Template Modal */}
        <Dialog open={isUseTemplateModalOpen} onOpenChange={setIsUseTemplateModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Use Template: {selectedTemplate?.name}
              </DialogTitle>
            </DialogHeader>

            {selectedTemplate && (
              <div className="space-y-6">
                {/* Template Preview */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2 rounded-lg ${getCategoryColor(selectedTemplate.category)}`}>
                      {(() => {
                        const CategoryIcon = getCategoryIcon(selectedTemplate.category);
                        return <CategoryIcon className="h-5 w-5" />;
                      })()}
                    </div>
                    <div>
                      <h3 className="font-medium">{selectedTemplate.name}</h3>
                      <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <div className="font-semibold">{selectedTemplate.permissions.length}</div>
                      <div className="text-xs text-muted-foreground">Permissions</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold">{selectedTemplate.modules.length}</div>
                      <div className="text-xs text-muted-foreground">Modules</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold">{selectedTemplate.usage_count}</div>
                      <div className="text-xs text-muted-foreground">Uses</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Included Modules:</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedTemplate.modules.map(module => (
                        <Badge key={module} variant="secondary" className="text-xs">
                          {module}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Role Name Input */}
                <div className="space-y-2">
                  <Label htmlFor="role-name">New Role Name *</Label>
                  <Input
                    id="role-name"
                    value={useTemplateForm.roleName}
                    onChange={(e) => setUseTemplateForm(prev => ({ ...prev, roleName: e.target.value }))}
                    placeholder="Enter name for the new role"
                    className={formErrors.roleName ? "border-red-500" : ""}
                  />
                  {formErrors.roleName && (
                    <p className="text-sm text-red-500">{formErrors.roleName}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    This will create a new role with all permissions from the {selectedTemplate.name} template.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsUseTemplateModalOpen(false);
                      setSelectedTemplate(null);
                      setUseTemplateForm({ roleName: "" });
                      setFormErrors({});
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUseTemplate}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Create Role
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
