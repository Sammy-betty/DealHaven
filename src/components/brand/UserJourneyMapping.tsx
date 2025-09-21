// User journey mapping component with drag-and-drop functionality

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search,
  Copy,
  Download,
  Upload,
  ArrowRight,
  ArrowDown,
  GripVertical,
  Clock,
  Target,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Users,
  MousePointer,
  Type,
  Navigation,
  Loader,
  GitBranch,
  ExternalLink,
  Smile,
  Meh,
  Frown,
  Star,
  Lightbulb,
  Zap,
} from 'lucide-react';
import { UserJourney, JourneyStage, UserAction, SystemResponse, Touchpoint, EmotionMapping, Opportunity } from '@/lib/brand/brand-system';
import { useUserJourneys, usePersonas } from '@/hooks/useBrand';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface JourneyFormData {
  name: string;
  description: string;
  persona_id: string;
  journey_type: 'onboarding' | 'feature_adoption' | 'purchase' | 'support' | 'retention' | 'custom';
  stages: JourneyStage[];
  touchpoints: Touchpoint[];
  emotions: EmotionMapping[];
  opportunities: Opportunity[];
}

const defaultJourney: JourneyFormData = {
  name: '',
  description: '',
  persona_id: '',
  journey_type: 'onboarding',
  stages: [],
  touchpoints: [],
  emotions: [],
  opportunities: [],
};

const actionIcons = {
  click: MousePointer,
  input: Type,
  navigate: Navigation,
  wait: Clock,
  decision: GitBranch,
  external: ExternalLink,
};

const emotionIcons = {
  positive: Smile,
  neutral: Meh,
  negative: Frown,
};

const journeyTypes = [
  { value: 'onboarding', label: 'User Onboarding', description: 'First-time user experience' },
  { value: 'feature_adoption', label: 'Feature Adoption', description: 'Learning new features' },
  { value: 'purchase', label: 'Purchase Journey', description: 'Buying process' },
  { value: 'support', label: 'Support Journey', description: 'Getting help' },
  { value: 'retention', label: 'Retention Journey', description: 'Ongoing engagement' },
  { value: 'custom', label: 'Custom Journey', description: 'Custom user flow' },
];

