// Brand & UX management system for guidelines, personas, and user journeys

import { supabase } from '@/integrations/supabase/client';

// Brand Guidelines Types
export interface BrandGuidelines {
  id: string;
  organization_id: string;
  name: string;
  version: string;
  description: string;
  primary_colors: ColorPalette;
  secondary_colors: ColorPalette;
  typography: TypographySettings;
  logo_guidelines: LogoGuidelines;
  tone_of_voice: ToneOfVoice;
  spacing_rules: SpacingRules;
  component_library: ComponentDefinition[];
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  neutral: string[];
  semantic: {
    success: string;
    warning: string;
    error: string;
    info: string;
  };
}

export interface TypographySettings {
  primary_font: FontDefinition;
  secondary_font: FontDefinition;
  heading_scale: HeadingScale;
  body_sizes: BodySizes;
  line_heights: LineHeights;
}

export interface FontDefinition {
  name: string;
  family: string;
  weights: number[];
  fallbacks: string[];
  source_url?: string;
}

export interface HeadingScale {
  h1: string;
  h2: string;
  h3: string;
  h4: string;
  h5: string;
  h6: string;
}

export interface BodySizes {
  xs: string;
  sm: string;
  base: string;
  lg: string;
  xl: string;
}

export interface LineHeights {
  tight: string;
  normal: string;
  relaxed: string;
  loose: string;
}

export interface LogoGuidelines {
  primary_logo_url: string;
  logo_variations: LogoVariation[];
  minimum_size: { width: number; height: number };
  clear_space: number;
  usage_dos: string[];
  usage_donts: string[];
  color_variations: string[];
}

export interface LogoVariation {
  id: string;
  name: string;
  url: string;
  usage_context: string;
  background_type: 'light' | 'dark' | 'transparent' | 'color';
}

export interface ToneOfVoice {
  personality_traits: string[];
  writing_style: WritingStyle;
  vocabulary: VocabularyGuidelines;
  examples: ToneExample[];
}

export interface WritingStyle {
  formality: 'casual' | 'professional' | 'friendly' | 'authoritative';
  perspective: 'first' | 'second' | 'third';
  tense: 'present' | 'past' | 'future';
  active_voice: boolean;
}

export interface VocabularyGuidelines {
  preferred_terms: Record<string, string>;
  avoided_terms: string[];
  industry_jargon_level: 'none' | 'minimal' | 'moderate' | 'extensive';
}

export interface ToneExample {
  context: string;
  good_example: string;
  bad_example: string;
  explanation: string;
}

export interface SpacingRules {
  base_unit: number;
  scale_factor: number;
  component_spacing: ComponentSpacing;
  layout_grid: LayoutGrid;
}

export interface ComponentSpacing {
  buttons: { padding: string; margin: string };
  cards: { padding: string; margin: string };
  forms: { field_spacing: string; section_spacing: string };
  navigation: { item_spacing: string; section_spacing: string };
}

export interface LayoutGrid {
  columns: number;
  gutter: string;
  margin: string;
  breakpoints: Record<string, string>;
}

export interface ComponentDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  design_tokens: Record<string, any>;
  usage_guidelines: string;
  code_snippet?: string;
  preview_url?: string;
  figma_link?: string;
}

