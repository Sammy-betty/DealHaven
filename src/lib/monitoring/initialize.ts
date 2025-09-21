// Initialize all monitoring and deployment systems for Phase 9

import { initializeSentry } from './sentry';
import { initializeHealthMonitoring } from './health-checks';
import { initializeMetricsMonitoring } from './metrics';
import { getConfig, getCurrentEnvironment, validateEnvironmentConfig, logger } from '../config/environment';

// Initialize all monitoring systems
export async function initializeMonitoring(): Promise<void> {
  try {
    logger.info('Starting Phase 9 monitoring initialization...');

    // Validate environment configuration first
    const validation = validateEnvironmentConfig();
    if (!validation.isValid) {
      logger.error('Environment configuration validation failed:', validation.errors);
      throw new Error(`Configuration errors: ${validation.errors.join(', ')}`);
    }

    if (validation.warnings.length > 0) {
      validation.warnings.forEach(warning => logger.warn(warning));
    }

    const config = getConfig();
    const environment = getCurrentEnvironment();
    
    logger.info(`Initializing monitoring for environment: ${environment}`);

    // Initialize error monitoring first (critical for catching initialization issues)
    try {
      initializeSentry();
      logger.info('✅ Sentry error monitoring initialized');
    } catch (error) {
      logger.error('Failed to initialize Sentry:', error);
      // Don't fail completely - continue with other monitoring
    }

    // Initialize health monitoring
    try {
      initializeHealthMonitoring();
      logger.info('✅ Health monitoring initialized');
    } catch (error) {
      logger.error('Failed to initialize health monitoring:', error);
    }

    // Initialize metrics and alerting
    try {
      initializeMetricsMonitoring();
      logger.info('✅ Metrics monitoring initialized');
    } catch (error) {
      logger.error('Failed to initialize metrics monitoring:', error);
    }

    // Set up deployment monitoring if in production
    if (environment === 'production') {
      try {
        await initializeDeploymentMonitoring();
        logger.info('✅ Deployment monitoring initialized');
      } catch (error) {
        logger.error('Failed to initialize deployment monitoring:', error);
      }
    }

    // Set up performance monitoring
    if (config.features.enablePerformanceMonitoring) {
      try {
        initializePerformanceMonitoring();
        logger.info('✅ Performance monitoring initialized');
      } catch (error) {
        logger.error('Failed to initialize performance monitoring:', error);
      }
    }

    // Register global error handlers
    registerGlobalErrorHandlers();

    // Log successful initialization
    logger.info('🚀 Phase 9 monitoring systems initialized successfully');
    
    // Send initialization metric
    if (typeof window !== 'undefined') {
      // Only import dynamically in browser environment
      const { metricsCollector } = await import('./metrics');
      metricsCollector.recordMetric('monitoring.initialization', 1, {
        environment,
        timestamp: new Date().toISOString(),
      });
    }

  } catch (error) {
    logger.error('Failed to initialize monitoring systems:', error);
    throw error;
  }
}

// Initialize deployment-specific monitoring
async function initializeDeploymentMonitoring(): Promise<void> {
  // This would typically set up canary deployment monitoring, 
  // tenant migration tracking, etc.
  
  // Monitor for deployment events
  if (typeof window !== 'undefined') {
    // Set up deployment event listeners
    const { canaryDeployment } = await import('../deployment/canary-rollout');
    const { tenantMigrationManager } = await import('../deployment/tenant-migration');
    
    // Log current deployment status
    const canaryStatus = canaryDeployment.getCurrentStatus();
    if (canaryStatus) {
      logger.info('Canary deployment detected:', {
        phase: canaryStatus.phase,
        percentage: canaryStatus.percentage,
      });
    }
  }
}

