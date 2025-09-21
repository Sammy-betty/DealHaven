import { useEffect, useCallback, useRef } from 'react';

interface PerformanceMetrics {
  fcp?: number; // First Contentful Paint
  lcp?: number; // Largest Contentful Paint
  fid?: number; // First Input Delay
  cls?: number; // Cumulative Layout Shift
  ttfb?: number; // Time to First Byte
}

interface PerformanceConfig {
  reportUrl?: string;
  sampleRate?: number;
  enabledMetrics?: (keyof PerformanceMetrics)[];
  onMetric?: (metric: { name: string; value: number; id: string }) => void;
}

export const usePerformanceMonitoring = (config: PerformanceConfig = {}) => {
  const {
    reportUrl,
    sampleRate = 1.0,
    enabledMetrics = ['fcp', 'lcp', 'fid', 'cls', 'ttfb'],
    onMetric
  } = config;

  const metricsRef = useRef<PerformanceMetrics>({});
  const observersRef = useRef<{ [key: string]: PerformanceObserver }>({});

  const reportMetric = useCallback((metric: { name: string; value: number; id: string }) => {
    if (Math.random() > sampleRate) return;

    // Call custom handler
    onMetric?.(metric);

    // Log to console in development
    if (import.meta.env.DEV) {
      console.log(`Performance metric: ${metric.name} = ${metric.value}ms`);
    }

    // Send to analytics
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'timing_complete', {
        name: metric.name,
        value: Math.round(metric.value),
        custom_map: { metric_id: metric.id }
      });
    }

    // Send to custom endpoint
    if (reportUrl) {
      fetch(reportUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metric: metric.name,
          value: metric.value,
          id: metric.id,
          url: window.location.href,
          userAgent: navigator.userAgent,
          timestamp: Date.now()
        })
      }).catch(console.warn);
    }
  }, [sampleRate, onMetric, reportUrl]);

  // Measure Core Web Vitals
  useEffect(() => {
    if (!('PerformanceObserver' in window)) return;

    // First Contentful Paint (FCP)
    if (enabledMetrics.includes('fcp')) {
      try {
        const fcpObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              const value = entry.startTime;
              metricsRef.current.fcp = value;
              reportMetric({ name: 'FCP', value, id: 'fcp' });
              fcpObserver.disconnect();
            }
          }
        });
        fcpObserver.observe({ entryTypes: ['paint'] });
        observersRef.current.fcp = fcpObserver;
      } catch (e) {
        console.warn('Failed to observe FCP:', e);
      }
    }

    // Largest Contentful Paint (LCP)
    if (enabledMetrics.includes('lcp')) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          if (lastEntry) {
            const value = lastEntry.startTime;
            metricsRef.current.lcp = value;
            reportMetric({ name: 'LCP', value, id: 'lcp' });
          }
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        observersRef.current.lcp = lcpObserver;
      } catch (e) {
        console.warn('Failed to observe LCP:', e);
      }
    }

    // First Input Delay (FID)
    if (enabledMetrics.includes('fid')) {
      try {
        const fidObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const fidEntry = entry as any;
            const value = fidEntry.processingStart - fidEntry.startTime;
            metricsRef.current.fid = value;
            reportMetric({ name: 'FID', value, id: 'fid' });
            fidObserver.disconnect();
          }
        });
        fidObserver.observe({ entryTypes: ['first-input'] });
        observersRef.current.fid = fidObserver;
      } catch (e) {
        console.warn('Failed to observe FID:', e);
      }
    }

    // Cumulative Layout Shift (CLS)
    if (enabledMetrics.includes('cls')) {
      try {
        let clsValue = 0;
        const clsObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const layoutShiftEntry = entry as any;
            if (!layoutShiftEntry.hadRecentInput) {
              clsValue += layoutShiftEntry.value;
            }
          }
          metricsRef.current.cls = clsValue;
          reportMetric({ name: 'CLS', value: clsValue, id: 'cls' });
        });
        clsObserver.observe({ entryTypes: ['layout-shift'] });
        observersRef.current.cls = clsObserver;
      } catch (e) {
        console.warn('Failed to observe CLS:', e);
      }
    }

    // Time to First Byte (TTFB)
    if (enabledMetrics.includes('ttfb')) {
      try {
        const navigationObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const navEntry = entry as PerformanceNavigationTiming;
            const value = navEntry.responseStart - navEntry.fetchStart;
            metricsRef.current.ttfb = value;
            reportMetric({ name: 'TTFB', value, id: 'ttfb' });
            navigationObserver.disconnect();
          }
        });
        navigationObserver.observe({ entryTypes: ['navigation'] });
        observersRef.current.ttfb = navigationObserver;
      } catch (e) {
        console.warn('Failed to observe TTFB:', e);
      }
    }

    // Cleanup observers
    return () => {
      Object.values(observersRef.current).forEach(observer => {
        observer.disconnect();
      });
      observersRef.current = {};
    };
  }, [enabledMetrics, reportMetric]);

  const measureCustomMetric = useCallback((name: string, value: number, id?: string) => {
    reportMetric({ name, value, id: id || name.toLowerCase() });
  }, [reportMetric]);

  const measureFunction = useCallback(<T extends (...args: any[]) => any>(
    fn: T,
    name: string
  ) => {
    return ((...args: Parameters<T>): ReturnType<T> => {
      const start = performance.now();
      const result = fn(...args);
      const end = performance.now();
      measureCustomMetric(name, end - start, `${name}-${Date.now()}`);
      return result;
    }) as T;
  }, [measureCustomMetric]);

  const measureAsync = useCallback(async <T>(
    fn: () => Promise<T>,
    name: string
  ): Promise<T> => {
    const start = performance.now();
    try {
      const result = await fn();
      const end = performance.now();
      measureCustomMetric(name, end - start, `${name}-${Date.now()}`);
      return result;
    } catch (error) {
      const end = performance.now();
      measureCustomMetric(`${name}-error`, end - start, `${name}-error-${Date.now()}`);
      throw error;
    }
  }, [measureCustomMetric]);

  const getMetrics = useCallback(() => {
    return { ...metricsRef.current };
  }, []);

  return {
    measureCustomMetric,
    measureFunction,
    measureAsync,
    getMetrics
  };
};