// User Personas Types
export interface UserPersona {
  id: string;
  organization_id: string;
  name: string;
  role: string;
  avatar_url?: string;
  demographics: Demographics;
  psychographics: Psychographics;
  behavioral_patterns: BehavioralPatterns;
  goals_and_motivations: GoalsAndMotivations;
  pain_points: PainPoint[];
  technology_comfort: TechnologyComfort;
  related_journeys: string[];
  quotes: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Demographics {
  age_range: string;
  location: string;
  education: string;
  income_level: string;
  job_title: string;
  industry: string;
  company_size: string;
}

export interface Psychographics {
  personality_traits: string[];
  values: string[];
  interests: string[];
  lifestyle: string[];
  decision_making_style: 'analytical' | 'intuitive' | 'collaborative' | 'decisive';
}

export interface BehavioralPatterns {
  digital_behavior: DigitalBehavior;
  communication_preferences: CommunicationPreferences;
  work_patterns: WorkPatterns;
  purchasing_behavior: PurchasingBehavior;
}

export interface DigitalBehavior {
  primary_devices: string[];
  preferred_platforms: string[];
  usage_frequency: Record<string, 'daily' | 'weekly' | 'monthly' | 'rarely'>;
  feature_adoption: 'early' | 'mainstream' | 'late' | 'laggard';
}

export interface CommunicationPreferences {
  channels: string[];
  tone_preference: 'formal' | 'casual' | 'friendly' | 'professional';
  response_time_expectations: string;
  information_density: 'minimal' | 'moderate' | 'detailed' | 'comprehensive';
}

export interface WorkPatterns {
  schedule: string;
  work_environment: string;
  collaboration_style: string;
  task_management_approach: string;
}

export interface PurchasingBehavior {
  research_depth: 'minimal' | 'moderate' | 'extensive';
  decision_factors: string[];
  influence_sources: string[];
  budget_considerations: string;
}

export interface GoalsAndMotivations {
  primary_goals: Goal[];
  secondary_goals: Goal[];
  motivations: string[];
  success_metrics: string[];
}

export interface Goal {
  description: string;
  priority: 'high' | 'medium' | 'low';
  frequency: string;
  context: string;
}

export interface PainPoint {
  description: string;
  severity: 'high' | 'medium' | 'low';
  frequency: 'always' | 'often' | 'sometimes' | 'rarely';
  context: string;
  current_workarounds: string[];
}

export interface TechnologyComfort {
  overall_level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  learning_preference: 'guided' | 'exploratory' | 'documentation' | 'peer-learning';
  frustration_triggers: string[];
  preferred_help_format: string[];
}

// User Journey Types
export interface UserJourney {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  persona_id: string;
  journey_type: 'onboarding' | 'feature_adoption' | 'purchase' | 'support' | 'retention' | 'custom';
  stages: JourneyStage[];
  touchpoints: Touchpoint[];
  emotions: EmotionMapping[];
  opportunities: Opportunity[];
  metrics: JourneyMetrics;
  version: string;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface JourneyStage {
  id: string;
  name: string;
  description: string;
  order: number;
  duration_estimate: string;
  user_actions: UserAction[];
  system_responses: SystemResponse[];
  success_criteria: string[];
  potential_failures: string[];
}

export interface UserAction {
  id: string;
  description: string;
  action_type: 'click' | 'input' | 'navigate' | 'wait' | 'decision' | 'external';
  difficulty: 'easy' | 'medium' | 'hard';
  time_estimate: string;
  tools_used: string[];
}

export interface SystemResponse {
  id: string;
  description: string;
  response_type: 'feedback' | 'navigation' | 'data_processing' | 'notification' | 'error';
  timing: 'immediate' | 'delayed' | 'background';
  user_visible: boolean;
}

export interface Touchpoint {
  id: string;
  name: string;
  type: 'digital' | 'physical' | 'human' | 'automated';
  channel: string;
  stage_id: string;
  interaction_quality: 'excellent' | 'good' | 'neutral' | 'poor' | 'terrible';
  notes: string;
}

export interface EmotionMapping {
  stage_id: string;
  emotion: string;
  intensity: number; // 1-10 scale
  trigger: string;
  impact: 'positive' | 'neutral' | 'negative';
}

export interface Opportunity {
  id: string;
  description: string;
  stage_id: string;
  opportunity_type: 'improvement' | 'innovation' | 'fix' | 'optimization';
  impact: 'high' | 'medium' | 'low';
  effort: 'high' | 'medium' | 'low';
  priority_score: number;
}

export interface JourneyMetrics {
  completion_rate?: number;
  drop_off_points: DropOffPoint[];
  satisfaction_scores: SatisfactionScore[];
  time_to_complete?: number;
  conversion_rate?: number;
}

export interface DropOffPoint {
  stage_id: string;
  percentage: number;
  common_reasons: string[];
}

export interface SatisfactionScore {
  stage_id: string;
  score: number;
  methodology: string;
  sample_size: number;
}

// Brand Assets Types
export interface BrandAsset {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  category: 'logo' | 'icon' | 'image' | 'template' | 'document' | 'video' | 'other';
  file_url: string;
  file_type: string;
  file_size: number;
  dimensions?: { width: number; height: number };
  tags: string[];
  usage_guidelines: string;
  version: string;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

// Collaboration Types
export interface BrandComment {
  id: string;
  resource_type: 'guidelines' | 'persona' | 'journey' | 'asset';
  resource_id: string;
  parent_comment_id?: string;
  content: string;
  author_id: string;
  author_name: string;
  status: 'open' | 'resolved' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface BrandChangeLog {
  id: string;
  resource_type: 'guidelines' | 'persona' | 'journey' | 'asset';
  resource_id: string;
  change_type: 'created' | 'updated' | 'deleted' | 'version_created';
  changes: Record<string, { old_value: any; new_value: any }>;
  author_id: string;
  author_name: string;
  version: string;
  description: string;
  created_at: string;
}

// Export and Analytics Types
export interface ExportOptions {
  format: 'pdf' | 'png' | 'svg' | 'json' | 'csv';
  include_guidelines: boolean;
  include_personas: boolean;
  include_journeys: boolean;
  include_assets: boolean;
  template_style: 'minimal' | 'detailed' | 'presentation';
}

export interface BrandAnalytics {
  guidelines_usage: GuidelineUsage[];
  persona_journey_connections: PersonaJourneyConnection[];
  asset_usage_stats: AssetUsageStats[];
  collaboration_metrics: CollaborationMetrics;
}

export interface GuidelineUsage {
  guideline_id: string;
  usage_count: number;
  last_used: string;
  popular_sections: string[];
}

export interface PersonaJourneyConnection {
  persona_id: string;
  journey_ids: string[];
  connection_strength: number;
}

export interface AssetUsageStats {
  asset_id: string;
  download_count: number;
  last_accessed: string;
  popular_contexts: string[];
}

export interface CollaborationMetrics {
  active_collaborators: number;
  comments_per_month: number;
  changes_per_month: number;
  response_time_avg: number;
}

// Brand System Manager Class
export class BrandSystemManager {
  // Brand Guidelines Management
  async getBrandGuidelines(organizationId: string): Promise<BrandGuidelines[]> {
    try {
      const { data, error } = await supabase
        .from('brand_guidelines')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching brand guidelines:', error);
      return [];
    }
  }

