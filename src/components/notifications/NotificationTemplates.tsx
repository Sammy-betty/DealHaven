// Notification templates management component

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Copy,
  TestTube,
  Eye,
  FileText,
  Send,
  Bell,
  Mail,
  Smartphone,
  MessageSquare,
  Search,
  Filter,
} from 'lucide-react';
import { 
  NotificationTemplate, 
  NotificationChannel, 
  NotificationCategory,
} from '@/lib/notifications/notification-system';
import { useNotificationTemplates } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const channelIcons: Record<NotificationChannel, React.ElementType> = {
  in_app: Bell,
  email: Mail,
  push: Smartphone,
  sms: MessageSquare,
};

const categoryOptions: { value: NotificationCategory; label: string }[] = [
  { value: 'deal_update', label: 'Deal Updates' },
  { value: 'client_activity', label: 'Client Activity' },
  { value: 'task_reminder', label: 'Task Reminders' },
  { value: 'system_alert', label: 'System Alerts' },
  { value: 'property_update', label: 'Property Updates' },
  { value: 'message', label: 'Messages' },
  { value: 'appointment', label: 'Appointments' },
];

const channelOptions: { value: NotificationChannel; label: string }[] = [
  { value: 'in_app', label: 'In-App' },
  { value: 'email', label: 'Email' },
  { value: 'push', label: 'Push' },
  { value: 'sms', label: 'SMS' },
];

interface TemplateFormData {
  name: string;
  description: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  subject?: string;
  title: string;
  content: string;
  variables: string[];
  is_active: boolean;
}

const defaultTemplate: TemplateFormData = {
  name: '',
  description: '',
  channel: 'in_app',
  category: 'deal_update',
  title: '',
  content: '',
  variables: [],
  is_active: true,
};

const commonVariables = [
  'user_name',
  'deal_title',
  'deal_value',
  'client_name',
  'property_address',
  'property_price',
  'task_title',
  'due_date',
  'agent_name',
  'company_name',
];