export const UserJourneyMapping: React.FC = () => {
  const { user } = useAuth();
  const { journeys, loading, saving, createJourney, updateJourney, deleteJourney } = useUserJourneys(user?.id || '');
  const { personas } = usePersonas(user?.id || '');
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingJourney, setEditingJourney] = useState<UserJourney | null>(null);
  const [formData, setFormData] = useState<JourneyFormData>(defaultJourney);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [draggedStage, setDraggedStage] = useState<number | null>(null);

  const filteredJourneys = journeys.filter(journey =>
    journey.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    journey.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateJourney = () => {
    setEditingJourney(null);
    setFormData(defaultJourney);
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const handleEditJourney = (journey: UserJourney) => {
    setEditingJourney(journey);
    setFormData({
      name: journey.name,
      description: journey.description,
      persona_id: journey.persona_id,
      journey_type: journey.journey_type,
      stages: journey.stages || [],
      touchpoints: journey.touchpoints || [],
      emotions: journey.emotions || [],
      opportunities: journey.opportunities || [],
    });
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const handleSaveJourney = async () => {
    if (!formData.name.trim() || !formData.persona_id) {
      toast({
        title: 'Validation Error',
        description: 'Name and persona are required',
        variant: 'destructive',
      });
      return;
    }

    const journeyData = {
      ...formData,
      organization_id: user?.id,
      created_by: user?.id,
      version: '1.0',
      is_active: true,
      metrics: {
        completion_rate: 0,
        drop_off_points: [],
        satisfaction_scores: [],
        time_to_complete: 0,
        conversion_rate: 0,
      },
    };

    const result = editingJourney
      ? await updateJourney(editingJourney.id, journeyData)
      : await createJourney(journeyData);

    if (result.success) {
      toast({
        title: 'Success',
        description: `Journey ${editingJourney ? 'updated' : 'created'} successfully`,
      });
      setDialogOpen(false);
      setFormData(defaultJourney);
      setEditingJourney(null);
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to save journey',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteJourney = async (journey: UserJourney) => {
    const result = await deleteJourney(journey.id);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: 'Journey deleted successfully',
      });
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to delete journey',
        variant: 'destructive',
      });
    }
  };

  const addStage = () => {
    const newStage: JourneyStage = {
      id: `stage-${Date.now()}`,
      name: '',
      description: '',
      order: formData.stages.length,
      duration_estimate: '',
      user_actions: [],
      system_responses: [],
      success_criteria: [],
      potential_failures: [],
    };
    setFormData(prev => ({
      ...prev,
      stages: [...prev.stages, newStage],
    }));
  };

  const updateStage = (index: number, updates: Partial<JourneyStage>) => {
    setFormData(prev => ({
      ...prev,
      stages: prev.stages.map((stage, i) => 
        i === index ? { ...stage, ...updates } : stage
      ),
    }));
  };

  const removeStage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      stages: prev.stages.filter((_, i) => i !== index),
    }));
  };

  const addUserAction = (stageIndex: number) => {
    const newAction: UserAction = {
      id: `action-${Date.now()}`,
      description: '',
      action_type: 'click',
      difficulty: 'medium',
      time_estimate: '',
      tools_used: [],
    };
    updateStage(stageIndex, {
      user_actions: [...formData.stages[stageIndex].user_actions, newAction],
    });
  };

  const addTouchpoint = () => {
    const newTouchpoint: Touchpoint = {
      id: `touchpoint-${Date.now()}`,
      name: '',
      type: 'digital',
      channel: '',
      stage_id: '',
      interaction_quality: 'neutral',
      notes: '',
    };
    setFormData(prev => ({
      ...prev,
      touchpoints: [...prev.touchpoints, newTouchpoint],
    }));
  };

  const addEmotion = () => {
    const newEmotion: EmotionMapping = {
      stage_id: '',
      emotion: '',
      intensity: 5,
      trigger: '',
      impact: 'neutral',
    };
    setFormData(prev => ({
      ...prev,
      emotions: [...prev.emotions, newEmotion],
    }));
  };

  const addOpportunity = () => {
    const newOpportunity: Opportunity = {
      id: `opportunity-${Date.now()}`,
      description: '',
      stage_id: '',
      opportunity_type: 'improvement',
      impact: 'medium',
      effort: 'medium',
      priority_score: 5,
    };
    setFormData(prev => ({
      ...prev,
      opportunities: [...prev.opportunities, newOpportunity],
    }));
  };

  const handleDragStart = (index: number) => {
    setDraggedStage(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedStage === null) return;
    
    const newStages = [...formData.stages];
    const draggedItem = newStages[draggedStage];
    
    // Remove dragged item
    newStages.splice(draggedStage, 1);
    
    // Insert at new position
    newStages.splice(dropIndex, 0, draggedItem);
    
    // Update order
    const updatedStages = newStages.map((stage, index) => ({
      ...stage,
      order: index,
    }));
    
    setFormData(prev => ({
      ...prev,
      stages: updatedStages,
    }));
    
    setDraggedStage(null);
  };

  const getPersonaName = (personaId: string) => {
    const persona = personas.find(p => p.id === personaId);
    return persona ? persona.name : 'Unknown Persona';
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
          <h2 className="text-lg font-semibold">User Journey Mapping</h2>
          <p className="text-sm text-muted-foreground">
            Visualize and optimize critical user journeys
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateJourney} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Journey
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingJourney ? 'Edit Journey' : 'Create New Journey'}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="basic">Basic</TabsTrigger>
                <TabsTrigger value="stages">Stages</TabsTrigger>
                <TabsTrigger value="touchpoints">Touchpoints</TabsTrigger>
                <TabsTrigger value="emotions">Emotions</TabsTrigger>
                <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
              </TabsList>

              {/* Basic Information */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Journey Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., New User Onboarding"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Journey Type</Label>
                    <Select 
                      value={formData.journey_type} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, journey_type: value as any }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {journeyTypes.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            <div>
                              <div className="font-medium">{type.label}</div>
                              <div className="text-xs text-muted-foreground">{type.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Persona *</Label>
                  <Select 
                    value={formData.persona_id} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, persona_id: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a persona" />
                    </SelectTrigger>
                    <SelectContent>
                      {personas.map(persona => (
                        <SelectItem key={persona.id} value={persona.id}>
                          <div className="flex items-center gap-2">
                            <div>
                              <div className="font-medium">{persona.name}</div>
                              <div className="text-xs text-muted-foreground">{persona.role}</div>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe the journey and its purpose"
                    rows={3}
                  />
                </div>
              </TabsContent>

              {/* Stages */}
              <TabsContent value="stages" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Journey Stages</h3>
                  <Button onClick={addStage} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Stage
                  </Button>
                </div>

                <div className="space-y-4">
                  {formData.stages.map((stage, index) => (
                    <Card 
                      key={stage.id}
                      className="border-l-4 border-blue-500"
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
                            <Badge variant="outline">Stage {index + 1}</Badge>
                            <Input
                              value={stage.name}
                              onChange={(e) => updateStage(index, { name: e.target.value })}
                              placeholder="Stage name"
                              className="border-none p-0 h-auto font-medium"
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeStage(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      
                      <CardContent className="space-y-4">
                        <Textarea
                          value={stage.description}
                          onChange={(e) => updateStage(index, { description: e.target.value })}
                          placeholder="Describe what happens in this stage"
                          rows={2}
                        />
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Duration Estimate</Label>
                            <Input
                              value={stage.duration_estimate}
                              onChange={(e) => updateStage(index, { duration_estimate: e.target.value })}
                              placeholder="e.g., 5 minutes"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>User Actions</Label>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => addUserAction(index)}
                              className="gap-2"
                            >
                              <Plus className="h-3 w-3" />
                              Add Action
                            </Button>
                          </div>
                        </div>

                        {/* User Actions */}
                        {stage.user_actions.map((action, actionIndex) => (
                          <div key={action.id} className="border rounded p-3 space-y-2">
                            <div className="flex items-center gap-2">
                              <Select 
                                value={action.action_type} 
                                onValueChange={(value) => {
                                  const updatedActions = [...stage.user_actions];
                                  updatedActions[actionIndex] = { ...action, action_type: value as any };
                                  updateStage(index, { user_actions: updatedActions });
                                }}
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="click">Click</SelectItem>
                                  <SelectItem value="input">Input</SelectItem>
                                  <SelectItem value="navigate">Navigate</SelectItem>
                                  <SelectItem value="wait">Wait</SelectItem>
                                  <SelectItem value="decision">Decision</SelectItem>
                                  <SelectItem value="external">External</SelectItem>
                                </SelectContent>
                              </Select>
                              <Input
                                value={action.description}
                                onChange={(e) => {
                                  const updatedActions = [...stage.user_actions];
                                  updatedActions[actionIndex] = { ...action, description: e.target.value };
                                  updateStage(index, { user_actions: updatedActions });
                                }}
                                placeholder="Describe the action"
                                className="flex-1"
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const updatedActions = stage.user_actions.filter((_, i) => i !== actionIndex);
                                  updateStage(index, { user_actions: updatedActions });
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {formData.stages.length === 0 && (
                  <Card className="border-dashed">
                    <CardContent className="p-8 text-center">
                      <ArrowRight className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="font-medium mb-2">No stages yet</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Add stages to build your user journey
                      </p>
                      <Button onClick={addStage} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Add First Stage
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Touchpoints */}
              <TabsContent value="touchpoints" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Touchpoints</h3>
                  <Button onClick={addTouchpoint} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Touchpoint
                  </Button>
                </div>

                <div className="space-y-4">
                  {formData.touchpoints.map((touchpoint, index) => (
                    <Card key={touchpoint.id}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <Label>Touchpoint #{index + 1}</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setFormData(prev => ({
                              ...prev,
                              touchpoints: prev.touchpoints.filter((_, i) => i !== index)
                            }))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            value={touchpoint.name}
                            onChange={(e) => {
                              const updated = [...formData.touchpoints];
                              updated[index] = { ...touchpoint, name: e.target.value };
                              setFormData(prev => ({ ...prev, touchpoints: updated }));
                            }}
                            placeholder="Touchpoint name"
                          />
                          <Select 
                            value={touchpoint.type} 
                            onValueChange={(value) => {
                              const updated = [...formData.touchpoints];
                              updated[index] = { ...touchpoint, type: value as any };
                              setFormData(prev => ({ ...prev, touchpoints: updated }));
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="digital">Digital</SelectItem>
                              <SelectItem value="physical">Physical</SelectItem>
                              <SelectItem value="human">Human</SelectItem>
                              <SelectItem value="automated">Automated</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <Input
                          value={touchpoint.channel}
                          onChange={(e) => {
                            const updated = [...formData.touchpoints];
                            updated[index] = { ...touchpoint, channel: e.target.value };
                            setFormData(prev => ({ ...prev, touchpoints: updated }));
                          }}
                          placeholder="Channel (e.g., website, mobile app, email)"
                        />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Emotions */}
              <TabsContent value="emotions" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Emotion Mapping</h3>
                  <Button onClick={addEmotion} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Emotion
                  </Button>
                </div>

                <div className="space-y-4">
                  {formData.emotions.map((emotion, index) => (
                    <Card key={index}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <Label>Emotion #{index + 1}</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setFormData(prev => ({
                              ...prev,
                              emotions: prev.emotions.filter((_, i) => i !== index)
                            }))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <Select 
                            value={emotion.stage_id} 
                            onValueChange={(value) => {
                              const updated = [...formData.emotions];
                              updated[index] = { ...emotion, stage_id: value };
                              setFormData(prev => ({ ...prev, emotions: updated }));
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select stage" />
                            </SelectTrigger>
                            <SelectContent>
                              {formData.stages.map(stage => (
                                <SelectItem key={stage.id} value={stage.id}>
                                  {stage.name || `Stage ${stage.order + 1}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            value={emotion.emotion}
                            onChange={(e) => {
                              const updated = [...formData.emotions];
                              updated[index] = { ...emotion, emotion: e.target.value };
                              setFormData(prev => ({ ...prev, emotions: updated }));
                            }}
                            placeholder="Emotion (e.g., frustrated, excited)"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label>Intensity: {emotion.intensity}/10</Label>
                          <Slider
                            value={[emotion.intensity]}
                            onValueChange={([value]) => {
                              const updated = [...formData.emotions];
                              updated[index] = { ...emotion, intensity: value };
                              setFormData(prev => ({ ...prev, emotions: updated }));
                            }}
                            max={10}
                            min={1}
                            step={1}
                            className="w-full"
                          />
                        </div>
                        
                        <Input
                          value={emotion.trigger}
                          onChange={(e) => {
                            const updated = [...formData.emotions];
                            updated[index] = { ...emotion, trigger: e.target.value };
                            setFormData(prev => ({ ...prev, emotions: updated }));
                          }}
                          placeholder="What triggers this emotion?"
                        />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Opportunities */}
              <TabsContent value="opportunities" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Improvement Opportunities</h3>
                  <Button onClick={addOpportunity} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Opportunity
                  </Button>
                </div>

                <div className="space-y-4">
                  {formData.opportunities.map((opportunity, index) => (
                    <Card key={opportunity.id}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <Label>Opportunity #{index + 1}</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setFormData(prev => ({
                              ...prev,
                              opportunities: prev.opportunities.filter((_, i) => i !== index)
                            }))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <Textarea
                          value={opportunity.description}
                          onChange={(e) => {
                            const updated = [...formData.opportunities];
                            updated[index] = { ...opportunity, description: e.target.value };
                            setFormData(prev => ({ ...prev, opportunities: updated }));
                          }}
                          placeholder="Describe the improvement opportunity"
                          rows={2}
                        />
                        
                        <div className="grid grid-cols-3 gap-3">
                          <Select 
                            value={opportunity.opportunity_type} 
                            onValueChange={(value) => {
                              const updated = [...formData.opportunities];
                              updated[index] = { ...opportunity, opportunity_type: value as any };
                              setFormData(prev => ({ ...prev, opportunities: updated }));
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="improvement">Improvement</SelectItem>
                              <SelectItem value="innovation">Innovation</SelectItem>
                              <SelectItem value="fix">Fix</SelectItem>
                              <SelectItem value="optimization">Optimization</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select 
                            value={opportunity.impact} 
                            onValueChange={(value) => {
                              const updated = [...formData.opportunities];
                              updated[index] = { ...opportunity, impact: value as any };
                              setFormData(prev => ({ ...prev, opportunities: updated }));
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low Impact</SelectItem>
                              <SelectItem value="medium">Medium Impact</SelectItem>
                              <SelectItem value="high">High Impact</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select 
                            value={opportunity.effort} 
                            onValueChange={(value) => {
                              const updated = [...formData.opportunities];
                              updated[index] = { ...opportunity, effort: value as any };
                              setFormData(prev => ({ ...prev, opportunities: updated }));
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low Effort</SelectItem>
                              <SelectItem value="medium">Medium Effort</SelectItem>
                              <SelectItem value="high">High Effort</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveJourney} disabled={saving}>
                {saving ? 'Saving...' : editingJourney ? 'Update Journey' : 'Create Journey'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search journeys..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      {/* Journeys Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredJourneys.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-8 text-center">
              <ArrowRight className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No journeys found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery ? 'Try adjusting your search' : 'Create your first user journey to get started'}
              </p>
              {!searchQuery && (
                <Button onClick={handleCreateJourney} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Journey
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredJourneys.map((journey) => (
            <Card key={journey.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <CardTitle className="text-lg">{journey.name}</CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {journey.journey_type.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {journey.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Users className="h-3 w-3" />
                      <span>{getPersonaName(journey.persona_id)}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditJourney(journey)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteJourney(journey)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Journey Stages Preview */}
                {journey.stages && journey.stages.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <ArrowRight className="h-3 w-3" />
                      Journey Stages ({journey.stages.length})
                    </h4>
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {journey.stages.slice(0, 5).map((stage, index) => (
                        <div key={stage.id} className="flex items-center gap-1 flex-shrink-0">
                          <Badge variant="secondary" className="text-xs">
                            {stage.name || `Stage ${index + 1}`}
                          </Badge>
                          {index < Math.min(journey.stages.length - 1, 4) && (
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                          )}
                        </div>
                      ))}
                      {journey.stages.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{journey.stages.length - 5} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {/* Opportunities */}
                {journey.opportunities && journey.opportunities.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <Lightbulb className="h-3 w-3" />
                      Opportunities ({journey.opportunities.length})
                    </h4>
                    <div className="space-y-1">
                      {journey.opportunities.slice(0, 2).map((opportunity, index) => (
                        <div key={opportunity.id} className="flex items-center gap-2 text-xs">
                          <div className={cn(
                            'w-2 h-2 rounded-full',
                            opportunity.impact === 'high' ? 'bg-green-500' :
                            opportunity.impact === 'medium' ? 'bg-yellow-500' : 'bg-gray-500'
                          )} />
                          <span className="line-clamp-1">{opportunity.description}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Metrics */}
                {journey.metrics && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <TrendingUp className="h-3 w-3" />
                      Metrics
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {journey.metrics.completion_rate !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Completion:</span>
                          <span>{journey.metrics.completion_rate}%</span>
                        </div>
                      )}
                      {journey.metrics.time_to_complete !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Avg Time:</span>
                          <span>{journey.metrics.time_to_complete}m</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
