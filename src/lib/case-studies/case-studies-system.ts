// Case studies system for showcasing customer success stories

import { supabase } from '@/integrations/supabase/client';

export interface CaseStudy {
  id: string;
  title: string;
  slug: string;
  client_name: string;
  client_logo?: string;
  client_industry: string;
  client_size: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  location: string;
  challenge_summary: string;
  solution_summary: string;
  results_summary: string;
  detailed_content: string;
  metrics: CaseStudyMetric[];
  testimonial_quote: string;
  testimonial_author: string;
  testimonial_author_title: string;
  testimonial_author_avatar?: string;
  featured_image?: string;
  gallery_images: string[];
  tags: string[];
  featured: boolean;
  published: boolean;
  created_at: string;
  updated_at: string;
  published_at?: string;
  seo_title?: string;
  seo_description?: string;
  view_count: number;
}

export interface CaseStudyMetric {
  id: string;
  label: string;
  value: string;
  improvement: string;
  icon?: string;
  color?: string;
}

export interface CaseStudyStats {
  total_studies: number;
  total_views: number;
  industries_covered: string[];
  average_improvement: Record<string, number>;
  featured_studies: CaseStudy[];
}

// Case studies content management
export class CaseStudiesManager {
  // Get all published case studies
  async getCaseStudies(options?: {
    limit?: number;
    offset?: number;
    industry?: string;
    size?: string;
    featured?: boolean;
  }): Promise<{ studies: CaseStudy[]; total: number }> {
    let query = supabase
      .from('case_studies')
      .select(`
        *,
        case_study_metrics(*)
      `)
      .eq('published', true)
      .order('published_at', { ascending: false });

    if (options?.industry) {
      query = query.eq('client_industry', options.industry);
    }

    if (options?.size) {
      query = query.eq('client_size', options.size);
    }

    if (options?.featured) {
      query = query.eq('featured', true);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching case studies:', error);
      return { studies: [], total: 0 };
    }

    const studies = data.map(this.formatCaseStudy);
    return { studies, total: count || 0 };
  }

  // Get single case study by slug
  async getCaseStudy(slug: string): Promise<CaseStudy | null> {
    const { data, error } = await supabase
      .from('case_studies')
      .select(`
        *,
        case_study_metrics(*)
      `)
      .eq('slug', slug)
      .eq('published', true)
      .single();

    if (error || !data) {
      console.error('Error fetching case study:', error);
      return null;
    }

    // Increment view count
    await this.incrementViewCount(data.id);

    return this.formatCaseStudy(data);
  }

  // Get featured case studies for homepage
  async getFeaturedCaseStudies(limit: number = 3): Promise<CaseStudy[]> {
    const { data, error } = await supabase
      .from('case_studies')
      .select(`
        *,
        case_study_metrics(*)
      `)
      .eq('published', true)
      .eq('featured', true)
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching featured case studies:', error);
      return [];
    }

