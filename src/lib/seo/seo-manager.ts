// Global SEO management system for DealHaven Suite

export interface SEOMetadata {
  title: string;
  description: string;
  canonical?: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  ogImageAlt?: string;
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  twitterCreator?: string;
  twitterSite?: string;
  keywords?: string[];
  noindex?: boolean;
  nofollow?: boolean;
  structuredData?: any;
  customMeta?: Array<{ name?: string; property?: string; content: string; }>;
}

export interface BlogSEOData extends SEOMetadata {
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
}

export class SEOManager {
  private static instance: SEOManager;

  static getInstance(): SEOManager {
    if (!SEOManager.instance) {
      SEOManager.instance = new SEOManager();
    }
    return SEOManager.instance;
  }

  // Apply SEO metadata to the document head
  applySEO(metadata: SEOMetadata): void {
    // Set title
    document.title = metadata.title;

    // Set or update meta tags
    this.setMetaTag('description', metadata.description);
    
    if (metadata.keywords?.length) {
      this.setMetaTag('keywords', metadata.keywords.join(', '));
    }

    // Set canonical URL
    const canonical = metadata.canonical || window.location.href;
    this.setLinkTag('canonical', canonical);

    // Open Graph tags
    this.setMetaTag('og:title', metadata.title, true);
    this.setMetaTag('og:description', metadata.description, true);
    this.setMetaTag('og:type', metadata.ogType || 'website', true);
    this.setMetaTag('og:url', canonical, true);
    
    if (metadata.ogImage) {
      this.setMetaTag('og:image', metadata.ogImage, true);
      if (metadata.ogImageAlt) {
        this.setMetaTag('og:image:alt', metadata.ogImageAlt, true);
      }
    }

    // Twitter Card tags
    this.setMetaTag('twitter:card', metadata.twitterCard || 'summary_large_image', true);
    this.setMetaTag('twitter:title', metadata.title, true);
    this.setMetaTag('twitter:description', metadata.description, true);
    
    if (metadata.twitterCreator) {
      this.setMetaTag('twitter:creator', metadata.twitterCreator, true);
    }
    
    if (metadata.twitterSite) {
      this.setMetaTag('twitter:site', metadata.twitterSite, true);
    }

    if (metadata.ogImage) {
      this.setMetaTag('twitter:image', metadata.ogImage, true);
    }

    // Robots meta tag
    if (metadata.noindex || metadata.nofollow) {
      const robotsContent = [];
      if (metadata.noindex) robotsContent.push('noindex');
      if (metadata.nofollow) robotsContent.push('nofollow');
      this.setMetaTag('robots', robotsContent.join(', '));
    }

    // Custom meta tags
    if (metadata.customMeta) {
      metadata.customMeta.forEach(meta => {
        if (meta.name) {
          this.setMetaTag(meta.name, meta.content);
        } else if (meta.property) {
          this.setMetaTag(meta.property, meta.content, true);
        }
      });
    }

    // Structured data
    if (metadata.structuredData) {
      this.setStructuredData(metadata.structuredData);
    }
  }

  // Apply blog-specific SEO metadata
  applyBlogSEO(blogData: BlogSEOData): void {
    // Apply base SEO
    this.applySEO(blogData);

    // Blog-specific Open Graph tags
    if (blogData.publishedTime) {
      this.setMetaTag('article:published_time', blogData.publishedTime, true);
    }
    
    if (blogData.modifiedTime) {
      this.setMetaTag('article:modified_time', blogData.modifiedTime, true);
    }
    
    if (blogData.author) {
      this.setMetaTag('article:author', blogData.author, true);
    }
    
    if (blogData.section) {
      this.setMetaTag('article:section', blogData.section, true);
    }
    
    if (blogData.tags?.length) {
      blogData.tags.forEach(tag => {
        this.addMetaTag('article:tag', tag, true);
      });
    }

    // Generate blog structured data
    const blogStructuredData = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: blogData.title,
      description: blogData.description,
      datePublished: blogData.publishedTime,
      dateModified: blogData.modifiedTime || blogData.publishedTime,
      author: {
        "@type": "Person",
        name: blogData.author || "DealHaven Suite Team"
      },
      publisher: {
        "@type": "Organization",
        name: "DealHaven Suite",
        logo: {
          "@type": "ImageObject",
          url: `${window.location.origin}/logo.png`
        }
      },
      image: blogData.ogImage,
      url: blogData.canonical || window.location.href,
      keywords: blogData.keywords?.join(', '),
    };

