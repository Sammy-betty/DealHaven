// Personas management component with interactive cards

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  Plus, 
  Edit, 
  Trash2, 
  User,
  Users,
  Briefcase,
  Heart,
  Target,
  AlertTriangle,
  Smartphone,
  Search,
  Copy,
  Download,
  Upload,
  MessageSquare,
  Star,
  TrendingUp,
  Clock,
  MapPin,
  GraduationCap,
  DollarSign,
} from 'lucide-react';
import { UserPersona, Demographics, Psychographics, BehavioralPatterns, GoalsAndMotivations, PainPoint, TechnologyComfort } from '@/lib/brand/brand-system';
import { usePersonas } from '@/hooks/useBrand';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface PersonaFormData {
  name: string;
  role: string;
  avatar_url?: string;
  demographics: Demographics;
  psychographics: Psychographics;
  behavioral_patterns: BehavioralPatterns;
  goals_and_motivations: GoalsAndMotivations;
  pain_points: PainPoint[];
  technology_comfort: TechnologyComfort;
  quotes: string[];
}

const defaultPersona: PersonaFormData = {
  name: '',
  role: '',
  avatar_url: '',
  demographics: {
    age_range: '',
    location: '',
    education: '',
    income_level: '',
    job_title: '',
    industry: '',
    company_size: '',
  },
  psychographics: {
    personality_traits: [],
    values: [],
    interests: [],
    lifestyle: [],
    decision_making_style: 'analytical',
  },
  behavioral_patterns: {
    digital_behavior: {
      primary_devices: [],
      preferred_platforms: [],
      usage_frequency: {},
      feature_adoption: 'mainstream',
    },
    communication_preferences: {
      channels: [],
      tone_preference: 'professional',
      response_time_expectations: '',
      information_density: 'moderate',
    },
    work_patterns: {
      schedule: '',
      work_environment: '',
      collaboration_style: '',
      task_management_approach: '',
    },
    purchasing_behavior: {
      research_depth: 'moderate',
      decision_factors: [],
      influence_sources: [],
      budget_considerations: '',
    },
  },
  goals_and_motivations: {
    primary_goals: [],
    secondary_goals: [],
    motivations: [],
    success_metrics: [],
  },
  pain_points: [],
  technology_comfort: {
    overall_level: 'intermediate',
    learning_preference: 'guided',
    frustration_triggers: [],
    preferred_help_format: [],
  },
  quotes: [],
};

const personalityTraits = [
  'Analytical', 'Creative', 'Detail-oriented', 'Collaborative', 'Independent',
  'Patient', 'Results-driven', 'Innovative', 'Practical', 'Empathetic',
  'Organized', 'Flexible', 'Curious', 'Decisive', 'Supportive',
];

const values = [
  'Efficiency', 'Quality', 'Innovation', 'Collaboration', 'Growth',
  'Security', 'Transparency', 'Sustainability', 'Work-life balance', 'Recognition',
  'Autonomy', 'Learning', 'Impact', 'Relationships', 'Excellence',
];

const interests = [
  'Technology', 'Business strategy', 'Data analysis', 'Design', 'Marketing',
  'Finance', 'Leadership', 'Training', 'Automation', 'Productivity',
  'Industry trends', 'Best practices', 'Networking', 'Innovation', 'Problem-solving',
];

