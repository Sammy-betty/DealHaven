import { useEffect, useRef, ReactNode } from 'react';
import { usePerformanceMonitoring } from '@/hooks/usePerformanceMonitoring';

interface PerformanceOptimizerProps {
  children: ReactNode;
  enableMonitoring?: boolean;
  enableImageOptimization?: boolean;
  enableMemoryCleanup?: boolean;
}

export const PerformanceOptimizer = ({
  children,
  enableMonitoring = true,
  enableImageOptimization = true,
  enableMemoryCleanup = true
}: PerformanceOptimizerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { measureCustomMetric } = usePerformanceMonitoring({
    sampleRate: 0.1, // Only monitor 10% of users to reduce overhead
    enabledMetrics: ['lcp', 'fid', 'cls']
  });

  // Implement various performance optimizations
  useEffect(() => {
    let memoryCleanupInterval: NodeJS.Timeout;
    let imageObserver: IntersectionObserver;

    // Memory cleanup
    if (enableMemoryCleanup) {
      memoryCleanupInterval = setInterval(() => {
        // Force garbage collection if available (Chrome DevTools)
        if ('gc' in window && typeof (window as any).gc === 'function') {
          (window as any).gc();
        }

        // Clear unused images from memory
        const images = document.querySelectorAll('img[data-loaded="true"]');
        images.forEach(img => {
          const rect = img.getBoundingClientRect();
          const viewportHeight = window.innerHeight;
          
          // If image is far from viewport, clear its src to free memory
          if (rect.bottom < -viewportHeight || rect.top > viewportHeight * 2) {
            (img as HTMLImageElement).src = '';
            img.removeAttribute('data-loaded');
          }
        });
      }, 30000); // Run every 30 seconds
    }

    // Image optimization with Intersection Observer
    if (enableImageOptimization) {
      imageObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const img = entry.target as HTMLImageElement;
            
            if (entry.isIntersecting) {
              // Image is visible, ensure it's loaded
              if (img.dataset.src && !img.dataset.loaded) {
                img.src = img.dataset.src;
                img.dataset.loaded = 'true';
                
                // Add fade-in effect
                img.style.opacity = '0';
                img.style.transition = 'opacity 0.3s ease-in-out';
                img.onload = () => {
                  img.style.opacity = '1';
                };
              }
            } else {
              // Image is not visible, consider lazy unloading for memory
              const rect = img.getBoundingClientRect();
              if (rect.bottom < -window.innerHeight || rect.top > window.innerHeight * 2) {
                // Image is far from viewport, placeholder it to save memory
                if (img.dataset.loaded === 'true' && img.dataset.src) {
                  img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIHZpZXdCb3g9IjAgMCAxMCAxMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSIjZjNmNGY2Ii8+Cjwvc3ZnPg==';
                  img.removeAttribute('data-loaded');
                }
              }
            }
          });
        },
        {
          root: null,
          rootMargin: '100px',
          threshold: 0.1
        }
      );

      // Observe all images in the container
      const observeImages = () => {
        const images = containerRef.current?.querySelectorAll('img[data-src]');
        images?.forEach(img => imageObserver.observe(img));
      };

      observeImages();
      
      // Re-observe when DOM changes
      const mutationObserver = new MutationObserver(observeImages);
      if (containerRef.current) {
        mutationObserver.observe(containerRef.current, {
          childList: true,
          subtree: true
        });
      }

      return () => {
        imageObserver.disconnect();
        mutationObserver.disconnect();
      };
    }

    return () => {
      if (memoryCleanupInterval) {
        clearInterval(memoryCleanupInterval);
      }
      if (imageObserver) {
        imageObserver.disconnect();
      }
    };
  }, [enableImageOptimization, enableMemoryCleanup]);

  // Monitor render performance
  useEffect(() => {
    if (!enableMonitoring) return;

    const start = performance.now();
    
    const measureRenderTime = () => {
      const end = performance.now();
      measureCustomMetric('component-render', end - start);
    };

    // Measure after next paint
    requestAnimationFrame(measureRenderTime);
  }, [enableMonitoring, measureCustomMetric]);

  return (
    <div 
      ref={containerRef}
      style={{ 
        contain: 'layout style paint', // CSS containment for better performance
        willChange: 'auto' // Let browser optimize
      }}
    >
      {children}
    </div>
  );
};

// HOC for wrapping components with performance monitoring
export const withPerformanceOptimization = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  options: {
    displayName?: string;
    enableImageOptimization?: boolean;
    enableMemoryCleanup?: boolean;
    enableMonitoring?: boolean;
  } = {}
) => {
  const {
    displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component',
    enableImageOptimization = true,
    enableMemoryCleanup = true,
    enableMonitoring = true
  } = options;

  const OptimizedComponent = (props: P) => (
    <PerformanceOptimizer
      enableImageOptimization={enableImageOptimization}
      enableMemoryCleanup={enableMemoryCleanup}
      enableMonitoring={enableMonitoring}
    >
      <WrappedComponent {...props} />
    </PerformanceOptimizer>
  );

  OptimizedComponent.displayName = `withPerformanceOptimization(${displayName})`;
  
  return OptimizedComponent;
};