    this.setStructuredData(blogStructuredData);
  }

  // Generate SEO-optimized URLs
  generateSEOUrl(title: string, baseUrl?: string): string {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens

    return baseUrl ? `${baseUrl}/${slug}` : slug;
  }

  // Generate meta description from content
  generateMetaDescription(content: string, maxLength: number = 160): string {
    // Remove HTML tags and normalize whitespace
    const cleanContent = content
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleanContent.length <= maxLength) {
      return cleanContent;
    }

    // Cut at word boundary
    const truncated = cleanContent.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    
    return lastSpace > 0 
      ? truncated.substring(0, lastSpace) + '...'
      : truncated.substring(0, maxLength - 3) + '...';
  }

  // Extract keywords from content
  extractKeywords(content: string, title: string, maxKeywords: number = 10): string[] {
    const text = `${title} ${content}`.toLowerCase();
    
    // Common stop words to exclude
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
      'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can',
      'this', 'that', 'these', 'those', 'i', 'me', 'my', 'mine', 'you', 'your', 'yours',
      'he', 'him', 'his', 'she', 'her', 'hers', 'it', 'its', 'we', 'us', 'our', 'ours',
      'they', 'them', 'their', 'theirs'
    ]);

    // Extract words and count frequency
    const words = text
      .replace(/[^a-z\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word));

    const wordCount: Record<string, number> = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    // Sort by frequency and return top keywords
    return Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, maxKeywords)
      .map(([word]) => word);
  }

  // Private helper methods
  private setMetaTag(name: string, content: string, isProperty: boolean = false): void {
    const attr = isProperty ? 'property' : 'name';
    const selector = `meta[${attr}="${name}"]`;
    
    let meta = document.querySelector(selector) as HTMLMetaElement;
    if (meta) {
      meta.content = content;
    } else {
      meta = document.createElement('meta');
      meta.setAttribute(attr, name);
      meta.content = content;
      document.head.appendChild(meta);
    }
  }

  private addMetaTag(name: string, content: string, isProperty: boolean = false): void {
    const attr = isProperty ? 'property' : 'name';
    const meta = document.createElement('meta');
    meta.setAttribute(attr, name);
    meta.content = content;
    document.head.appendChild(meta);
  }

  private setLinkTag(rel: string, href: string): void {
    let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement;
    if (link) {
      link.href = href;
    } else {
      link = document.createElement('link');
      link.rel = rel;
      link.href = href;
      document.head.appendChild(link);
    }
  }

  private setStructuredData(data: any): void {
    // Remove existing structured data script
    const existingScript = document.querySelector('script[type="application/ld+json"]');
    if (existingScript) {
      existingScript.remove();
    }

    // Add new structured data
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  // Clean up SEO elements when component unmounts
  cleanup(): void {
    // Remove dynamic meta tags (keep static ones)
    const dynamicMetaTags = document.querySelectorAll('meta[data-dynamic="true"]');
    dynamicMetaTags.forEach(tag => tag.remove());

    // Remove structured data
    const structuredDataScript = document.querySelector('script[type="application/ld+json"]');
    if (structuredDataScript) {
      structuredDataScript.remove();
    }
  }

  // Preload critical resources
  preloadResource(href: string, as: string, type?: string): void {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = href;
    link.as = as;
    if (type) link.type = type;
    document.head.appendChild(link);
  }

  // Generate breadcrumb structured data
  generateBreadcrumbSchema(breadcrumbs: Array<{ name: string; url: string }>): any {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: item.url
      }))
    };
  }
}

// Export singleton instance
export const seoManager = SEOManager.getInstance();

// Default SEO configuration for DealHaven Suite
export const defaultSEOConfig = {
  siteName: 'DealHaven Suite',
  siteUrl: 'https://dealhaven.com',
  defaultTitle: 'Real Estate CRM SaaS | DealHaven Suite',
  defaultDescription: 'All-in-one Real Estate CRM: listings, leads, deals, scheduling, payments & analytics.',
  defaultOGImage: '/og-image.jpg',
  twitterSite: '@dealhaven',
  defaultKeywords: ['real estate CRM', 'property management', 'lead generation', 'deal tracking', 'real estate software']
};
