// Brand guidelines component for managing brand foundations

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search,
  Copy,
  Download,
  Upload,
  Palette,
  Type,
  Image,
  Volume2,
  Ruler,
  Grid,
  Eye,
  CheckCircle,
  XCircle,
  Lightbulb,
  Star,
} from 'lucide-react';
import { BrandGuidelines, ColorPalette, TypographySettings, LogoGuidelines, ToneOfVoice } from '@/lib/brand/brand-system';
import { useBrandGuidelines, useBrandAssets } from '@/hooks/useBrand';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface GuidelinesFormData {
  name: string;
  version: string;
  description: string;
  primary_colors: ColorPalette;
  secondary_colors: ColorPalette;
  typography: TypographySettings;
  logo_guidelines: LogoGuidelines;
  tone_of_voice: ToneOfVoice;
  spacing_rules: any;
  component_library: any[];
}

const defaultGuidelines: GuidelinesFormData = {
  name: '',
  version: '1.0',
  description: '',
  primary_colors: {
    primary: '#3b82f6',
    secondary: '#64748b',
    accent: '#10b981',
    neutral: ['#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8'],
    semantic: {
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      info: '#3b82f6',
    },
  },
  secondary_colors: {
    primary: '#8b5cf6',
    secondary: '#06b6d4',
    accent: '#f59e0b',
    neutral: ['#fafafa', '#f4f4f5', '#e4e4e7', '#d4d4d8', '#a1a1aa'],
    semantic: {
      success: '#22c55e',
      warning: '#eab308',
      error: '#dc2626',
      info: '#0ea5e9',
    },
  },
  typography: {
    primary_font: {
      name: 'Inter',
      family: 'Inter, system-ui, sans-serif',
      weights: [300, 400, 500, 600, 700],
      fallbacks: ['system-ui', 'sans-serif'],
      source_url: 'https://fonts.google.com/specimen/Inter',
    },
    secondary_font: {
      name: 'JetBrains Mono',
      family: 'JetBrains Mono, monospace',
      weights: [400, 500, 700],
      fallbacks: ['Consolas', 'Monaco', 'monospace'],
      source_url: 'https://fonts.google.com/specimen/JetBrains+Mono',
    },
    heading_scale: {
      h1: '2.5rem',
      h2: '2rem',
      h3: '1.5rem',
      h4: '1.25rem',
      h5: '1.125rem',
      h6: '1rem',
    },
    body_sizes: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
    },
    line_heights: {
      tight: '1.25',
      normal: '1.5',
      relaxed: '1.625',
      loose: '2',
    },
  },
  logo_guidelines: {
    primary_logo_url: '',
    logo_variations: [],
    minimum_size: { width: 120, height: 40 },
    clear_space: 16,
    usage_dos: [
      'Use on light backgrounds',
      'Maintain minimum size requirements',
      'Ensure sufficient clear space',
      'Use original colors when possible',
    ],
    usage_donts: [
      'Don\'t stretch or distort',
      'Don\'t use on busy backgrounds',
      'Don\'t change colors without approval',
      'Don\'t place too close to other elements',
    ],
    color_variations: ['full-color', 'monochrome', 'white', 'black'],
  },
  tone_of_voice: {
    personality_traits: ['Professional', 'Approachable', 'Knowledgeable', 'Helpful'],
    writing_style: {
      formality: 'professional',
      perspective: 'second',
      tense: 'present',
      active_voice: true,
    },
    vocabulary: {
      preferred_terms: {
        'click': 'select',
        'login': 'sign in',
        'signup': 'sign up',
        'website': 'platform',
      },
      avoided_terms: ['guys', 'ninja', 'rockstar', 'guru'],
      industry_jargon_level: 'minimal',
    },
    examples: [
      {
        context: 'Welcome message',
        good_example: 'Welcome to DealHaven! Let\'s help you manage your real estate business more effectively.',
        bad_example: 'Hey there! Ready to become a real estate ninja with our awesome platform?',
        explanation: 'The good example is professional yet welcoming, while the bad example uses casual slang.',
      },
    ],
  },
  spacing_rules: {
    base_unit: 8,
    scale_factor: 1.5,
    component_spacing: {
      buttons: { padding: '12px 24px', margin: '8px' },
      cards: { padding: '24px', margin: '16px' },
      forms: { field_spacing: '16px', section_spacing: '32px' },
      navigation: { item_spacing: '12px', section_spacing: '24px' },
    },
    layout_grid: {
      columns: 12,
      gutter: '24px',
      margin: '16px',
      breakpoints: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
    },
  },
  component_library: [],
};

