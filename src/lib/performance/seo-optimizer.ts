// SEO and meta tag optimization utilities

export interface SEOMetadata {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'product';
  siteName?: string;
  locale?: string;
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
}

export class SEOOptimizer {
  private defaultMetadata: SEOMetadata = {
    title: 'DealHaven Suite - Real Estate CRM',
    description: 'Complete real estate management platform for agents and brokerages',
    siteName: 'DealHaven Suite',
    locale: 'en_US',
    type: 'website'
  };

  constructor() {
    this.initializeSEO();
  }

  private initializeSEO() {
    // Add structured data schema
    this.addStructuredData();
    
    // Optimize meta tags
    this.optimizeBasicMetaTags();
    
    // Add Open Graph tags
    this.addOpenGraphTags(this.defaultMetadata);
    
    // Add Twitter Card tags
    this.addTwitterCardTags(this.defaultMetadata);
    
    // Add canonical URL
    this.addCanonicalURL();
    
    // Optimize robots meta
    this.optimizeRobotsMeta();
  }

  private addStructuredData() {
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'DealHaven Suite',
      description: 'Complete real estate management platform',
      url: window.location.origin,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web Browser',
      offers: {
        '@type': 'Offer',
        category: 'SaaS',
        price: '0',
        priceCurrency: 'USD'
      },
      creator: {
        '@type': 'Organization',
        name: 'DealHaven',
        url: window.location.origin
      },
      featureList: [
        'Lead Management',
        'Property Listings',
        'Deal Tracking',
        'Client Management',
        'Document Management',
        'Financial Reporting'
      ]
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData);
    document.head.appendChild(script);
  }

  private optimizeBasicMetaTags() {
    // Ensure viewport meta tag
    this.setMetaTag('viewport', 'width=device-width, initial-scale=1.0');
    
    // Add theme color
    this.setMetaTag('theme-color', '#667eea');
    
    // Add charset if not present
    if (!document.querySelector('meta[charset]')) {
      const charset = document.createElement('meta');
      charset.setAttribute('charset', 'utf-8');
      document.head.insertBefore(charset, document.head.firstChild);
    }
    
    // Add X-UA-Compatible for IE
    this.setMetaTag('http-equiv', 'IE=edge', 'X-UA-Compatible');
    
    // Security headers
    this.setMetaTag('referrer', 'strict-origin-when-cross-origin');
    this.setMetaTag('format-detection', 'telephone=no');
  }

  private addOpenGraphTags(metadata: SEOMetadata) {
    this.setMetaProperty('og:title', metadata.title);
    this.setMetaProperty('og:description', metadata.description);
    this.setMetaProperty('og:type', metadata.type || 'website');
    this.setMetaProperty('og:url', metadata.url || window.location.href);
    this.setMetaProperty('og:site_name', metadata.siteName || 'DealHaven Suite');
    this.setMetaProperty('og:locale', metadata.locale || 'en_US');
    
    if (metadata.image) {
      this.setMetaProperty('og:image', metadata.image);
      this.setMetaProperty('og:image:width', '1200');
      this.setMetaProperty('og:image:height', '630');
      this.setMetaProperty('og:image:type', 'image/png');
    }
    
    if (metadata.publishedTime) {
      this.setMetaProperty('article:published_time', metadata.publishedTime);
    }
    
    if (metadata.modifiedTime) {
      this.setMetaProperty('article:modified_time', metadata.modifiedTime);
    }
    
    if (metadata.author) {
      this.setMetaProperty('article:author', metadata.author);
    }
  }

  private addTwitterCardTags(metadata: SEOMetadata) {
    this.setMetaName('twitter:card', 'summary_large_image');
    this.setMetaName('twitter:title', metadata.title);
    this.setMetaName('twitter:description', metadata.description);
    
    if (metadata.image) {
      this.setMetaName('twitter:image', metadata.image);
    }
    
    // Add Twitter site handle if available
    this.setMetaName('twitter:site', '@dealhaven');
    this.setMetaName('twitter:creator', '@dealhaven');
  }

  private addCanonicalURL(url?: string) {
    const canonical = url || window.location.href;
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    
    link.href = canonical;
  }

  private optimizeRobotsMeta() {
    const isProduction = import.meta.env.PROD;
    const robotsContent = isProduction 
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, nofollow';
    
    this.setMetaName('robots', robotsContent);
    this.setMetaName('googlebot', robotsContent);
  }

  // Public methods for dynamic SEO updates
  public updatePageSEO(metadata: Partial<SEOMetadata>) {
    const fullMetadata = { ...this.defaultMetadata, ...metadata };
    
    // Update title
    if (fullMetadata.title) {
      document.title = fullMetadata.title;
      this.setMetaProperty('og:title', fullMetadata.title);
      this.setMetaName('twitter:title', fullMetadata.title);
    }
    
    // Update description
    if (fullMetadata.description) {
      this.setMetaName('description', fullMetadata.description);
      this.setMetaProperty('og:description', fullMetadata.description);
      this.setMetaName('twitter:description', fullMetadata.description);
    }
    
    // Update keywords
    if (fullMetadata.keywords && fullMetadata.keywords.length > 0) {
      this.setMetaName('keywords', fullMetadata.keywords.join(', '));
    }
    
    // Update Open Graph
    this.addOpenGraphTags(fullMetadata);
    
    // Update Twitter Cards
    this.addTwitterCardTags(fullMetadata);
    
    // Update canonical URL
    if (fullMetadata.url) {
      this.addCanonicalURL(fullMetadata.url);
    }
  }

  public addBreadcrumbStructuredData(breadcrumbs: Array<{ name: string; url: string }>) {
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url
      }))
    };

    this.addStructuredDataScript('breadcrumb', structuredData);
  }

  public addLocalBusinessStructuredData(businessData: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website: string;
  }) {
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: businessData.name,
      address: {
        '@type': 'PostalAddress',
        streetAddress: businessData.address
      },
      telephone: businessData.phone,
      email: businessData.email,
      url: businessData.website
    };

    this.addStructuredDataScript('business', structuredData);
  }

  public addFAQStructuredData(faqs: Array<{ question: string; answer: string }>) {
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    };

    this.addStructuredDataScript('faq', structuredData);
  }

  public optimizeForAccessibility() {
    // Add lang attribute if not present
    if (!document.documentElement.lang) {
      document.documentElement.lang = 'en';
    }
    
    // Add skip link for screen readers
    this.addSkipLink();
    
    // Ensure proper heading hierarchy
    this.checkHeadingHierarchy();
  }

  public generateSitemap(): string {
    const routes = [
      '/',
      '/auth',
      '/app',
      '/app/properties',
      '/app/leads',
      '/app/deals',
      '/app/clients',
      '/app/calendar',
      '/app/documents',
      '/app/finance',
      '/app/reports',
      '/app/settings'
    ];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(route => `
  <url>
    <loc>${window.location.origin}${route}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${route === '/' ? '1.0' : '0.8'}</priority>
  </url>
`).join('')}
</urlset>`;

    return sitemap;
  }

  // Helper methods
  private setMetaTag(name: string, content: string, attribute: string = 'name') {
    let meta = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;
    
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attribute, name);
      document.head.appendChild(meta);
    }
    
    meta.content = content;
  }

  private setMetaName(name: string, content: string) {
    this.setMetaTag(name, content, 'name');
  }

  private setMetaProperty(property: string, content: string) {
    this.setMetaTag(property, content, 'property');
  }

  private addStructuredDataScript(id: string, data: any) {
    // Remove existing script with same ID
    const existing = document.getElementById(`structured-data-${id}`);
    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.id = `structured-data-${id}`;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  private addSkipLink() {
    if (document.querySelector('.skip-link')) return;

    const skipLink = document.createElement('a');
    skipLink.href = '#main';
    skipLink.className = 'skip-link';
    skipLink.textContent = 'Skip to main content';
    skipLink.style.cssText = `
      position: absolute;
      top: -40px;
      left: 6px;
      background: #000;
      color: #fff;
      padding: 8px;
      text-decoration: none;
      z-index: 100;
    `;
    
    skipLink.addEventListener('focus', () => {
      skipLink.style.top = '6px';
    });
    
    skipLink.addEventListener('blur', () => {
      skipLink.style.top = '-40px';
    });
    
    document.body.insertBefore(skipLink, document.body.firstChild);
  }

  private checkHeadingHierarchy() {
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let lastLevel = 0;
    
    headings.forEach((heading) => {
      const level = parseInt(heading.tagName.charAt(1));
      if (level > lastLevel + 1) {
        console.warn(`Heading hierarchy issue: ${heading.tagName} follows h${lastLevel}`);
      }
      lastLevel = level;
    });
  }
}

// Singleton instance
export const seoOptimizer = new SEOOptimizer();

// React hook for SEO optimization
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const useSEOOptimization = (metadata?: Partial<SEOMetadata>) => {
  const location = useLocation();

  useEffect(() => {
    if (metadata) {
      const fullMetadata = {
        ...metadata,
        url: window.location.href
      };
      seoOptimizer.updatePageSEO(fullMetadata);
    }
  }, [metadata, location.pathname]);

  const updateSEO = (newMetadata: Partial<SEOMetadata>) => {
    seoOptimizer.updatePageSEO(newMetadata);
  };

  return { updateSEO };
};
