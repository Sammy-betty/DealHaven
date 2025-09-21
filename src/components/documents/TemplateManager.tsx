import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { DocumentTemplate } from "@/hooks/useDocuments";
import {
  FileText,
  Search,
  Plus,
  Eye,
  Edit,
  Copy,
  Trash2,
  Star,
  TrendingUp,
  Calendar,
  Users,
  Zap,
} from "lucide-react";
import { format } from "date-fns";

interface TemplateManagerProps {
  templates: DocumentTemplate[];
  onUseTemplate?: (template: DocumentTemplate) => void;
  onEditTemplate?: (template: DocumentTemplate) => void;
  onDeleteTemplate?: (template: DocumentTemplate) => void;
  onCreateTemplate?: () => void;
}

const TEMPLATE_CATEGORIES = [
  { value: 'contract', label: 'Contract', color: 'bg-blue-100 text-blue-800', icon: FileText },
  { value: 'listing', label: 'Listing', color: 'bg-green-100 text-green-800', icon: FileText },
  { value: 'disclosure', label: 'Disclosure', color: 'bg-yellow-100 text-yellow-800', icon: FileText },
  { value: 'inspection', label: 'Inspection', color: 'bg-purple-100 text-purple-800', icon: FileText },
  { value: 'financial', label: 'Financial', color: 'bg-orange-100 text-orange-800', icon: FileText },
  { value: 'legal', label: 'Legal', color: 'bg-red-100 text-red-800', icon: FileText },
  { value: 'marketing', label: 'Marketing', color: 'bg-pink-100 text-pink-800', icon: FileText },
  { value: 'other', label: 'Other', color: 'bg-gray-100 text-gray-800', icon: FileText },
];

export function TemplateManager({
  templates,
  onUseTemplate,
  onEditTemplate,
  onDeleteTemplate,
  onCreateTemplate,
}: TemplateManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'usage' | 'created'>('usage');
  const { toast } = useToast();

  // Filter and sort templates
  const filteredTemplates = templates
    .filter(template => {
      const matchesSearch = searchQuery === '' || 
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'usage':
          return b.usage_count - a.usage_count;
        case 'created':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        default:
          return 0;
      }
    });

  const handleUseTemplate = (template: DocumentTemplate) => {
    if (onUseTemplate) {
      onUseTemplate(template);
    }
    toast({
      title: "Creating Document",
      description: `Creating new document from ${template.name} template`,
    });
  };

  const handleEditTemplate = (template: DocumentTemplate) => {
    if (onEditTemplate) {
      onEditTemplate(template);
    } else {
      toast({
        title: "Opening Editor",
        description: `Opening template editor for ${template.name}`,
      });
    }
  };

  const handleDeleteTemplate = (template: DocumentTemplate) => {
    if (onDeleteTemplate) {
      onDeleteTemplate(template);
    } else {
      toast({
        title: "Delete Template",
        description: `${template.name} would be deleted`,
        variant: "destructive",
      });
    }
  };

  const handleDuplicateTemplate = (template: DocumentTemplate) => {
    toast({
      title: "Duplicating Template",
      description: `Creating a copy of ${template.name}`,
    });
  };

  const getCategoryInfo = (category: string) => {
    return TEMPLATE_CATEGORIES.find(cat => cat.value === category) || TEMPLATE_CATEGORIES[0];
  };

  const getPopularityBadge = (usageCount: number) => {
    if (usageCount >= 40) return { label: 'Most Popular', variant: 'default' as const, icon: Star };
    if (usageCount >= 20) return { label: 'Popular', variant: 'secondary' as const, icon: TrendingUp };
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Document Templates</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Create documents quickly using pre-built templates
          </p>
        </div>
        <Button onClick={onCreateTemplate} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          New Template
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory('all')}
          >
            All
          </Button>
          {TEMPLATE_CATEGORIES.map(category => (
            <Button
              key={category.value}
              variant={selectedCategory === category.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(category.value)}
            >
              {category.label}
            </Button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-2 text-sm border rounded-md bg-background"
        >
          <option value="usage">Most Used</option>
          <option value="name">Name A-Z</option>
          <option value="created">Recently Added</option>
        </select>
      </div>

      {/* Templates Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filteredTemplates.map((template, index) => {
            const categoryInfo = getCategoryInfo(template.category);
            const popularityBadge = getPopularityBadge(template.usage_count);
            const Icon = categoryInfo.icon;

            return (
              <motion.div
                key={template.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                className="transition-transform duration-200"
              >
                <Card className="relative h-full hover:shadow-lg transition-shadow duration-200">
                  {popularityBadge && (
                    <div className="absolute top-2 right-2 z-10">
                      <Badge variant={popularityBadge.variant} className="text-xs">
                        <popularityBadge.icon className="h-3 w-3 mr-1" />
                        {popularityBadge.label}
                      </Badge>
                    </div>
                  )}

                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${categoryInfo.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base leading-6">
                          {template.name}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {template.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <Badge variant="outline" className={`text-xs ${categoryInfo.color}`}>
                        {categoryInfo.label}
                      </Badge>
                      <Badge variant={template.is_active ? 'default' : 'secondary'} className="text-xs">
                        {template.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0">
                    {/* Template Stats */}
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                          <Users className="h-3 w-3" />
                          <span className="text-xs">Used</span>
                        </div>
                        <div className="font-semibold text-sm">{template.usage_count}</div>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                          <FileText className="h-3 w-3" />
                          <span className="text-xs">Fields</span>
                        </div>
                        <div className="font-semibold text-sm">{template.fields.length}</div>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span className="text-xs">Created</span>
                        </div>
                        <div className="font-semibold text-sm">
                          {format(new Date(template.created_at), 'MMM yy')}
                        </div>
                      </div>
                    </div>

                    {/* Template Fields Preview */}
                    {template.fields.length > 0 && (
                      <div className="mb-4">
                        <div className="text-xs font-medium text-muted-foreground mb-2">
                          Template Fields
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {template.fields.slice(0, 3).map(field => (
                            <Badge key={field.id} variant="outline" className="text-xs px-2 py-1">
                              {field.name}
                            </Badge>
                          ))}
                          {template.fields.length > 3 && (
                            <Badge variant="outline" className="text-xs px-2 py-1">
                              +{template.fields.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-2">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Button
                          onClick={() => handleUseTemplate(template)}
                          className="w-full"
                          size="sm"
                        >
                          <Zap className="h-4 w-4 mr-2" />
                          Use Template
                        </Button>
                      </motion.div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditTemplate(template)}
                          className="flex-1"
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDuplicateTemplate(template)}
                          className="flex-1"
                        >
                          <Copy className="h-4 w-4 mr-1" />
                          Copy
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteTemplate(template)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Last Updated */}
                    <div className="text-xs text-muted-foreground mt-3 text-center">
                      Updated {format(new Date(template.updated_at), 'MMM d, yyyy')}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredTemplates.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No templates found
          </h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery || selectedCategory !== 'all'
              ? 'Try adjusting your search or filters.'
              : 'Create your first template to get started.'}
          </p>
          {!searchQuery && selectedCategory === 'all' && (
            <Button onClick={onCreateTemplate}>
              <Plus className="h-4 w-4 mr-2" />
              Create Template
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