const personalityTraits = [
  'Professional', 'Approachable', 'Knowledgeable', 'Helpful', 'Innovative',
  'Trustworthy', 'Friendly', 'Authoritative', 'Empathetic', 'Confident',
  'Clear', 'Concise', 'Encouraging', 'Supportive', 'Expert',
];

export const BrandGuidelines: React.FC = () => {
  const { user } = useAuth();
  const { guidelines, loading, saving, createGuidelines, updateGuidelines } = useBrandGuidelines(user?.id || '');
  const { assets } = useBrandAssets(user?.id || '');
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingGuidelines, setEditingGuidelines] = useState<BrandGuidelines | null>(null);
  const [formData, setFormData] = useState<GuidelinesFormData>(defaultGuidelines);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  const filteredGuidelines = guidelines.filter(guideline =>
    guideline.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    guideline.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateGuidelines = () => {
    setEditingGuidelines(null);
    setFormData(defaultGuidelines);
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const handleEditGuidelines = (guideline: BrandGuidelines) => {
    setEditingGuidelines(guideline);
    setFormData({
      name: guideline.name,
      version: guideline.version,
      description: guideline.description,
      primary_colors: guideline.primary_colors,
      secondary_colors: guideline.secondary_colors,
      typography: guideline.typography,
      logo_guidelines: guideline.logo_guidelines,
      tone_of_voice: guideline.tone_of_voice,
      spacing_rules: guideline.spacing_rules,
      component_library: guideline.component_library,
    });
    setActiveTab('basic');
    setDialogOpen(true);
  };

  const handleSaveGuidelines = async () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Name is required',
        variant: 'destructive',
      });
      return;
    }

    const guidelinesData = {
      ...formData,
      organization_id: user?.id,
      created_by: user?.id,
      is_active: true,
    };

    const result = editingGuidelines
      ? await updateGuidelines(editingGuidelines.id, guidelinesData)
      : await createGuidelines(guidelinesData);

    if (result.success) {
      toast({
        title: 'Success',
        description: `Guidelines ${editingGuidelines ? 'updated' : 'created'} successfully`,
      });
      setDialogOpen(false);
      setFormData(defaultGuidelines);
      setEditingGuidelines(null);
    } else {
      toast({
        title: 'Error',
        description: result.error || 'Failed to save guidelines',
        variant: 'destructive',
      });
    }
  };

  const ColorSwatch: React.FC<{ color: string; label: string }> = ({ color, label }) => (
    <div className="flex items-center gap-2">
      <div 
        className="w-8 h-8 rounded border-2 border-border"
        style={{ backgroundColor: color }}
      />
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{color}</div>
      </div>
    </div>
  );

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
          <h2 className="text-lg font-semibold">Brand Guidelines</h2>
          <p className="text-sm text-muted-foreground">
            Define and maintain your brand foundations
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateGuidelines} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Guidelines
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingGuidelines ? 'Edit Guidelines' : 'Create Brand Guidelines'}
              </DialogTitle>
            </DialogHeader>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="basic">Basic</TabsTrigger>
                <TabsTrigger value="colors">Colors</TabsTrigger>
                <TabsTrigger value="typography">Typography</TabsTrigger>
                <TabsTrigger value="logos">Logos</TabsTrigger>
                <TabsTrigger value="tone">Tone</TabsTrigger>
                <TabsTrigger value="spacing">Spacing</TabsTrigger>
              </TabsList>

              {/* Basic Information */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Guidelines Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., DealHaven Brand Guidelines"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="version">Version</Label>
                    <Input
                      id="version"
                      value={formData.version}
                      onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                      placeholder="e.g., 2.1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe the purpose and scope of these brand guidelines"
                    rows={3}
                  />
                </div>
              </TabsContent>

              {/* Colors */}
              <TabsContent value="colors" className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Primary Colors</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Primary</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.primary}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { ...prev.primary_colors, primary: e.target.value }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.primary}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { ...prev.primary_colors, primary: e.target.value }
                          }))}
                          placeholder="#3b82f6"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Secondary</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.secondary}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { ...prev.primary_colors, secondary: e.target.value }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.secondary}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { ...prev.primary_colors, secondary: e.target.value }
                          }))}
                          placeholder="#64748b"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Accent</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.accent}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { ...prev.primary_colors, accent: e.target.value }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.accent}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { ...prev.primary_colors, accent: e.target.value }
                          }))}
                          placeholder="#10b981"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Semantic Colors</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Success</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.semantic.success}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, success: e.target.value }
                            }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.semantic.success}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, success: e.target.value }
                            }
                          }))}
                          placeholder="#10b981"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Warning</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.semantic.warning}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, warning: e.target.value }
                            }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.semantic.warning}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, warning: e.target.value }
                            }
                          }))}
                          placeholder="#f59e0b"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Error</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.semantic.error}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, error: e.target.value }
                            }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.semantic.error}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, error: e.target.value }
                            }
                          }))}
                          placeholder="#ef4444"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Info</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={formData.primary_colors.semantic.info}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, info: e.target.value }
                            }
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={formData.primary_colors.semantic.info}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            primary_colors: { 
                              ...prev.primary_colors, 
                              semantic: { ...prev.primary_colors.semantic, info: e.target.value }
                            }
                          }))}
                          placeholder="#3b82f6"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Typography */}
              <TabsContent value="typography" className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Primary Font</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Font Name</Label>
                      <Input
                        value={formData.typography.primary_font.name}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          typography: {
                            ...prev.typography,
                            primary_font: { ...prev.typography.primary_font, name: e.target.value }
                          }
                        }))}
                        placeholder="Inter"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Font Family</Label>
                      <Input
                        value={formData.typography.primary_font.family}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          typography: {
                            ...prev.typography,
                            primary_font: { ...prev.typography.primary_font, family: e.target.value }
                          }
                        }))}
                        placeholder="Inter, system-ui, sans-serif"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Source URL</Label>
                    <Input
                      value={formData.typography.primary_font.source_url || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        typography: {
                          ...prev.typography,
                          primary_font: { ...prev.typography.primary_font, source_url: e.target.value }
                        }
                      }))}
                      placeholder="https://fonts.google.com/specimen/Inter"
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Heading Scale</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {Object.entries(formData.typography.heading_scale).map(([heading, size]) => (
                      <div key={heading} className="space-y-2">
                        <Label>{heading.toUpperCase()}</Label>
                        <Input
                          value={size}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            typography: {
                              ...prev.typography,
                              heading_scale: { ...prev.typography.heading_scale, [heading]: e.target.value }
                            }
                          }))}
                          placeholder="2rem"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* Logo Guidelines */}
              <TabsContent value="logos" className="space-y-4">
                <div className="space-y-2">
                  <Label>Primary Logo URL</Label>
                  <Input
                    value={formData.logo_guidelines.primary_logo_url}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      logo_guidelines: { ...prev.logo_guidelines, primary_logo_url: e.target.value }
                    }))}
                    placeholder="https://example.com/logo.svg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Minimum Width (px)</Label>
                    <Input
                      type="number"
                      value={formData.logo_guidelines.minimum_size.width}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        logo_guidelines: { 
                          ...prev.logo_guidelines, 
                          minimum_size: { ...prev.logo_guidelines.minimum_size, width: parseInt(e.target.value) || 0 }
                        }
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Minimum Height (px)</Label>
                    <Input
                      type="number"
                      value={formData.logo_guidelines.minimum_size.height}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        logo_guidelines: { 
                          ...prev.logo_guidelines, 
                          minimum_size: { ...prev.logo_guidelines.minimum_size, height: parseInt(e.target.value) || 0 }
                        }
                      }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Clear Space (px)</Label>
                  <Input
                    type="number"
                    value={formData.logo_guidelines.clear_space}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      logo_guidelines: { ...prev.logo_guidelines, clear_space: parseInt(e.target.value) || 0 }
                    }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Usage Do's</Label>
                    {formData.logo_guidelines.usage_dos.map((item, index) => (
                      <div key={index} className="flex gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <Input
                          value={item}
                          onChange={(e) => {
                            const newDos = [...formData.logo_guidelines.usage_dos];
                            newDos[index] = e.target.value;
                            setFormData(prev => ({
                              ...prev,
                              logo_guidelines: { ...prev.logo_guidelines, usage_dos: newDos }
                            }));
                          }}
                          placeholder="Usage guideline"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const newDos = formData.logo_guidelines.usage_dos.filter((_, i) => i !== index);
                            setFormData(prev => ({
                              ...prev,
                              logo_guidelines: { ...prev.logo_guidelines, usage_dos: newDos }
                            }));
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFormData(prev => ({
                        ...prev,
                        logo_guidelines: { 
                          ...prev.logo_guidelines, 
                          usage_dos: [...prev.logo_guidelines.usage_dos, '']
                        }
                      }))}
                      className="gap-2"
                    >
                      <Plus className="h-3 w-3" />
                      Add Do
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label>Usage Don'ts</Label>
                    {formData.logo_guidelines.usage_donts.map((item, index) => (
                      <div key={index} className="flex gap-2">
                        <XCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                        <Input
                          value={item}
                          onChange={(e) => {
                            const newDonts = [...formData.logo_guidelines.usage_donts];
                            newDonts[index] = e.target.value;
                            setFormData(prev => ({
                              ...prev,
                              logo_guidelines: { ...prev.logo_guidelines, usage_donts: newDonts }
                            }));
                          }}
                          placeholder="Usage guideline"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const newDonts = formData.logo_guidelines.usage_donts.filter((_, i) => i !== index);
                            setFormData(prev => ({
                              ...prev,
                              logo_guidelines: { ...prev.logo_guidelines, usage_donts: newDonts }
                            }));
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFormData(prev => ({
                        ...prev,
                        logo_guidelines: { 
                          ...prev.logo_guidelines, 
                          usage_donts: [...prev.logo_guidelines.usage_donts, '']
                        }
                      }))}
                      className="gap-2"
                    >
                      <Plus className="h-3 w-3" />
                      Add Don't
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* Tone of Voice */}
              <TabsContent value="tone" className="space-y-4">
                <div className="space-y-2">
                  <Label>Personality Traits</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {personalityTraits.map(trait => (
                      <Badge
                        key={trait}
                        variant={formData.tone_of_voice.personality_traits.includes(trait) ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => {
                          const traits = formData.tone_of_voice.personality_traits;
                          if (traits.includes(trait)) {
                            setFormData(prev => ({
                              ...prev,
                              tone_of_voice: {
                                ...prev.tone_of_voice,
                                personality_traits: traits.filter(t => t !== trait)
                              }
                            }));
                          } else {
                            setFormData(prev => ({
                              ...prev,
                              tone_of_voice: {
                                ...prev.tone_of_voice,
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

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Formality</Label>
                    <Select 
                      value={formData.tone_of_voice.writing_style.formality} 
                      onValueChange={(value) => setFormData(prev => ({
                        ...prev,
                        tone_of_voice: {
                          ...prev.tone_of_voice,
                          writing_style: { ...prev.tone_of_voice.writing_style, formality: value as any }
                        }
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="casual">Casual</SelectItem>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="friendly">Friendly</SelectItem>
                        <SelectItem value="authoritative">Authoritative</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Perspective</Label>
                    <Select 
                      value={formData.tone_of_voice.writing_style.perspective} 
                      onValueChange={(value) => setFormData(prev => ({
                        ...prev,
                        tone_of_voice: {
                          ...prev.tone_of_voice,
                          writing_style: { ...prev.tone_of_voice.writing_style, perspective: value as any }
                        }
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="first">First Person (we, our)</SelectItem>
                        <SelectItem value="second">Second Person (you, your)</SelectItem>
                        <SelectItem value="third">Third Person (they, their)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Avoided Terms</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.tone_of_voice.vocabulary.avoided_terms.map((term, index) => (
                      <Badge key={index} variant="destructive" className="gap-1">
                        {term}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-transparent"
                          onClick={() => {
                            const newTerms = formData.tone_of_voice.vocabulary.avoided_terms.filter((_, i) => i !== index);
                            setFormData(prev => ({
                              ...prev,
                              tone_of_voice: {
                                ...prev.tone_of_voice,
                                vocabulary: { ...prev.tone_of_voice.vocabulary, avoided_terms: newTerms }
                              }
                            }));
                          }}
                        >
                          ×
                        </Button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add avoided term"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          const input = e.target as HTMLInputElement;
                          const term = input.value.trim();
                          if (term && !formData.tone_of_voice.vocabulary.avoided_terms.includes(term)) {
                            setFormData(prev => ({
                              ...prev,
                              tone_of_voice: {
                                ...prev.tone_of_voice,
                                vocabulary: {
                                  ...prev.tone_of_voice.vocabulary,
                                  avoided_terms: [...prev.tone_of_voice.vocabulary.avoided_terms, term]
                                }
                              }
                            }));
                            input.value = '';
                          }
                        }
                      }}
                    />
                  </div>
                </div>
              </TabsContent>

              {/* Spacing */}
              <TabsContent value="spacing" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Base Unit (px)</Label>
                    <Input
                      type="number"
                      value={formData.spacing_rules.base_unit}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        spacing_rules: { ...prev.spacing_rules, base_unit: parseInt(e.target.value) || 8 }
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Scale Factor</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.spacing_rules.scale_factor}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        spacing_rules: { ...prev.spacing_rules, scale_factor: parseFloat(e.target.value) || 1.5 }
                      }))}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Grid System</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Columns</Label>
                      <Input
                        type="number"
                        value={formData.spacing_rules.layout_grid.columns}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          spacing_rules: {
                            ...prev.spacing_rules,
                            layout_grid: { ...prev.spacing_rules.layout_grid, columns: parseInt(e.target.value) || 12 }
                          }
                        }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Gutter</Label>
                      <Input
                        value={formData.spacing_rules.layout_grid.gutter}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          spacing_rules: {
                            ...prev.spacing_rules,
                            layout_grid: { ...prev.spacing_rules.layout_grid, gutter: e.target.value }
                          }
                        }))}
                        placeholder="24px"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Margin</Label>
                      <Input
                        value={formData.spacing_rules.layout_grid.margin}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          spacing_rules: {
                            ...prev.spacing_rules,
                            layout_grid: { ...prev.spacing_rules.layout_grid, margin: e.target.value }
                          }
                        }))}
                        placeholder="16px"
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveGuidelines} disabled={saving}>
                {saving ? 'Saving...' : editingGuidelines ? 'Update Guidelines' : 'Create Guidelines'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search guidelines..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      {/* Guidelines Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredGuidelines.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-8 text-center">
              <Palette className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium mb-2">No guidelines found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery ? 'Try adjusting your search' : 'Create your first brand guidelines to get started'}
              </p>
              {!searchQuery && (
                <Button onClick={handleCreateGuidelines} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Guidelines
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredGuidelines.map((guideline) => (
            <Card key={guideline.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <CardTitle className="text-lg">{guideline.name}</CardTitle>
                      <Badge variant="outline" className="text-xs">
                        v{guideline.version}
                      </Badge>
                      {guideline.is_active && (
                        <Badge className="text-xs">Active</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {guideline.description}
                    </p>
                  </div>
                  
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditGuidelines(guideline)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Color Palette Preview */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Palette className="h-3 w-3" />
                    Color Palette
                  </h4>
                  <div className="flex gap-2">
                    <ColorSwatch color={guideline.primary_colors.primary} label="Primary" />
                    <ColorSwatch color={guideline.primary_colors.secondary} label="Secondary" />
                    <ColorSwatch color={guideline.primary_colors.accent} label="Accent" />
                  </div>
                </div>

                {/* Typography */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Type className="h-3 w-3" />
                    Typography
                  </h4>
                  <div className="text-sm">
                    <div><strong>Primary:</strong> {guideline.typography.primary_font.name}</div>
                    <div><strong>Secondary:</strong> {guideline.typography.secondary_font.name}</div>
                  </div>
                </div>

                {/* Tone of Voice */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Volume2 className="h-3 w-3" />
                    Tone of Voice
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {guideline.tone_of_voice.personality_traits.slice(0, 3).map((trait) => (
                      <Badge key={trait} variant="secondary" className="text-xs">
                        {trait}
                      </Badge>
                    ))}
                    {guideline.tone_of_voice.personality_traits.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{guideline.tone_of_voice.personality_traits.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
