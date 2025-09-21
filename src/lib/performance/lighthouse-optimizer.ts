// Lighthouse and Core Web Vitals optimization utilities

export interface LighthouseMetrics {
  performanceScore: number;
  accessibilityScore: number;
  bestPracticesScore: number;
  seoScore: number;
  pwaScore: number;
  metrics: {
    fcp: number; // First Contentful Paint
    lcp: number; // Largest Contentful Paint
    fid: number; // First Input Delay
    cls: number; // Cumulative Layout Shift
    si: number;  // Speed Index
    tbt: number; // Total Blocking Time
  };
}

export class LighthouseOptimizer {
  private observer: PerformanceObserver | null = null;
  private metrics: Partial<LighthouseMetrics['metrics']> = {};
  private thresholds = {
    fcp: 1800,   // ms - Good: <1.8s, Poor: >3.0s
    lcp: 2500,   // ms - Good: <2.5s, Poor: >4.0s
    fid: 100,    // ms - Good: <100ms, Poor: >300ms
    cls: 0.1,    // ratio - Good: <0.1, Poor: >0.25
    tbt: 200     // ms - Good: <200ms, Poor: >600ms
  };

  constructor() {
    this.initializeObservers();
    this.preloadCriticalResources();
    this.optimizeImages();
    this.reduceLayoutShifts();
  }

  private initializeObservers() {
    if (!('PerformanceObserver' in window)) return;

    // First Contentful Paint (FCP)
    this.observeMetric('first-contentful-paint', (value) => {
      this.metrics.fcp = value;
      this.reportMetric('FCP', value, this.thresholds.fcp);
    });

    // Largest Contentful Paint (LCP)
    this.observeMetric('largest-contentful-paint', (value) => {
      this.metrics.lcp = value;
      this.reportMetric('LCP', value, this.thresholds.lcp);
    });

    // First Input Delay (FID)
    this.observeMetric('first-input', (value) => {
      this.metrics.fid = value;
      this.reportMetric('FID', value, this.thresholds.fid);
    });

    // Cumulative Layout Shift (CLS)
    this.observeCLS();

    // Total Blocking Time (TBT)
    this.observeTBT();
  }