    return data.map(this.formatCaseStudy);
  }

  // Get related case studies
  async getRelatedCaseStudies(studyId: string, limit: number = 3): Promise<CaseStudy[]> {
    // Get current study's industry and size
    const { data: currentStudy } = await supabase
      .from('case_studies')
      .select('client_industry, client_size')
      .eq('id', studyId)
      .single();

    if (!currentStudy) return [];

    // Find studies in same industry or size category
    let query = supabase
      .from('case_studies')
      .select(`
        *,
        case_study_metrics(*)
      `)
      .eq('published', true)
      .neq('id', studyId)
      .limit(limit);

    // Prefer same industry first
    if (currentStudy.client_industry) {
      query = query.eq('client_industry', currentStudy.client_industry);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      // Fallback to same size category
      const { data: fallbackData } = await supabase
        .from('case_studies')
        .select(`
          *,
          case_study_metrics(*)
        `)
        .eq('published', true)
        .eq('client_size', currentStudy.client_size)
        .neq('id', studyId)
        .limit(limit);

      return fallbackData ? fallbackData.map(this.formatCaseStudy) : [];
    }

    return data.map(this.formatCaseStudy);
  }

  // Get case studies statistics
  async getStats(): Promise<CaseStudyStats> {
    const [studiesResult, viewsResult, industriesResult] = await Promise.all([
      supabase.from('case_studies').select('id', { count: 'exact' }).eq('published', true),
      supabase.from('case_studies').select('view_count').eq('published', true),
      supabase.from('case_studies').select('client_industry').eq('published', true),
    ]);

    const totalStudies = studiesResult.count || 0;
    const totalViews = viewsResult.data?.reduce((sum, study) => sum + (study.view_count || 0), 0) || 0;
    const industries = [...new Set(industriesResult.data?.map(s => s.client_industry) || [])];

    // Get featured studies
    const { data: featuredData } = await supabase
      .from('case_studies')
      .select(`
        *,
        case_study_metrics(*)
      `)
      .eq('published', true)
      .eq('featured', true)
      .order('view_count', { ascending: false })
      .limit(3);

    const featured = featuredData ? featuredData.map(this.formatCaseStudy) : [];

    // Calculate average improvements (placeholder - would need more complex queries)
    const averageImprovement = {
      'deals_closed': 45,
      'response_time': 60,
      'client_satisfaction': 35,
      'revenue_growth': 40,
    };

    return {
      total_studies: totalStudies,
      total_views: totalViews,
      industries_covered: industries,
      average_improvement: averageImprovement,
      featured_studies: featured,
    };
  }

  // Search case studies
  async searchCaseStudies(query: string, limit: number = 10): Promise<CaseStudy[]> {
    const { data, error } = await supabase
      .from('case_studies')
      .select(`
        *,
        case_study_metrics(*)
      `)
      .eq('published', true)
      .or(`title.ilike.%${query}%, client_name.ilike.%${query}%, challenge_summary.ilike.%${query}%`)
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error searching case studies:', error);
      return [];
    }

    return data.map(this.formatCaseStudy);
  }

  // Get unique industries
  async getIndustries(): Promise<string[]> {
    const { data, error } = await supabase
      .from('case_studies')
      .select('client_industry')
      .eq('published', true);

    if (error) {
      console.error('Error fetching industries:', error);
      return [];
    }

    return [...new Set(data.map(item => item.client_industry))].sort();
  }

  // Get unique company sizes
  async getCompanySizes(): Promise<string[]> {
    return ['startup', 'small', 'medium', 'large', 'enterprise'];
  }

  // Private helper methods
  private formatCaseStudy(data: any): CaseStudy {
    return {
      id: data.id,
      title: data.title,
      slug: data.slug,
      client_name: data.client_name,
      client_logo: data.client_logo,
      client_industry: data.client_industry,
      client_size: data.client_size,
      location: data.location,
      challenge_summary: data.challenge_summary,
      solution_summary: data.solution_summary,
      results_summary: data.results_summary,
      detailed_content: data.detailed_content,
      metrics: data.case_study_metrics || [],
      testimonial_quote: data.testimonial_quote,
      testimonial_author: data.testimonial_author,
      testimonial_author_title: data.testimonial_author_title,
      testimonial_author_avatar: data.testimonial_author_avatar,
      featured_image: data.featured_image,
      gallery_images: data.gallery_images || [],
      tags: data.tags || [],
      featured: data.featured,
      published: data.published,
      created_at: data.created_at,
      updated_at: data.updated_at,
      published_at: data.published_at,
      seo_title: data.seo_title,
      seo_description: data.seo_description,
      view_count: data.view_count || 0,
    };
  }

  private async incrementViewCount(studyId: string): Promise<void> {
    await supabase.rpc('increment_case_study_views', { study_id: studyId });
  }
}

// SEO utilities for case studies
export class CaseStudySEO {
  static generateSEOTitle(study: CaseStudy): string {
    return study.seo_title || `${study.client_name} Success Story | ${study.title} | DealHaven Suite`;
  }

  static generateSEODescription(study: CaseStudy): string {
    return study.seo_description || 
      `Learn how ${study.client_name} improved their real estate business with DealHaven Suite. ${study.results_summary}`;
  }