export const PersonasManagement: React.FC = () => {
  const { user } = useAuth();
  const { personas, loading, saving, createPersona, updatePersona, deletePersona } = usePersonas(user?.id || '');
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingPersona, setEditingPersona] = useState<UserPersona | null>(null);
  const [formData, setFormData] = useState<PersonaFormData>(defaultPersona);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  const filteredPersonas = personas.filter(persona =>
    persona.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    persona.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreatePersona = () => {
    setEditingPersona(null);
    setFormData(defaultPersona);
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const handleEditPersona = (persona: UserPersona) => {
    setEditingPersona(persona);
    setFormData({
      name: persona.name,
      role: persona.role,
      avatar_url: persona.avatar_url,
      demographics: persona.demographics,
      psychographics: persona.psychographics,
      behavioral_patterns: persona.behavioral_patterns,
      goals_and_motivations: persona.goals_and_motivations,
      pain_points: persona.pain_points,
      technology_comfort: persona.technology_comfort,
      quotes: persona.quotes,
    });
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const handleSavePersona = async () => {
    if (!formData.name.trim() || !formData.role.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Name and role are required',
        variant: 'destructive',
      });
      return;
    }

    const personaData = {
      ...formData,
      organization_id: user?.id,
      created_by: user?.id,
    };

    const result = editingPersona
      ? await updatePersona(editingPersona.id, personaData)
      : await createPersona(personaData);

    if (result.success) {
      toast({
        title: 'Success',
        description: `Persona ${editingPersona ? 'updated' : 'created'} successfully`,
      });
      setDialogOpen(false);
      setFormData(defaultPersona);
      setEditingPersona(null);
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to save persona',
        variant: 'destructive',
      });
    }
  };

  const handleDeletePersona = async (persona: UserPersona) => {
    const result = await deletePersona(persona.id);
    
    if (result.success) {
      toast({
        title: 'Success',
        description: 'Persona deleted successfully',
      });
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to delete persona',
        variant: 'destructive',
      });
    }
  };

  const handleDuplicatePersona = (persona: UserPersona) => {
    setEditingPersona(null);
    setFormData({
      name: `${persona.name} (Copy)`,
      role: persona.role,
      avatar_url: persona.avatar_url,
      demographics: persona.demographics,
      psychographics: persona.psychographics,
      behavioral_patterns: persona.behavioral_patterns,
      goals_and_motivations: persona.goals_and_motivations,
      pain_points: persona.pain_points,
      technology_comfort: persona.technology_comfort,
      quotes: persona.quotes,
    });
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const addArrayItem = (field: string, item: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...(prev[field as keyof PersonaFormData] as string[]), item],
    }));
  };

  const removeArrayItem = (field: string, index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field as keyof PersonaFormData] as string[]).filter((_, i) => i !== index),
    }));
  };

  const addPainPoint = () => {
    const newPainPoint: PainPoint = {
      description: '',
      severity: 'medium',
      frequency: 'sometimes',
      context: '',
      current_workarounds: [],
    };
    setFormData(prev => ({
      ...prev,
      pain_points: [...prev.pain_points, newPainPoint],
    }));
  };

  const updatePainPoint = (index: number, updates: Partial<PainPoint>) => {
    setFormData(prev => ({
      ...prev,
      pain_points: prev.pain_points.map((point, i) => 
        i === index ? { ...point, ...updates } : point
      ),
    }));
  };

  const removePainPoint = (index: number) => {
    setFormData(prev => ({
      ...prev,
      pain_points: prev.pain_points.filter((_, i) => i !== index),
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
          <h2 className="text-lg font-semibold">User Personas</h2>
          <p className="text-sm text-muted-foreground">
            Create and manage detailed user personas for product alignment
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreatePersona} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Persona
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingPersona ? 'Edit Persona' : 'Create New Persona'}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="basic">Basic</TabsTrigger>
                <TabsTrigger value="demographics">Demographics</TabsTrigger>
                <TabsTrigger value="psychographics">Psychology</TabsTrigger>
                <TabsTrigger value="behavior">Behavior</TabsTrigger>
                <TabsTrigger value="goals">Goals</TabsTrigger>
                <TabsTrigger value="pain-points">Pain Points</TabsTrigger>
              </TabsList>

              {/* Basic Information */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Sarah Johnson"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role *</Label>
                    <Input
                      id="role"
                      value={formData.role}
                      onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
                      placeholder="e.g., Sales Manager"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="avatar">Avatar URL</Label>
                  <Input
                    id="avatar"
                    value={formData.avatar_url || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, avatar_url: e.target.value }))}
                    placeholder="https://example.com/avatar.jpg"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Technology Comfort</Label>
                  <Select 
                    value={formData.technology_comfort.overall_level} 
                    onValueChange={(value) => setFormData(prev => ({
                      ...prev,
                      technology_comfort: { ...prev.technology_comfort, overall_level: value as any }
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Quotes</Label>
                  {formData.quotes.map((quote, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={quote}
                        onChange={(e) => {
                          const newQuotes = [...formData.quotes];
                          newQuotes[index] = e.target.value;
                          setFormData(prev => ({ ...prev, quotes: newQuotes }));
                        }}
                        placeholder="A quote that represents this persona"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeArrayItem('quotes', index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    onClick={() => addArrayItem('quotes', '')}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Quote
                  </Button>
                </div>
              </TabsContent>

              {/* Demographics */}
              <TabsContent value="demographics" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Age Range</Label>
                    <Input
                      value={formData.demographics.age_range}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        demographics: { ...prev.demographics, age_range: e.target.value }
                      }))}
                      placeholder="e.g., 25-35"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Input
                      value={formData.demographics.location}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        demographics: { ...prev.demographics, location: e.target.value }
                      }))}
                      placeholder="e.g., San Francisco, CA"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Education</Label>
                    <Input
                      value={formData.demographics.education}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        demographics: { ...prev.demographics, education: e.target.value }
                      }))}
                      placeholder="e.g., Bachelor's in Business"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Income Level</Label>
                    <Input
                      value={formData.demographics.income_level}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        demographics: { ...prev.demographics, income_level: e.target.value }
                      }))}
                      placeholder="e.g., $80k-$120k"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Job Title</Label>
                    <Input
                      value={formData.demographics.job_title}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        demographics: { ...prev.demographics, job_title: e.target.value }
                      }))}
                      placeholder="e.g., Senior Sales Manager"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Industry</Label>
                    <Input
                      value={formData.demographics.industry}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        demographics: { ...prev.demographics, industry: e.target.value }
                      }))}
                      placeholder="e.g., Real Estate"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Company Size</Label>
                  <Input
                    value={formData.demographics.company_size}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      demographics: { ...prev.demographics, company_size: e.target.value }
                    }))}
                    placeholder="e.g., 50-200 employees"
                  />
                </div>
              </TabsContent>

              {/* Psychographics */}
              <TabsContent value="psychographics" className="space-y-4">
                <div className="space-y-2">
                  <Label>Personality Traits</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {personalityTraits.map(trait => (
                      <Badge
                        key={trait}
                        variant={formData.psychographics.personality_traits.includes(trait) ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => {
                          const traits = formData.psychographics.personality_traits;
                          if (traits.includes(trait)) {
                            setFormData(prev => ({
                              ...prev,
                              psychographics: {
                                ...prev.psychographics,
                                personality_traits: traits.filter(t => t !== trait)
                              }
                            }));
                          } else {
                            setFormData(prev => ({
                              ...prev,
                              psychographics: {
                                ...prev.psychographics,
                                personality_traits: [...traits, trait]
                              }
                            }));
                          }
                        }}
                      >
                        {trait}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Values</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {values.map(value => (
                      <Badge
                        key={value}
                        variant={formData.psychographics.values.includes(value) ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => {
                          const currentValues = formData.psychographics.values;
                          if (currentValues.includes(value)) {
                            setFormData(prev => ({
                              ...prev,
                              psychographics: {
                                ...prev.psychographics,
                                values: currentValues.filter(v => v !== value)
                              }
                            }));
                          } else {
                            setFormData(prev => ({
                              ...prev,
                              psychographics: {
                                ...prev.psychographics,
                                values: [...currentValues, value]
                              }
                            }));
                          }
                        }}
                      >
                        {value}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Interests</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {interests.map(interest => (
                      <Badge
                        key={interest}
                        variant={formData.psychographics.interests.includes(interest) ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => {
                          const currentInterests = formData.psychographics.interests;
                          if (currentInterests.includes(interest)) {
                            setFormData(prev => ({
                              ...prev,
                              psychographics: {
                                ...prev.psychographics,
                                interests: currentInterests.filter(i => i !== interest)
                              }
                            }));
                          } else {
                            setFormData(prev => ({
                              ...prev,
                              psychographics: {
                                ...prev.psychographics,
                                interests: [...currentInterests, interest]
                              }
                            }));
                          }
                        }}
                      >
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Decision Making Style</Label>
                  <Select 
                    value={formData.psychographics.decision_making_style} 
                    onValueChange={(value) => setFormData(prev => ({
                      ...prev,
                      psychographics: { ...prev.psychographics, decision_making_style: value as any }
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="analytical">Analytical</SelectItem>
                      <SelectItem value="intuitive">Intuitive</SelectItem>
                      <SelectItem value="collaborative">Collaborative</SelectItem>
                      <SelectItem value="decisive">Decisive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </TabsContent>

              {/* Pain Points */}
              <TabsContent value="pain-points" className="space-y-4">
                <div className="space-y-4">
                  {formData.pain_points.map((painPoint, index) => (
                    <Card key={index}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <Label>Pain Point #{index + 1}</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePainPoint(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <Textarea
                          value={painPoint.description}
                          onChange={(e) => updatePainPoint(index, { description: e.target.value })}
                          placeholder="Describe the pain point"
                        />
                        
                        <div className="grid grid-cols-3 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Severity</Label>
                            <Select 
                              value={painPoint.severity} 
                              onValueChange={(value) => updatePainPoint(index, { severity: value as any })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="space-y-1">
                            <Label className="text-xs">Frequency</Label>
                            <Select 
                              value={painPoint.frequency} 
                              onValueChange={(value) => updatePainPoint(index, { frequency: value as any })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="rarely">Rarely</SelectItem>
                                <SelectItem value="sometimes">Sometimes</SelectItem>
                                <SelectItem value="often">Often</SelectItem>
                                <SelectItem value="always">Always</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="space-y-1">
                            <Label className="text-xs">Context</Label>
                            <Input
                              value={painPoint.context}
                              onChange={(e) => updatePainPoint(index, { context: e.target.value })}
                              placeholder="When does this occur?"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  
                  <Button
                    variant="outline"
                    onClick={addPainPoint}
                    className="gap-2 w-full"
                  >
                    <Plus className="h-4 w-4" />
                    Add Pain Point
                  </Button>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSavePersona} disabled={saving}>
                {saving ? 'Saving...' : editingPersona ? 'Update Persona' : 'Create Persona'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search personas..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      {/* Personas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPersonas.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-8 text-center">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No personas found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery ? 'Try adjusting your search' : 'Create your first persona to get started'}
              </p>
              {!searchQuery && (
                <Button onClick={handleCreatePersona} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Persona
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredPersonas.map((persona) => (
            <Card key={persona.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={persona.avatar_url} />
                      <AvatarFallback>
                        {persona.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg">{persona.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{persona.role}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <Smartphone className="h-3 w-3" />
                        <span className="text-xs text-muted-foreground capitalize">
                          {persona.technology_comfort?.overall_level || 'Not specified'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditPersona(persona)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicatePersona(persona)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeletePersona(persona)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Demographics */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <MapPin className="h-3 w-3" />
                    Demographics
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {persona.demographics?.age_range && (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {persona.demographics.age_range}
                      </div>
                    )}
                    {persona.demographics?.location && (
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {persona.demographics.location}
                      </div>
                    )}
                    {persona.demographics?.education && (
                      <div className="flex items-center gap-1">
                        <GraduationCap className="h-3 w-3" />
                        {persona.demographics.education}
                      </div>
                    )}
                    {persona.demographics?.income_level && (
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        {persona.demographics.income_level}
                      </div>
                    )}
                  </div>
                </div>

                {/* Personality Traits */}
                {persona.psychographics?.personality_traits?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <Heart className="h-3 w-3" />
                      Personality
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {persona.psychographics.personality_traits.slice(0, 3).map((trait) => (
                        <Badge key={trait} variant="secondary" className="text-xs">
                          {trait}
                        </Badge>
                      ))}
                      {persona.psychographics.personality_traits.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{persona.psychographics.personality_traits.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {/* Goals */}
                {persona.goals_and_motivations?.primary_goals?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <Target className="h-3 w-3" />
                      Primary Goals
                    </h4>
                    <div className="space-y-1">
                      {persona.goals_and_motivations.primary_goals.slice(0, 2).map((goal, index) => (
                        <div key={index} className="flex items-center gap-2 text-xs">
                          <div className={cn(
                            'w-2 h-2 rounded-full',
                            goal.priority === 'high' ? 'bg-red-500' :
                            goal.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                          )} />
                          <span className="line-clamp-1">{goal.description}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pain Points */}
                {persona.pain_points?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <AlertTriangle className="h-3 w-3" />
                      Pain Points ({persona.pain_points.length})
                    </h4>
                    <div className="space-y-1">
                      {persona.pain_points.slice(0, 2).map((pain, index) => (
                        <div key={index} className="flex items-center gap-2 text-xs">
                          <div className={cn(
                            'w-2 h-2 rounded-full',
                            pain.severity === 'high' ? 'bg-red-500' :
                            pain.severity === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                          )} />
                          <span className="line-clamp-1">{pain.description}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quote */}
                {persona.quotes?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <MessageSquare className="h-3 w-3" />
                      Quote
                    </h4>
                    <blockquote className="text-xs italic text-muted-foreground border-l-2 border-muted pl-3">
                      "{persona.quotes[0]}"
                    </blockquote>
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
