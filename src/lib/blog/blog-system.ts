// Blog system and content management for Phase 10

import { supabase } from '@/integrations/supabase/client';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  author: {
    name: string;
    avatar?: string;
    bio?: string;
  };
  categories: string[];
  tags: string[];
  featured_image?: string;
  status: 'draft' | 'published' | 'archived';
  published_at?: string;
  created_at: string;
  updated_at: string;
  seo_title?: string;
  seo_description?: string;
  reading_time: number;
  view_count: number;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  post_count: number;
}

export interface BlogTag {
  id: string;
  name: string;
  slug: string;
  usage_count: number;
}

export interface BlogStats {
  total_posts: number;
  total_views: number;
  most_popular_posts: BlogPost[];
  trending_tags: BlogTag[];
}

// Blog content management
export class BlogManager {
  // Get all published blog posts
  async getPosts(options?: {
    limit?: number;
    offset?: number;
    category?: string;
    tag?: string;
    featured?: boolean;
  }): Promise<{ posts: BlogPost[]; total: number }> {
    let query = supabase
      .from('blog_posts')
      .select(`
        *,
        blog_post_categories(
          categories:blog_categories(name, slug)
        ),
        blog_post_tags(
          tags:blog_tags(name, slug)
        )
      `)
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (options?.category) {
      query = query.eq('blog_post_categories.blog_categories.slug', options.category);
    }

    if (options?.tag) {
      query = query.eq('blog_post_tags.blog_tags.slug', options.tag);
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
      console.error('Error fetching blog posts:', error);
      return { posts: [], total: 0 };
    }

    const posts = data.map(this.formatPost);
    return { posts, total: count || 0 };
  }

  // Get single blog post by slug
  async getPost(slug: string): Promise<BlogPost | null> {
    const { data, error } = await supabase
      .from('blog_posts')
      .select(`
        *,
        blog_post_categories(
          categories:blog_categories(name, slug)
        ),
        blog_post_tags(
          tags:blog_tags(name, slug)
        )
      `)
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (error || !data) {
      console.error('Error fetching blog post:', error);
      return null;
    }

    // Increment view count
    await this.incrementViewCount(data.id);

    return this.formatPost(data);
  }

  // Get related posts
  async getRelatedPosts(postId: string, limit: number = 3): Promise<BlogPost[]> {
    // Get current post's categories and tags
    const { data: currentPost } = await supabase
      .from('blog_posts')
      .select(`
        blog_post_categories(categories:blog_categories(slug)),
        blog_post_tags(tags:blog_tags(slug))
      `)
      .eq('id', postId)
      .single();

    if (!currentPost) return [];

    const categories = currentPost.blog_post_categories?.map((c: any) => c.categories.slug) || [];
    const tags = currentPost.blog_post_tags?.map((t: any) => t.tags.slug) || [];

    // Find posts with similar categories or tags
    let query = supabase
      .from('blog_posts')
      .select(`
        *,
        blog_post_categories(categories:blog_categories(name, slug)),
        blog_post_tags(tags:blog_tags(name, slug))
      `)
      .eq('status', 'published')
      .neq('id', postId)
      .limit(limit);

    // Prefer posts with similar categories
    if (categories.length > 0) {
      query = query.in('blog_post_categories.blog_categories.slug', categories);
    }

    const { data, error } = await query;

    if (error || !data) {
      console.error('Error fetching related posts:', error);
      return [];
    }

    return data.map(this.formatPost);
  }

  // Get blog categories
  async getCategories(): Promise<BlogCategory[]> {
    const { data, error } = await supabase
      .from('blog_categories')
      .select(`
        *,
        blog_post_categories(count)
      `)
      .order('name');

    if (error) {
      console.error('Error fetching categories:', error);
      return [];
    }

    return data.map((cat: any) => ({
      ...cat,
      post_count: cat.blog_post_categories?.length || 0,
    }));
  }

  // Get blog tags
  async getTags(): Promise<BlogTag[]> {
    const { data, error } = await supabase
      .from('blog_tags')
      .select(`
        *,
        blog_post_tags(count)
      `)
      .order('name');

    if (error) {
      console.error('Error fetching tags:', error);
      return [];
    }

    return data.map((tag: any) => ({
      ...tag,
      usage_count: tag.blog_post_tags?.length || 0,
    }));
  }