  static generateStructuredData(study: CaseStudy): object {
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: study.title,
      description: study.challenge_summary,
      image: study.featured_image,
      datePublished: study.published_at,
      dateModified: study.updated_at,
      author: {
        '@type': 'Organization',
        name: 'DealHaven Suite',
      },
      publisher: {
        '@type': 'Organization',
        name: 'DealHaven Suite',
        logo: {
          '@type': 'ImageObject',
          url: '/logo.png',
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${window.location.origin}/case-studies/${study.slug}`,
      },
      about: {
        '@type': 'Organization',
        name: study.client_name,
        description: `${study.client_industry} company using DealHaven Suite`,
      },
    };
  }
}

// Sample case studies for quick setup
export const SAMPLE_CASE_STUDIES: Partial<CaseStudy>[] = [
  {
    title: 'How Premier Realty Increased Deals by 150% in 6 Months',
    slug: 'premier-realty-150-percent-increase',
    client_name: 'Premier Realty Group',
    client_industry: 'Residential Real Estate',
    client_size: 'medium',
    location: 'Austin, Texas',
    challenge_summary: 'Premier Realty was struggling with lead management and losing potential deals due to poor follow-up processes. Their team of 15 agents was using spreadsheets and sticky notes to track client interactions.',
    solution_summary: 'Implemented DealHaven Suite\'s comprehensive CRM with automated lead nurturing, pipeline management, and integrated communication tools.',
    results_summary: 'Achieved 150% increase in closed deals, 60% improvement in lead response time, and 40% growth in average deal value within 6 months.',
    detailed_content: `# The Challenge

Premier Realty Group, a mid-sized residential real estate agency in Austin, Texas, was facing significant challenges in their lead management and deal closure processes...

# The Solution

Working closely with the DealHaven Suite implementation team, Premier Realty...

# The Results

The transformation was remarkable. Within just 6 months of implementing DealHaven Suite...`,
    metrics: [
      {
        id: '1',
        label: 'Deals Closed',
        value: '150%',
        improvement: 'increase',
        icon: 'TrendingUp',
        color: 'green',
      },
      {
        id: '2',
        label: 'Response Time',
        value: '60%',
        improvement: 'faster',
        icon: 'Clock',
        color: 'blue',
      },
      {
        id: '3',
        label: 'Deal Value',
        value: '40%',
        improvement: 'higher',
        icon: 'DollarSign',
        color: 'green',
      },
      {
        id: '4',
        label: 'Client Satisfaction',
        value: '95%',
        improvement: 'score',
        icon: 'Heart',
        color: 'red',
      },
    ],
    testimonial_quote: 'DealHaven Suite completely transformed how we do business. The automated lead nurturing alone has saved us countless hours while dramatically improving our conversion rates.',
    testimonial_author: 'Sarah Johnson',
    testimonial_author_title: 'CEO, Premier Realty Group',
    tags: ['lead management', 'automation', 'residential', 'growth'],
    featured: true,
  },
  {
    title: 'Global Properties Streamlines International Operations',
    slug: 'global-properties-international-operations',
    client_name: 'Global Properties International',
    client_industry: 'Commercial Real Estate',
    client_size: 'enterprise',
    location: 'New York, NY',
    challenge_summary: 'With offices in 12 countries, Global Properties needed a unified platform to manage diverse property portfolios, international clients, and complex commercial deals across multiple currencies and regulations.',
    solution_summary: 'Deployed DealHaven Suite\'s enterprise solution with multi-currency support, advanced reporting, and custom workflow automation tailored to international commercial real estate.',
    results_summary: 'Unified global operations, reduced administrative overhead by 45%, and improved cross-office collaboration, leading to 25% increase in international deal velocity.',
    metrics: [
      {
        id: '1',
        label: 'Administrative Overhead',
        value: '45%',
        improvement: 'reduction',
        icon: 'TrendingDown',
        color: 'green',
      },
      {
        id: '2',
        label: 'Deal Velocity',
        value: '25%',
        improvement: 'increase',
        icon: 'TrendingUp',
        color: 'green',
      },
      {
        id: '3',
        label: 'Cross-office Collaboration',
        value: '80%',
        improvement: 'improvement',
        icon: 'Users',
        color: 'blue',
      },
    ],
    testimonial_quote: 'Having all our global operations in one platform has been game-changing. We can now track deals from New York to Singapore with complete visibility and control.',
    testimonial_author: 'Michael Chen',
    testimonial_author_title: 'COO, Global Properties International',
    tags: ['enterprise', 'international', 'commercial', 'collaboration'],
    featured: true,
  },
  {
    title: 'Startup Realty Scales from 2 to 20 Agents Successfully',
    slug: 'startup-realty-scales-2-to-20-agents',
    client_name: 'Startup Realty Co.',
    client_industry: 'Residential Real Estate',
    client_size: 'small',
    location: 'Denver, Colorado',
    challenge_summary: 'A rapidly growing real estate startup needed a scalable system that could grow with them from a 2-person team to a full-service agency without losing efficiency or client quality.',
    solution_summary: 'Started with DealHaven Suite\'s Starter plan and seamlessly upgraded to Team plan as they grew, utilizing the platform\'s built-in onboarding and training tools for new agents.',
    results_summary: 'Successfully scaled team 10x while maintaining 90%+ client satisfaction, streamlined new agent onboarding from 2 weeks to 3 days, and achieved 300% revenue growth.',
    metrics: [
      {
        id: '1',
        label: 'Team Growth',
        value: '10x',
        improvement: 'scale',
        icon: 'Users',
        color: 'blue',
      },
      {
        id: '2',
        label: 'Onboarding Time',
        value: '85%',
        improvement: 'faster',
        icon: 'Clock',
        color: 'green',
      },
      {
        id: '3',
        label: 'Revenue Growth',
        value: '300%',
        improvement: 'increase',
        icon: 'TrendingUp',
        color: 'green',
      },
    ],
    testimonial_quote: 'DealHaven Suite grew with us perfectly. What started as a simple CRM became our complete business operating system as we scaled.',
    testimonial_author: 'Jennifer Martinez',
    testimonial_author_title: 'Founder, Startup Realty Co.',
    tags: ['startup', 'scaling', 'onboarding', 'growth'],
    featured: false,
  },
];

// Export singleton
export const caseStudiesManager = new CaseStudiesManager();