// Hook for monitoring resource loading
export const useResourceMonitoring = () => {
  const [resourceMetrics, setResourceMetrics] = useState<PerformanceResourceTiming[]>([]);

  useEffect(() => {
    if (!('PerformanceObserver' in window)) return;

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries() as PerformanceResourceTiming[];
      setResourceMetrics(prev => [...prev, ...entries]);

      // Report slow resources
      entries.forEach(entry => {
        if (entry.duration > 1000) { // Resources taking more than 1s
          console.warn(`Slow resource: ${entry.name} took ${entry.duration}ms`);
          
          if (typeof window !== 'undefined' && window.gtag) {
            window.gtag('event', 'slow_resource', {
              resource_name: entry.name,
              duration: Math.round(entry.duration),
              resource_type: entry.initiatorType
            });
          }
        }
      });
    });

    observer.observe({ entryTypes: ['resource'] });

    return () => observer.disconnect();
  }, []);

  const getResourcesByType = useCallback((type: string) => {
    return resourceMetrics.filter(resource => resource.initiatorType === type);
  }, [resourceMetrics]);

  const getSlowResources = useCallback((threshold = 1000) => {
    return resourceMetrics.filter(resource => resource.duration > threshold);
  }, [resourceMetrics]);

  return {
    resourceMetrics,
    getResourcesByType,
    getSlowResources
  };
};

// Hook for monitoring memory usage
export const useMemoryMonitoring = () => {
  const [memoryInfo, setMemoryInfo] = useState<any>(null);

  useEffect(() => {
    const updateMemoryInfo = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        setMemoryInfo({
          usedJSHeapSize: memory.usedJSHeapSize,
          totalJSHeapSize: memory.totalJSHeapSize,
          jsHeapSizeLimit: memory.jsHeapSizeLimit,
          usedPercentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
        });
      }
    };

    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  return memoryInfo;
};