  // Get blog statistics
  async getStats(): Promise<BlogStats> {
    const [postsResult, viewsResult, popularResult] = await Promise.all([
      supabase.from('blog_posts').select('id', { count: 'exact' }).eq('status', 'published'),
      supabase.from('blog_posts').select('view_count').eq('status', 'published'),
      supabase
        .from('blog_posts')
        .select('*')
        .eq('status', 'published')
        .order('view_count', { ascending: false })
        .limit(5),
    ]);

    const totalPosts = postsResult.count || 0;
    const totalViews = viewsResult.data?.reduce((sum, post) => sum + (post.view_count || 0), 0) || 0;
    const mostPopular = popularResult.data?.map(this.formatPost) || [];

    // Get trending tags (most used in last 30 days)
    const { data: trendingTags } = await supabase
      .from('blog_tags')
      .select(`
        *,
        blog_post_tags(
          blog_posts(published_at)
        )
      `)
      .order('name');

    const trending = trendingTags
      ?.map((tag: any) => {
        const recentUsage = tag.blog_post_tags?.filter((pt: any) =>
          new Date(pt.blog_posts.published_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        ).length || 0;
        return { ...tag, usage_count: recentUsage };
      })
      .filter((tag: any) => tag.usage_count > 0)
      .sort((a: any, b: any) => b.usage_count - a.usage_count)
      .slice(0, 10) || [];

    return {
      total_posts: totalPosts,
      total_views: totalViews,
      most_popular_posts: mostPopular,
      trending_tags: trending,
    };
  }

  // Search blog posts
  async searchPosts(query: string, limit: number = 10): Promise<BlogPost[]> {
    const { data, error } = await supabase
      .from('blog_posts')
      .select(`
        *,
        blog_post_categories(categories:blog_categories(name, slug)),
        blog_post_tags(tags:blog_tags(name, slug))
      `)
      .eq('status', 'published')
      .or(`title.ilike.%${query}%, content.ilike.%${query}%, excerpt.ilike.%${query}%`)
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error searching posts:', error);
      return [];
    }

    return data.map(this.formatPost);
  }

  // Get featured posts for homepage
  async getFeaturedPosts(limit: number = 3): Promise<BlogPost[]> {
    const { data, error } = await supabase
      .from('blog_posts')
      .select(`
        *,
        blog_post_categories(categories:blog_categories(name, slug)),
        blog_post_tags(tags:blog_tags(name, slug))
      `)
      .eq('status', 'published')
      .eq('featured', true)
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching featured posts:', error);
      return [];
    }

    return data.map(this.formatPost);
  }

  // Private helper methods
  private formatPost(data: any): BlogPost {
    return {
      id: data.id,
      title: data.title,
      slug: data.slug,
      content: data.content,
      excerpt: data.excerpt,
      author: {
        name: data.author_name,
        avatar: data.author_avatar,
        bio: data.author_bio,
      },
      categories: data.blog_post_categories?.map((c: any) => c.categories.name) || [],
      tags: data.blog_post_tags?.map((t: any) => t.tags.name) || [],
      featured_image: data.featured_image,
      status: data.status,
      published_at: data.published_at,
      created_at: data.created_at,
      updated_at: data.updated_at,
      seo_title: data.seo_title,
      seo_description: data.seo_description,
      reading_time: data.reading_time || this.calculateReadingTime(data.content),
      view_count: data.view_count || 0,
    };
  }

  private calculateReadingTime(content: string): number {
    const wordsPerMinute = 200;
    const words = content.split(/\s+/).length;
    return Math.ceil(words / wordsPerMinute);
  }

  private async incrementViewCount(postId: string): Promise<void> {
    await supabase.rpc('increment_post_views', { post_id: postId });
  }
}

// SEO utilities for blog posts
export class BlogSEO {
  static generateSEOTitle(post: BlogPost): string {
    return post.seo_title || `${post.title} | DealHaven Suite Blog`;
  }

  static generateSEODescription(post: BlogPost): string {
    return post.seo_description || post.excerpt.substring(0, 160);
  }