// Initialize performance monitoring
function initializePerformanceMonitoring(): void {
  if (typeof window === 'undefined') return;

  // Monitor Core Web Vitals
  const observeWebVitals = async () => {
    try {
      const { onCLS, onFID, onFCP, onLCP, onTTFB } = await import('web-vitals');
      const { metricsCollector } = await import('./metrics');
      
      onCLS(metric => {
        metricsCollector.recordMetric('webvitals.cls', metric.value, {
          rating: metric.rating,
        });
      });
      
      onFID(metric => {
        metricsCollector.recordMetric('webvitals.fid', metric.value, {
          rating: metric.rating,
        });
      });
      
      onFCP(metric => {
        metricsCollector.recordMetric('webvitals.fcp', metric.value, {
          rating: metric.rating,
        });
      });
      
      onLCP(metric => {
        metricsCollector.recordMetric('webvitals.lcp', metric.value, {
          rating: metric.rating,
        });
      });
      
      onTTFB(metric => {
        metricsCollector.recordMetric('webvitals.ttfb', metric.value, {
          rating: metric.rating,
        });
      });
      
    } catch (error) {
      logger.warn('Web Vitals monitoring not available:', error);
    }
  };

  // Observe performance entries
  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach(async (entry) => {
          if (entry.entryType === 'navigation') {
            const navEntry = entry as PerformanceNavigationTiming;
            const { metricsCollector } = await import('./metrics');
            
            metricsCollector.recordMetric('navigation.dns_lookup', navEntry.domainLookupEnd - navEntry.domainLookupStart);
            metricsCollector.recordMetric('navigation.tcp_connect', navEntry.connectEnd - navEntry.connectStart);
            metricsCollector.recordMetric('navigation.request_response', navEntry.responseEnd - navEntry.requestStart);
            metricsCollector.recordMetric('navigation.dom_processing', navEntry.domContentLoadedEventStart - navEntry.responseEnd);
          }
        });
      });
      
      observer.observe({ entryTypes: ['navigation', 'resource', 'paint'] });
      
    } catch (error) {
      logger.warn('PerformanceObserver not supported:', error);
    }
  }

  // Initialize Web Vitals monitoring
  observeWebVitals();
  
  // Monitor long tasks
  if ('PerformanceObserver' in window) {
    try {
      const longTaskObserver = new PerformanceObserver(async (list) => {
        const { metricsCollector } = await import('./metrics');
        
        list.getEntries().forEach((entry) => {
          metricsCollector.recordMetric('performance.long_task', entry.duration, {
            startTime: entry.startTime.toString(),
          });
        });
      });
      
      longTaskObserver.observe({ entryTypes: ['longtask'] });
      
    } catch (error) {
      logger.warn('Long task monitoring not available:', error);
    }
  }
}

// Register global error handlers
function registerGlobalErrorHandlers(): void {
  if (typeof window === 'undefined') return;

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', async (event) => {
    logger.error('Unhandled promise rejection:', event.reason);
    
    try {
      const { Sentry } = await import('./sentry');
      Sentry.captureException(event.reason);
    } catch (error) {
      // Silently fail if Sentry is not available
    }
  });

  // Handle global errors
  window.addEventListener('error', async (event) => {
    logger.error('Global error:', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error,
    });

    try {
      const { Sentry } = await import('./sentry');
      Sentry.captureException(event.error || new Error(event.message));
    } catch (error) {
      // Silently fail if Sentry is not available
    }
  });

  // Handle resource loading errors
  window.addEventListener('error', async (event) => {
    if (event.target !== window) {
      logger.warn('Resource loading error:', {
        source: (event.target as any)?.src || (event.target as any)?.href,
        type: (event.target as any)?.tagName,
      });

      try {
        const { metricsCollector } = await import('./metrics');
        metricsCollector.recordMetric('errors.resource_load', 1, {
          type: (event.target as any)?.tagName?.toLowerCase() || 'unknown',
        });
      } catch (error) {
        // Silently fail if metrics collector is not available
      }
    }
  }, true);

  logger.info('Global error handlers registered');
}

// Monitor system resource usage
export function monitorSystemResources(): void {
  if (typeof window === 'undefined') return;

  setInterval(async () => {
    try {
      const { metricsCollector } = await import('./metrics');
      
      // Memory usage
      if ('memory' in performance) {
        const memInfo = (performance as any).memory;
        metricsCollector.recordMetric('system.memory.used', memInfo.usedJSHeapSize);
        metricsCollector.recordMetric('system.memory.total', memInfo.totalJSHeapSize);
        metricsCollector.recordMetric('system.memory.limit', memInfo.jsHeapSizeLimit);
      }

      // Connection information
      if ('connection' in navigator) {
        const connection = (navigator as any).connection;
        metricsCollector.recordMetric('system.network.downlink', connection.downlink || 0);
        metricsCollector.recordMetric('system.network.rtt', connection.rtt || 0);
      }

      // Battery API (if available)
      if ('getBattery' in navigator) {
        try {
          const battery = await (navigator as any).getBattery();
          metricsCollector.recordMetric('system.battery.level', battery.level);
          metricsCollector.recordMetric('system.battery.charging', battery.charging ? 1 : 0);
        } catch (error) {
          // Battery API not available or permission denied
        }
      }

      // Device information
      const deviceInfo = {
        userAgent: navigator.userAgent,
        language: navigator.language,
        cookieEnabled: navigator.cookieEnabled,
        onLine: navigator.onLine,
        hardwareConcurrency: navigator.hardwareConcurrency || 0,
      };

      metricsCollector.recordMetric('system.online', deviceInfo.onLine ? 1 : 0);
      metricsCollector.recordMetric('system.cores', deviceInfo.hardwareConcurrency);

    } catch (error) {
      logger.warn('Failed to collect system metrics:', error);
    }
  }, 60000); // Every minute
}

// Initialize monitoring on page load
if (typeof window !== 'undefined') {
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initializeMonitoring().catch(error => {
        console.error('Failed to initialize monitoring:', error);
      });
      monitorSystemResources();
    });
  } else {
    // DOM is already ready
    initializeMonitoring().catch(error => {
      console.error('Failed to initialize monitoring:', error);
    });
    monitorSystemResources();
  }
}

// Export initialization functions
export {
  initializeDeploymentMonitoring,
  initializePerformanceMonitoring,
  registerGlobalErrorHandlers,
  monitorSystemResources,
};