  private observeMetric(entryType: string, callback: (value: number) => void) {
    try {
      if (entryType === 'first-contentful-paint') {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              callback(entry.startTime);
              observer.disconnect();
            }
          }
        });
        observer.observe({ entryTypes: ['paint'] });
      } else if (entryType === 'largest-contentful-paint') {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          if (lastEntry) {
            callback(lastEntry.startTime);
          }
        });
        observer.observe({ entryTypes: ['largest-contentful-paint'] });
      } else if (entryType === 'first-input') {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const fidEntry = entry as any;
            callback(fidEntry.processingStart - fidEntry.startTime);
            observer.disconnect();
          }
        });
        observer.observe({ entryTypes: ['first-input'] });
      }
    } catch (error) {
      console.warn(`Failed to observe ${entryType}:`, error);
    }
  }

  private observeCLS() {
    let clsValue = 0;
    let sessionValue = 0;
    let sessionEntries: any[] = [];

    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            const firstSessionEntry = sessionEntries[0];
            const lastSessionEntry = sessionEntries[sessionEntries.length - 1];

            // If the entry occurred less than 1 second after the previous entry and
            // less than 5 seconds after the first entry in the session, include the
            // entry in the current session. Otherwise, start a new session.
            if (sessionValue && 
                (entry as any).startTime - lastSessionEntry.startTime < 1000 &&
                (entry as any).startTime - firstSessionEntry.startTime < 5000) {
              sessionValue += (entry as any).value;
              sessionEntries.push(entry);
            } else {
              sessionValue = (entry as any).value;
              sessionEntries = [entry];
            }

            // If the current session value is larger than the current CLS value,
            // update CLS and the entries contributing to it.
            if (sessionValue > clsValue) {
              clsValue = sessionValue;
            }
          }
        }

        this.metrics.cls = clsValue;
        this.reportMetric('CLS', clsValue, this.thresholds.cls);
      });

      observer.observe({ entryTypes: ['layout-shift'] });
    } catch (error) {
      console.warn('Failed to observe CLS:', error);
    }
  }

  private observeTBT() {
    try {
      let tbt = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'measure') {
            const blockingTime = Math.max(0, entry.duration - 50);
            tbt += blockingTime;
          }
        }
        
        this.metrics.tbt = tbt;
        this.reportMetric('TBT', tbt, this.thresholds.tbt);
      });

      observer.observe({ entryTypes: ['measure'] });
    } catch (error) {
      console.warn('Failed to observe TBT:', error);
    }
  }

  private reportMetric(name: string, value: number, threshold: number) {
    const status = value <= threshold ? 'good' : value <= threshold * 2 ? 'needs-improvement' : 'poor';
    
    console.log(`${name}: ${value.toFixed(2)}ms - ${status.toUpperCase()}`);

    // Report to analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'web_vital', {
        event_category: 'Web Vitals',
        event_label: name,
        value: Math.round(value),
        custom_parameter_1: status
      });
    }
  }

  private preloadCriticalResources() {
    // Preload critical fonts
    const criticalFonts = [
      'Inter-Regular.woff2',
      'Inter-Medium.woff2',
      'Inter-Bold.woff2'
    ];

    criticalFonts.forEach(font => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'font';
      link.type = 'font/woff2';
      link.crossOrigin = 'anonymous';
      link.href = `/fonts/${font}`;
      document.head.appendChild(link);
    });

    // Preload critical API endpoints
    const criticalEndpoints = [
      '/api/user/profile',
      '/api/notifications/unread',
      '/api/dashboard/summary'
    ];

    criticalEndpoints.forEach(endpoint => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = endpoint;
      document.head.appendChild(link);
    });

    // DNS prefetch for external domains
    const externalDomains = [
      'fonts.googleapis.com',
      'fonts.gstatic.com',
      'api.mapbox.com',
      'cdn.jsdelivr.net'
    ];

    externalDomains.forEach(domain => {
      const link = document.createElement('link');
      link.rel = 'dns-prefetch';
      link.href = `//${domain}`;
      document.head.appendChild(link);
    });
  }

  private optimizeImages() {
    // Add intersection observer for lazy loading
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              const img = entry.target as HTMLImageElement;
              if (img.dataset.src) {
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                imageObserver.unobserve(img);
              }
            }
          });
        },
        { rootMargin: '50px 0px' }
      );

      // Observe images with data-src attribute
      document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('img[data-src]').forEach(img => {
          imageObserver.observe(img);
        });
      });
    }

    // Add responsive image support
    this.addResponsiveImageSupport();
  }

  private addResponsiveImageSupport() {
    // Create a style for responsive images
    const style = document.createElement('style');
    style.textContent = `
      .responsive-img {
        width: 100%;
        height: auto;
        object-fit: cover;
      }
      
      .lazy-img {
        opacity: 0;
        transition: opacity 0.3s;
      }
      
      .lazy-img.loaded {
        opacity: 1;
      }
      
      /* Prevent layout shift with aspect ratio containers */
      .aspect-ratio-container {
        position: relative;
        width: 100%;
      }
      
      .aspect-ratio-container::before {
        content: '';
        display: block;
        padding-bottom: var(--aspect-ratio, 56.25%); /* 16:9 default */
      }
      
      .aspect-ratio-container > img {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    `;
    document.head.appendChild(style);
  }

  private reduceLayoutShifts() {
    // Add size attributes to images to prevent layout shifts
    document.addEventListener('DOMContentLoaded', () => {
      const images = document.querySelectorAll('img:not([width]):not([height])');
      images.forEach((img: HTMLImageElement) => {
        // Set explicit dimensions or use CSS aspect ratio
        if (!img.style.aspectRatio) {
          img.style.aspectRatio = '16/9'; // Default aspect ratio
        }
      });
    });

    // Reserve space for dynamic content
    this.reserveSpaceForDynamicContent();
  }

  private reserveSpaceForDynamicContent() {
    // Add CSS for skeleton screens and placeholder content
    const style = document.createElement('style');
    style.textContent = `
      .content-placeholder {
        min-height: 200px;
        background: linear-gradient(90deg, #f0f0f0 25%, transparent 37%, #f0f0f0 63%);
        background-size: 400% 100%;
        animation: skeleton-loading 1.5s ease-in-out infinite;
      }
      
      @keyframes skeleton-loading {
        0% {
          background-position: 100% 50%;
        }
        100% {
          background-position: -100% 50%;
        }
      }
      
      .table-placeholder {
        min-height: 300px;
      }
      
      .card-placeholder {
        min-height: 150px;
      }
    `;
    document.head.appendChild(style);
  }

  // Public methods for manual optimization
  public optimizeFont(fontFamily: string, fontWeight: string = '400') {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = 'font/woff2';
    link.crossOrigin = 'anonymous';
    link.href = `/fonts/${fontFamily}-${fontWeight}.woff2`;
    document.head.appendChild(link);
  }

  public prefetchRoute(path: string) {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = path;
    document.head.appendChild(link);
  }

  public preloadCriticalCSS(href: string) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = href;
    link.onload = function() {
      (this as HTMLLinkElement).rel = 'stylesheet';
    };
    document.head.appendChild(link);
  }

  public getMetrics(): Partial<LighthouseMetrics['metrics']> {
    return { ...this.metrics };
  }

  public generateReport(): LighthouseMetrics | null {
    if (Object.keys(this.metrics).length < 3) {
      console.warn('Not enough metrics collected for report');
      return null;
    }

    // Calculate performance score based on weighted metrics
    const weights = {
      fcp: 0.1,
      lcp: 0.25,
      fid: 0.1,
      cls: 0.15,
      tbt: 0.3,
      si: 0.1
    };

    let performanceScore = 0;
    let totalWeight = 0;

    Object.entries(weights).forEach(([metric, weight]) => {
      const value = this.metrics[metric as keyof typeof this.metrics];
      if (value !== undefined) {
        const threshold = this.thresholds[metric as keyof typeof this.thresholds];
        const score = Math.max(0, Math.min(100, 100 - (value / threshold) * 100));
        performanceScore += score * weight;
        totalWeight += weight;
      }
    });

    performanceScore = totalWeight > 0 ? performanceScore / totalWeight : 0;

    return {
      performanceScore: Math.round(performanceScore),
      accessibilityScore: 95, // Placeholder - would need actual audit
      bestPracticesScore: 92, // Placeholder - would need actual audit
      seoScore: 90, // Placeholder - would need actual audit
      pwaScore: 85, // Placeholder - would need actual audit
      metrics: this.metrics as LighthouseMetrics['metrics']
    };
  }
}

// Singleton instance
export const lighthouseOptimizer = new LighthouseOptimizer();

// Hook for React components to use lighthouse optimization
import { useEffect, useCallback } from 'react';

export const useLighthouseOptimization = () => {
  useEffect(() => {
    // Initialize optimizer
    return () => {
      // Cleanup if needed
    };
  }, []);

  const preloadRoute = useCallback((path: string) => {
    lighthouseOptimizer.prefetchRoute(path);
  }, []);

  const preloadFont = useCallback((fontFamily: string, fontWeight?: string) => {
    lighthouseOptimizer.optimizeFont(fontFamily, fontWeight);
  }, []);

  const getMetrics = useCallback(() => {
    return lighthouseOptimizer.getMetrics();
  }, []);

  const generateReport = useCallback(() => {
    return lighthouseOptimizer.generateReport();
  }, []);

  return {
    preloadRoute,
    preloadFont,
    getMetrics,
    generateReport
  };
};