  static generateStructuredData(post: BlogPost): object {
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      image: post.featured_image,
      datePublished: post.published_at,
      dateModified: post.updated_at,
      author: {
        '@type': 'Person',
        name: post.author.name,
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
        '@id': `${window.location.origin}/blog/${post.slug}`,
      },
    };
  }

  static generateCanonicalURL(slug: string): string {
    return `${window.location.origin}/blog/${slug}`;
  }
}

// Blog content templates for quick setup
export const SAMPLE_BLOG_POSTS: Partial<BlogPost>[] = [
  {
    title: 'How to Close More Real Estate Deals in 2024',
    slug: 'how-to-close-more-real-estate-deals-2024',
    excerpt: 'Discover proven strategies and tools that top real estate agents use to increase their closing rate and grow their business.',
    content: `# How to Close More Real Estate Deals in 2024

The real estate market continues to evolve, and successful agents are adapting their strategies to meet new challenges and opportunities. Here are the key tactics that industry leaders are using to close more deals this year.

## 1. Leverage Technology for Lead Generation

Modern CRM systems like DealHaven Suite help agents track leads more effectively...

## 2. Focus on Relationship Building

Long-term success comes from building genuine relationships with clients...

## 3. Master the Art of Follow-Up

Most deals are lost due to poor follow-up. Here's how to stay top-of-mind...

## Conclusion

By implementing these strategies and using the right tools, you can significantly increase your closing rate and build a more successful real estate business.`,
    categories: ['Sales', 'Strategy'],
    tags: ['closing', 'deals', 'CRM', 'real estate'],
    author: {
      name: 'Sarah Johnson',
      bio: 'Senior Real Estate Consultant with 10+ years of experience',
    },
    reading_time: 5,
  },
  {
    title: 'The Complete Guide to Real Estate CRM Selection',
    slug: 'complete-guide-real-estate-crm-selection',
    excerpt: 'Everything you need to know about choosing the right CRM for your real estate business, including features to look for and questions to ask.',
    content: `# The Complete Guide to Real Estate CRM Selection

Choosing the right CRM is one of the most important decisions you'll make for your real estate business. This comprehensive guide will help you make the right choice.

## Why You Need a Real Estate CRM

Without a proper CRM system, you're likely missing out on potential deals...

## Key Features to Look For

### 1. Lead Management
Your CRM should capture, organize, and nurture leads automatically...

### 2. Pipeline Management
Visual pipeline management helps you track deals at every stage...

### 3. Integration Capabilities
Look for systems that integrate with your existing tools...

## Questions to Ask Before You Buy

1. Does it integrate with MLS systems?
2. Can it handle both residential and commercial properties?
3. What's the learning curve for new users?

## Our Recommendation

Based on our analysis, DealHaven Suite stands out for its comprehensive feature set...`,
    categories: ['Technology', 'CRM'],
    tags: ['CRM', 'software', 'real estate', 'selection'],
    author: {
      name: 'Mike Chen',
      bio: 'Technology Consultant specializing in real estate software',
    },
    reading_time: 8,
  },
  {
    title: 'Top 10 Real Estate Marketing Trends for 2024',
    slug: 'top-10-real-estate-marketing-trends-2024',
    excerpt: 'Stay ahead of the competition with these emerging marketing trends that are reshaping how real estate professionals attract and engage clients.',
    content: `# Top 10 Real Estate Marketing Trends for 2024

The marketing landscape is constantly changing, and real estate professionals need to stay current to remain competitive. Here are the top trends shaping the industry this year.

## 1. Video-First Marketing

Video content continues to dominate social media and search results...

## 2. AI-Powered Personalization

Artificial intelligence is helping agents deliver more personalized experiences...

## 3. Virtual and Augmented Reality Tours

VR and AR technology is becoming more accessible and effective...

## 4. Hyper-Local Content Marketing

Creating content that speaks to specific neighborhoods and communities...

## 5. Social Commerce Integration

Selling directly through social media platforms is becoming mainstream...

## Conclusion

By embracing these trends early, you'll position yourself ahead of competitors and provide better service to your clients.`,
    categories: ['Marketing', 'Trends'],
    tags: ['marketing', 'trends', 'social media', 'video'],
    author: {
      name: 'Emily Rodriguez',
      bio: 'Digital Marketing Strategist for real estate professionals',
    },
    reading_time: 6,
  },
];

// Export singleton
export const blogManager = new BlogManager();