export const NotificationTemplates: React.FC = () => {
  const [selectedChannel, setSelectedChannel] = useState<NotificationChannel | undefined>();
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  
  const { templates, loading, saving, saveTemplate, testTemplate, refresh } = useNotificationTemplates(selectedChannel, selectedCategory);
  const { toast } = useToast();
  
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);
  const [formData, setFormData] = useState<TemplateFormData>(defaultTemplate);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<NotificationTemplate | null>(null);

  const filteredTemplates = templates.filter(template =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    template.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateTemplate = () => {
    setEditingTemplate(null);
    setFormData(defaultTemplate);
    setDialogOpen(true);
  };

  const handleEditTemplate = (template: NotificationTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description,
      channel: template.channel,
      category: template.category,
      subject: template.subject,
      title: template.title,
      content: template.content,
      variables: template.variables,
      is_active: template.is_active,
    });
    setDialogOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Template name is required',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.title.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Template title is required',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.content.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Template content is required',
        variant: 'destructive',
      });
      return;
    }

    const templateData: Partial<NotificationTemplate> = {
      ...formData,
      version: editingTemplate ? editingTemplate.version + 1 : 1,
      ...(editingTemplate && { id: editingTemplate.id }),
    };

    const result = await saveTemplate(templateData);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: `Template ${editingTemplate ? 'updated' : 'created'} successfully`,
      });
      setDialogOpen(false);
      setFormData(defaultTemplate);
      setEditingTemplate(null);
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to save template',
        variant: 'destructive',
      });
    }
  };

  const handleDuplicateTemplate = (template: NotificationTemplate) => {
    setEditingTemplate(null);
    setFormData({
      name: `${template.name} (Copy)`,
      description: template.description,
      channel: template.channel,
      category: template.category,
      subject: template.subject,
      title: template.title,
      content: template.content,
      variables: template.variables,
      is_active: false,
    });
    setDialogOpen(true);
  };

  const handlePreviewTemplate = (template: NotificationTemplate) => {
    setPreviewData(template);
    setPreviewOpen(true);
  };

  const handleTestTemplate = async (template: NotificationTemplate) => {
    const result = await testTemplate(template.id);
    
    if (result.success) {
      toast({
        title: 'Test Sent',
        description: 'Test notification sent successfully',
      });
    } else {
      toast({
        title: 'Test Failed',
        description: result.error || 'Failed to send test notification',
        variant: 'destructive',
      });
    }
  };

  const addVariable = (variable: string) => {
    if (!formData.variables.includes(variable)) {
      setFormData(prev => ({
        ...prev,
        variables: [...prev.variables, variable],
      }));
    }
  };

  const removeVariable = (variable: string) => {
    setFormData(prev => ({
      ...prev,
      variables: prev.variables.filter(v => v !== variable),
    }));
  };

  const insertVariable = (variable: string, field: 'title' | 'content' | 'subject') => {
    const placeholder = `{{${variable}}}`;
    const textarea = document.getElementById(field) as HTMLTextAreaElement | HTMLInputElement;
    
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentValue = formData[field] || '';
      const newValue = currentValue.slice(0, start) + placeholder + currentValue.slice(end);
      
      setFormData(prev => ({
        ...prev,
        [field]: newValue,
      }));
      
      // Add to variables list
      addVariable(variable);
    }
  };

  const renderPreview = () => {
    if (!previewData) return null;

    const sampleData = {
      user_name: 'John Doe',
      deal_title: 'Luxury Downtown Condo',
      deal_value: '$850,000',
      client_name: 'Sarah Johnson',
      property_address: '123 Main St, Downtown',
      property_price: '$850,000',
      task_title: 'Follow up with client',
      due_date: 'Tomorrow',
      agent_name: 'Mike Smith',
      company_name: 'DealHaven Realty',
    };

    const processTemplate = (text: string) => {
      let processed = text;
      Object.entries(sampleData).forEach(([key, value]) => {
        processed = processed.replace(new RegExp(`{{${key}}}`, 'g'), value);
      });
      return processed;
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge>{previewData.channel}</Badge>
          <Badge variant="outline">{previewData.category}</Badge>
        </div>
        
        {previewData.subject && (
          <div>
            <Label className="text-xs text-muted-foreground">Subject</Label>
            <p className="font-medium">{processTemplate(previewData.subject)}</p>
          </div>
        )}
        
        <div>
          <Label className="text-xs text-muted-foreground">Title</Label>
          <p className="font-medium">{processTemplate(previewData.title)}</p>
        </div>
        
        <div>
          <Label className="text-xs text-muted-foreground">Content</Label>
          <div className="bg-muted p-3 rounded text-sm whitespace-pre-wrap">
            {processTemplate(previewData.content)}
          </div>
        </div>
      </div>
    );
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
      {/* Header and Filters */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Notification Templates</h2>
          <p className="text-sm text-muted-foreground">
            Manage templates for different notification channels and categories
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateTemplate} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Template
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingTemplate ? 'Edit Template' : 'Create New Template'}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="basic" className="w-full">
              <TabsList>
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="content">Content</TabsTrigger>
                <TabsTrigger value="variables">Variables</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Template Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter template name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what this template is for"
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Channel</Label>
                    <Select
                      value={formData.channel}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, channel: value as NotificationChannel }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {channelOptions.map((option) => {
                          const Icon = channelIcons[option.value];
                          return (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center gap-2">
                                <Icon className="h-4 w-4" />
                                {option.label}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, category: value as NotificationCategory }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="active">Active</Label>
                  <Switch
                    id="active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                  />
                </div>
              </TabsContent>

              <TabsContent value="content" className="space-y-4">
                {(formData.channel === 'email' || formData.channel === 'sms') && (
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject Line</Label>
                    <Input
                      id="subject"
                      value={formData.subject || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                      placeholder="Enter subject line"
                    />
                    <div className="flex flex-wrap gap-1">
                      {commonVariables.slice(0, 5).map((variable) => (
                        <Button
                          key={variable}
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={() => insertVariable(variable, 'subject')}
                          className="text-xs"
                        >
                          {variable}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter notification title"
                  />
                  <div className="flex flex-wrap gap-1">
                    {commonVariables.slice(0, 5).map((variable) => (
                      <Button
                        key={variable}
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={() => insertVariable(variable, 'title')}
                        className="text-xs"
                      >
                        {variable}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="content">Content</Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Enter notification content"
                    rows={6}
                  />
                  <div className="flex flex-wrap gap-1">
                    {commonVariables.map((variable) => (
                      <Button
                        key={variable}
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={() => insertVariable(variable, 'content')}
                        className="text-xs"
                      >
                        {variable}
                      </Button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="variables" className="space-y-4">
                <div>
                  <Label>Template Variables</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Variables will be replaced with actual values when the notification is sent.
                  </p>
                  
                  <div className="space-y-2">
                    {formData.variables.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No variables added yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {formData.variables.map((variable) => (
                          <Badge key={variable} variant="outline" className="gap-1">
                            {variable}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-4 w-4 p-0"
                              onClick={() => removeVariable(variable)}
                            >
                              ×
                            </Button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <Label>Common Variables</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {commonVariables.map((variable) => (
                      <Button
                        key={variable}
                        variant="outline"
                        size="sm"
                        onClick={() => addVariable(variable)}
                        disabled={formData.variables.includes(variable)}
                      >
                        {variable}
                      </Button>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveTemplate} disabled={saving}>
                {saving ? 'Saving...' : editingTemplate ? 'Update Template' : 'Create Template'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>

        <Select value={selectedChannel || '__all__'} onValueChange={(value) => setSelectedChannel(value === '__all__' ? undefined : value as NotificationChannel)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All channels</SelectItem>
            {channelOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedCategory || '__all__'} onValueChange={(value) => setSelectedCategory(value === '__all__' ? undefined : value as NotificationCategory)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All categories</SelectItem>
            {categoryOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-6 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No templates found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery || selectedChannel || selectedCategory
                  ? 'Try adjusting your filters'
                  : 'Create your first template to get started'
                }
              </p>
              {!searchQuery && !selectedChannel && !selectedCategory && (
                <Button onClick={handleCreateTemplate} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Template
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredTemplates.map((template) => {
            const ChannelIcon = channelIcons[template.channel];
            
            return (
              <Card key={template.id} className="group hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-base">{template.name}</CardTitle>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {template.description}
                      </p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePreviewTemplate(template)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTestTemplate(template)}
                      >
                        <TestTube className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditTemplate(template)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDuplicateTemplate(template)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="gap-1">
                        <ChannelIcon className="h-3 w-3" />
                        {template.channel}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {template.category.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={template.is_active ? 'default' : 'secondary'} className="text-xs">
                        {template.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        v{template.version}
                      </span>
                    </div>
                  </div>
                  
                  {template.variables.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs text-muted-foreground mb-1">Variables:</p>
                      <div className="flex flex-wrap gap-1">
                        {template.variables.slice(0, 3).map((variable) => (
                          <code key={variable} className="text-xs bg-muted px-1 rounded">
                            {variable}
                          </code>
                        ))}
                        {template.variables.length > 3 && (
                          <span className="text-xs text-muted-foreground">
                            +{template.variables.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Template Preview</DialogTitle>
          </DialogHeader>
          {renderPreview()}
        </DialogContent>
      </Dialog>
    </div>
  );
};
