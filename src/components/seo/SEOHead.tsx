// SEO Head component for dynamic meta tag management

import React, { useEffect } from 'react';
import { seoManager, SEOMetadata } from '@/lib/seo/seo-manager';

interface SEOHeadProps {
  title: string;
  description: string;
  canonical?: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  ogImageAlt?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  noindex?: boolean;
  nofollow?: boolean;
  structuredData?: object;
  keywords?: string[];
  author?: string;
  publishedDate?: string;
  modifiedDate?: string;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  canonical,
  ogType = 'website',
  ogImage,
  ogImageAlt,
  twitterCard = 'summary_large_image',
  noindex = false,
  nofollow = false,
  structuredData,
  keywords = [],
  author,
  publishedDate,
  modifiedDate,
}) => {
  useEffect(() => {
    // Use the centralized SEO manager
    const seoData: SEOMetadata = {
      title,
      description,
      canonical,
      ogType,
      ogImage,
      ogImageAlt,
      twitterCard,
      noindex,
      nofollow,
      structuredData,
      keywords,
      customMeta: [
        { name: 'author', content: author || 'DealHaven Suite Team' },
        { name: 'theme-color', content: '#3b82f6' },
        { name: 'format-detection', content: 'telephone=no' },
        { name: 'language', content: 'en-US' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:site_name', content: 'DealHaven Suite' },
        { name: 'twitter:site', content: '@DealHavenSuite' },
        { name: 'generator', content: 'DealHaven Suite - React + Vite' },
      ].filter(meta => meta.content),
    };

    // Add article-specific meta for blog posts
    if (ogType === 'article') {
      if (publishedDate || modifiedDate || author) {
        seoData.customMeta = [
          ...(seoData.customMeta || []),
          ...(publishedDate ? [{ property: 'article:published_time', content: publishedDate }] : []),
          ...(modifiedDate ? [{ property: 'article:modified_time', content: modifiedDate }] : []),
          ...(author ? [{ property: 'article:author', content: author }] : []),
        ];
      }
    }

    seoManager.applySEO(seoData);

    // Cleanup function
    return () => {
      // SEO manager handles cleanup internally
    };
  }, [
    title,
    description,
    canonical,
    ogType,
    ogImage,
    ogImageAlt,
    twitterCard,
    noindex,
    nofollow,
    structuredData,
    keywords,
    author,
    publishedDate,
    modifiedDate,
  ]);

  // This component doesn't render anything visible
  return null;
};

// Pre-built SEO configurations for common page types
export const SEOConfigs = {
  homepage: {
    title: 'Real Estate CRM SaaS | DealHaven Suite',
    description: 'All-in-one Real Estate CRM: listings, leads, deals, scheduling, payments & analytics. Built for global realtors, teams and management companies.',
    keywords: ['real estate CRM', 'property management', 'lead generation', 'real estate software'],
    ogType: 'website' as const,
  },
  
  blog: {
    title: 'Real Estate CRM Blog | DealHaven Suite',
    description: 'Expert insights, industry trends, and practical tips to help you grow your real estate business.',
    keywords: ['real estate tips', 'CRM best practices', 'property management', 'real estate marketing'],
    ogType: 'website' as const,
  },
  
  caseStudies: {
    title: 'Success Stories | DealHaven Suite Case Studies',
    description: 'Discover how real estate professionals are growing their business with DealHaven Suite. Read detailed case studies and success stories.',
    keywords: ['real estate success stories', 'CRM case studies', 'customer testimonials'],
    ogType: 'website' as const,
  },
  
  demo: {
    title: 'Interactive Demo | DealHaven Suite',
    description: 'Take a guided tour of DealHaven Suite and see how our real estate CRM can transform your business. No signup required.',
    keywords: ['real estate CRM demo', 'product tour', 'software demonstration'],
    ogType: 'website' as const,
  },
};

// Hook for dynamic SEO updates
export const useSEO = (config: Partial<SEOHeadProps>) => {
  useEffect(() => {
    // This will trigger the SEOHead component's useEffect
  }, [config]);
};

export default SEOHead;