  async createBrandGuidelines(guidelines: Partial<BrandGuidelines>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('brand_guidelines')
        .insert([guidelines])
        .select('id')
        .single();

      if (error) throw error;

      return {
        success: true,
        id: data.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async updateBrandGuidelines(id: string, updates: Partial<BrandGuidelines>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('brand_guidelines')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // User Personas Management
  async getPersonas(organizationId: string): Promise<UserPersona[]> {
    try {
      const { data, error } = await supabase
        .from('user_personas')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching personas:', error);
      return [];
    }
  }

  async createPersona(persona: Partial<UserPersona>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('user_personas')
        .insert([persona])
        .select('id')
        .single();

      if (error) throw error;

      return {
        success: true,
        id: data.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async updatePersona(id: string, updates: Partial<UserPersona>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_personas')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async deletePersona(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_personas')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // User Journeys Management
  async getUserJourneys(organizationId: string): Promise<UserJourney[]> {
    try {
      const { data, error } = await supabase
        .from('user_journeys')
        .select(`
          *,
          persona:user_personas(name, role)
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching user journeys:', error);
      return [];
    }
  }

  async createUserJourney(journey: Partial<UserJourney>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('user_journeys')
        .insert([journey])
        .select('id')
        .single();

      if (error) throw error;

      return {
        success: true,
        id: data.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async updateUserJourney(id: string, updates: Partial<UserJourney>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_journeys')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async deleteUserJourney(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_journeys')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Brand Assets Management
  async getBrandAssets(organizationId: string): Promise<BrandAsset[]> {
    try {
      const { data, error } = await supabase
        .from('brand_assets')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching brand assets:', error);
      return [];
    }
  }

  async uploadBrandAsset(
    file: File,
    metadata: Partial<BrandAsset>
  ): Promise<{ success: boolean; asset?: BrandAsset; error?: string }> {
    try {
      // Upload file to Supabase storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `brand-assets/${metadata.organization_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('brand-assets')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('brand-assets')
        .getPublicUrl(filePath);

      // Create asset record
      const assetData = {
        ...metadata,
        file_url: publicUrl,
        file_type: file.type,
        file_size: file.size,
      };

      const { data, error } = await supabase
        .from('brand_assets')
        .insert([assetData])
        .select('*')
        .single();

      if (error) throw error;

      return {
        success: true,
        asset: data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Collaboration Features
  async getComments(resourceType: string, resourceId: string): Promise<BrandComment[]> {
    try {
      const { data, error } = await supabase
        .from('brand_comments')
        .select('*')
        .eq('resource_type', resourceType)
        .eq('resource_id', resourceId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching comments:', error);
      return [];
    }
  }

  async addComment(comment: Partial<BrandComment>): Promise<{ success: boolean; comment?: BrandComment; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('brand_comments')
        .insert([comment])
        .select('*')
        .single();

      if (error) throw error;

      return {
        success: true,
        comment: data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Export Features
  async exportBrandData(
    organizationId: string,
    options: ExportOptions
  ): Promise<{ success: boolean; download_url?: string; error?: string }> {
    try {
      // This would typically call a backend service to generate the export
      // For now, we'll simulate the process
      const exportData = {
        organization_id: organizationId,
        exported_at: new Date().toISOString(),
        options,
      };

      // Simulate export processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Return mock download URL
      return {
        success: true,
        download_url: `/api/exports/brand-data-${Date.now()}.${options.format}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // AI-Assisted Features
  async checkBrandConsistency(
    content: string,
    guidelineId: string
  ): Promise<{ success: boolean; issues?: string[]; suggestions?: string[]; error?: string }> {
    try {
      // This would typically call an AI service for brand consistency checking
      // For now, we'll simulate basic checks
      const issues: string[] = [];
      const suggestions: string[] = [];

      // Mock brand consistency checks
      if (content.includes('click here')) {
        issues.push('Avoid generic "click here" text for better accessibility');
        suggestions.push('Use descriptive link text that explains the destination');
      }

      if (content.includes('ASAP') || content.includes('urgent')) {
        issues.push('Language may create unnecessary pressure');
        suggestions.push('Consider more collaborative language like "when convenient"');
      }

      return {
        success: true,
        issues,
        suggestions,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const brandSystemManager = new BrandSystemManager();
