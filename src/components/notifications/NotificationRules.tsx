// Notification rules and routing management component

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
  Settings,
  Route,
  Filter,
  Clock,
  Bell,
  Mail,
  Smartphone,
  MessageSquare,
  AlertTriangle,
  Info,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { 
  NotificationRule, 
  NotificationChannel, 
  NotificationCategory, 
  NotificationPriority,
  NotificationCondition,
  NotificationSchedule,
} from '@/lib/notifications/notification-system';
import { useNotificationRules } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const channelIcons: Record<NotificationChannel, React.ElementType> = {
  in_app: Bell,
  email: Mail,
  push: Smartphone,
  sms: MessageSquare,
};

const priorityIcons: Record<NotificationPriority, React.ElementType> = {
  low: Info,
  normal: Bell,
  high: AlertTriangle,
  urgent: AlertCircle,
};

const priorityColors: Record<NotificationPriority, string> = {
  low: 'text-muted-foreground',
  normal: 'text-blue-600',
  high: 'text-orange-600',
  urgent: 'text-red-600',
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

const priorityOptions: { value: NotificationPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const operatorOptions = [
  { value: 'equals', label: 'Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'greater_than', label: 'Greater than' },
  { value: 'less_than', label: 'Less than' },
  { value: 'in', label: 'In list' },
  { value: 'not_in', label: 'Not in list' },
];

interface RuleFormData {
  name: string;
  description: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  channels: NotificationChannel[];
  conditions: NotificationCondition[];
  delivery_mode: 'real_time' | 'digest' | 'scheduled';
  schedule?: NotificationSchedule;
  is_active: boolean;
}

const defaultRule: RuleFormData = {
  name: '',
  description: '',
  category: 'deal_update',
  priority: 'normal',
  channels: ['in_app'],
  conditions: [],
  delivery_mode: 'real_time',
  is_active: true,
};

export const NotificationRules: React.FC = () => {
  const { rules, loading, saving, saveRule, refresh } = useNotificationRules();
  const { toast } = useToast();
  const [editingRule, setEditingRule] = useState<NotificationRule | null>(null);
  const [formData, setFormData] = useState<RuleFormData>(defaultRule);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleCreateRule = () => {
    setEditingRule(null);
    setFormData(defaultRule);
    setDialogOpen(true);
  };

  const handleEditRule = (rule: NotificationRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      description: rule.description,
      category: rule.category,
      priority: rule.priority,
      channels: rule.channels,
      conditions: rule.conditions,
      delivery_mode: rule.delivery_mode,
      schedule: rule.schedule,
      is_active: rule.is_active,
    });
    setDialogOpen(true);
  };

  const handleSaveRule = async () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Rule name is required',
        variant: 'destructive',
      });
      return;
    }

    const ruleData: Partial<NotificationRule> = {
      ...formData,
      ...(editingRule && { id: editingRule.id }),
    };

    const result = await saveRule(ruleData);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: `Rule ${editingRule ? 'updated' : 'created'} successfully`,
      });
      setDialogOpen(false);
      setFormData(defaultRule);
      setEditingRule(null);
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to save rule',
        variant: 'destructive',
      });
    }
  };

  const handleDuplicateRule = (rule: NotificationRule) => {
    setEditingRule(null);
    setFormData({
      name: `${rule.name} (Copy)`,
      description: rule.description,
      category: rule.category,
      priority: rule.priority,
      channels: rule.channels,
      conditions: rule.conditions,
      delivery_mode: rule.delivery_mode,
      schedule: rule.schedule,
      is_active: false, // Start disabled
    });
    setDialogOpen(true);
  };

  const addCondition = () => {
    setFormData(prev => ({
      ...prev,
      conditions: [
        ...prev.conditions,
        { field: '', operator: 'equals', value: '' },
      ],
    }));
  };

  const updateCondition = (index: number, updates: Partial<NotificationCondition>) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.map((condition, i) =>
        i === index ? { ...condition, ...updates } : condition
      ),
    }));
  };

  const removeCondition = (index: number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index),
    }));
  };

  const toggleChannel = (channel: NotificationChannel) => {
    setFormData(prev => ({
      ...prev,
      channels: prev.channels.includes(channel)
        ? prev.channels.filter(c => c !== channel)
        : [...prev.channels, channel],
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
          <h2 className="text-lg font-semibold">Notification Rules</h2>
          <p className="text-sm text-muted-foreground">
            Configure when and how notifications are sent
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateRule} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingRule ? 'Edit Rule' : 'Create New Rule'}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs defaultValue="basic" className="w-full">
              <TabsList>
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="conditions">Conditions</TabsTrigger>
                <TabsTrigger value="delivery">Delivery</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Rule Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter rule name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what this rule does"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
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

                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as NotificationPriority }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Channels</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {channelOptions.map((channel) => {
                      const Icon = channelIcons[channel.value];
                      const isSelected = formData.channels.includes(channel.value);
                      
                      return (
                        <Button
                          key={channel.value}
                          variant={isSelected ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => toggleChannel(channel.value)}
                          className="justify-start gap-2"
                        >
                          <Icon className="h-4 w-4" />
                          {channel.label}
                        </Button>
                      );
                    })}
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

              <TabsContent value="conditions" className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Conditions</Label>
                    <Button variant="outline" size="sm" onClick={addCondition}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Condition
                    </Button>
                  </div>
                  
                  {formData.conditions.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No conditions set. This rule will apply to all notifications in the selected category.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {formData.conditions.map((condition, index) => (
                        <div key={index} className="flex items-center gap-2 p-3 border rounded">
                          <Input
                            placeholder="Field name"
                            value={condition.field}
                            onChange={(e) => updateCondition(index, { field: e.target.value })}
                            className="flex-1"
                          />
                          
                          <Select
                            value={condition.operator}
                            onValueChange={(value) => updateCondition(index, { operator: value as any })}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {operatorOptions.map((op) => (
                                <SelectItem key={op.value} value={op.value}>
                                  {op.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          <Input
                            placeholder="Value"
                            value={String(condition.value)}
                            onChange={(e) => updateCondition(index, { value: e.target.value })}
                            className="flex-1"
                          />
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeCondition(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="delivery" className="space-y-4">
                <div className="space-y-2">
                  <Label>Delivery Mode</Label>
                  <Select
                    value={formData.delivery_mode}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, delivery_mode: value as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="real_time">Real-time</SelectItem>
                      <SelectItem value="digest">Digest</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.delivery_mode === 'digest' && (
                  <div className="space-y-2">
                    <Label>Digest Frequency</Label>
                    <Select
                      value={formData.schedule?.digest_frequency || 'daily'}
                      onValueChange={(value) => setFormData(prev => ({
                        ...prev,
                        schedule: { ...prev.schedule, digest_frequency: value as any, type: 'digest' }
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveRule} disabled={saving}>
                {saving ? 'Saving...' : editingRule ? 'Update Rule' : 'Create Rule'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Rules List */}
      <div className="space-y-4">
        {rules.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <Route className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No notification rules</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create your first rule to start customizing notification delivery
              </p>
              <Button onClick={handleCreateRule} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Rule
              </Button>
            </CardContent>
          </Card>
        ) : (
          rules.map((rule) => {
            const PriorityIcon = priorityIcons[rule.priority];
            
            return (
              <Card key={rule.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium">{rule.name}</h3>
                        <Badge variant={rule.is_active ? 'default' : 'secondary'}>
                          {rule.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        <PriorityIcon className={cn('h-4 w-4', priorityColors[rule.priority])} />
                      </div>
                      
                      <p className="text-sm text-muted-foreground">{rule.description}</p>
                      
                      <div className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <Filter className="h-3 w-3" />
                          {rule.category.replace('_', ' ')}
                        </span>
                        
                        <span className="flex items-center gap-1">
                          <Route className="h-3 w-3" />
                          {rule.channels.length} channels
                        </span>
                        
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {rule.delivery_mode.replace('_', ' ')}
                        </span>
                        
                        {rule.conditions.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Settings className="h-3 w-3" />
                            {rule.conditions.length} conditions
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {rule.channels.map((channel) => {
                          const Icon = channelIcons[channel];
                          return (
                            <Badge key={channel} variant="outline" className="text-xs">
                              <Icon className="h-3 w-3 mr-1" />
                              {channel}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditRule(rule)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDuplicateRule(rule)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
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
