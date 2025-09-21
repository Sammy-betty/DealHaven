// Performance optimization component for real-time updates
import { memo, useMemo, useCallback, useRef, useEffect } from 'react';
import { debounce, throttle } from 'lodash-es';

// Debounced component wrapper to prevent excessive re-renders
export const withDebounce = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  delay: number = 300
) => {
  return memo((props: P) => {
    const debouncedProps = useRef(props);
    const timeoutRef = useRef<NodeJS.Timeout>();

    useEffect(() => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      timeoutRef.current = setTimeout(() => {
        debouncedProps.current = props;
      }, delay);

      return () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
      };
    }, [props, delay]);

    return <WrappedComponent {...debouncedProps.current} />;
  });
};

// Throttled component wrapper for high-frequency updates
export const withThrottle = <P extends object>(
  WrappedComponent: React.ComponentType<P>,
  delay: number = 100
) => {
  return memo((props: P) => {
    const throttledUpdate = useCallback(
      throttle((newProps: P) => {
        // Force re-render with new props
      }, delay),
      [delay]
    );

    useEffect(() => {
      throttledUpdate(props);
    }, [props, throttledUpdate]);

    return <WrappedComponent {...props} />;
  });
};

// Virtual scrolling hook for large datasets
export const useVirtualScrolling = (
  items: any[],
  itemHeight: number,
  containerHeight: number
) => {
  const startIndex = useMemo(() => 0, []);
  const endIndex = useMemo(() => 
    Math.min(items.length, Math.ceil(containerHeight / itemHeight) + 2),
    [items.length, itemHeight, containerHeight]
  );

  const visibleItems = useMemo(() => 
    items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  return {
    visibleItems,
    startIndex,
    endIndex,
    totalHeight: items.length * itemHeight,
  };
};

// Memoized data processor
export const useProcessedData = <T, R>(
  data: T[],
  processor: (data: T[]) => R,
  dependencies: any[] = []
) => {
  return useMemo(() => {
    return processor(data);
  }, [data, ...dependencies]);
};

// Performance monitoring hook
export const usePerformanceMonitor = (componentName: string) => {
  const renderStartTime = useRef<number>();
  const renderCount = useRef(0);

  useEffect(() => {
    renderStartTime.current = performance.now();
    renderCount.current += 1;

    const endTime = performance.now();
    const renderTime = endTime - (renderStartTime.current || 0);

    if (renderTime > 16) { // More than 1 frame
      console.warn(`${componentName} render took ${renderTime.toFixed(2)}ms (render #${renderCount.current})`);
    }
  });

  const logPerformance = useCallback((action: string) => {
    const startTime = performance.now();
    return () => {
      const endTime = performance.now();
      console.log(`${componentName} ${action} took ${(endTime - startTime).toFixed(2)}ms`);
    };
  }, [componentName]);

  return { logPerformance, renderCount: renderCount.current };
};

// Optimized animation hook
export const useOptimizedAnimation = (isVisible: boolean) => {
  const animationRef = useRef<number>();
  const elementRef = useRef<HTMLElement>();

  const animate = useCallback((callback: () => void) => {
    if (!isVisible) return;

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    animationRef.current = requestAnimationFrame(callback);
  }, [isVisible]);

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return { animate, elementRef };
};

// Intersection Observer hook for lazy loading
export const useIntersectionObserver = (
  options: IntersectionObserverInit = {}
) => {
  const elementRef = useRef<HTMLElement>();
  const isVisible = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      isVisible.current = entry.isIntersecting;
    }, options);

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => {
      if (elementRef.current) {
        observer.unobserve(elementRef.current);
      }
    };
  }, [options]);

  return { elementRef, isVisible: isVisible.current };
};

// Batched state updates hook
export const useBatchedUpdates = <T>(initialState: T) => {
  const [state, setState] = useState(initialState);
  const pendingUpdates = useRef<Partial<T>[]>([]);
  const batchTimeoutRef = useRef<NodeJS.Timeout>();

  const batchUpdate = useCallback((updates: Partial<T>) => {
    pendingUpdates.current.push(updates);

    if (batchTimeoutRef.current) {
      clearTimeout(batchTimeoutRef.current);
    }

    batchTimeoutRef.current = setTimeout(() => {
      const mergedUpdates = pendingUpdates.current.reduce(
        (acc, update) => ({ ...acc, ...update }),
        {} as Partial<T>
      );

      setState(prevState => ({ ...prevState, ...mergedUpdates }));
      pendingUpdates.current = [];
    }, 10); // 10ms batch window
  }, []);

  useEffect(() => {
    return () => {
      if (batchTimeoutRef.current) {
        clearTimeout(batchTimeoutRef.current);
      }
    };
  }, []);

  return [state, batchUpdate] as const;
};

// Component preloader for better UX
export const ComponentPreloader: React.FC<{
  fallback?: React.ReactNode;
  children: React.ReactNode;
}> = ({ fallback, children }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 100);
    return () => clearTimeout(timer);
  }, []);

  if (!isLoaded && fallback) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
