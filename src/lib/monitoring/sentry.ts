// Sentry integration for error monitoring and performance tracking

import * as Sentry from '@sentry/react';
import { BrowserTracing } from '@sentry/tracing';
import { getConfig, getCurrentEnvironment } from '../config/environment';

interface SentryConfig {
  dsn: string;
  environment: string;
  tracesSampleRate: number;
  replaysSessionSampleRate: number;
  replaysOnErrorSampleRate: number;
  release?: string;
  beforeSend?: (event: Sentry.Event) => Sentry.Event | null;
}

// Initialize Sentry
export function initializeSentry(): void {
  const config = getConfig();
  
  if (!config.sentry.dsn || !config.features.enableErrorReporting) {
    console.info('Sentry disabled or DSN not configured');
    return;
  }

  const sentryConfig: SentryConfig = {
    dsn: config.sentry.dsn,
    environment: config.sentry.environment,
    tracesSampleRate: config.sentry.tracesSampleRate,
    replaysSessionSampleRate: config.sentry.replaysSessionSampleRate,
    replaysOnErrorSampleRate: config.sentry.replaysOnErrorSampleRate,
    release: import.meta.env.VITE_APP_VERSION || 'unknown',
    beforeSend: (event) => filterSentryEvent(event),
  };

  Sentry.init({
    ...sentryConfig,
    integrations: [
      new BrowserTracing({
        // Set routing instrumentation
        routingInstrumentation: Sentry.reactRouterV6Instrumentation(
          React.useEffect,
          useLocation,
          useNavigationType,
          createRoutesFromChildren,
          matchRoutes
        ),
        // Performance monitoring
        tracingOrigins: [
          'localhost',
          config.api.baseUrl,
          config.supabase.url,
          /^\//,
        ],
      }),
      new Sentry.Replay({
        // Mask all text content, images, and user input
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true,
      }),
    ],
    // Capture console errors
    captureUnhandledRejections: true,
    // Send default PII
    sendDefaultPii: false,
    // Additional configuration for production
    ...(getCurrentEnvironment() === 'production' && {
      normalizeDepth: 3,
      maxValueLength: 1000,
      attachStacktrace: true,
    }),
  });

  // Set user context if available
  const user = getCurrentUser();
  if (user) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
      username: user.username,
    });
  }

  // Set additional context
  Sentry.setContext('app', {
    name: 'DealHaven Suite',
    version: import.meta.env.VITE_APP_VERSION || 'unknown',
    build: import.meta.env.VITE_BUILD_TIME || 'unknown',
    commit: import.meta.env.VITE_COMMIT_SHA || 'unknown',
  });

  console.info('Sentry initialized for environment:', config.sentry.environment);
}

// Filter sensitive information from Sentry events
function filterSentryEvent(event: Sentry.Event): Sentry.Event | null {
  // Don't send events in development unless explicitly enabled
  if (getCurrentEnvironment() === 'development' && !import.meta.env.VITE_SENTRY_ENABLE_DEV) {
    return null;
  }

  // Filter out known non-critical errors
  const ignoredErrors = [
    'Non-Error promise rejection captured',
    'ResizeObserver loop limit exceeded',
    'Script error.',
    'Network request failed',
    'Loading chunk',
    'ChunkLoadError',
  ];

  if (event.exception?.values?.[0]?.value) {
    const errorMessage = event.exception.values[0].value;
    if (ignoredErrors.some(ignored => errorMessage.includes(ignored))) {
      return null;
    }
  }

  // Remove sensitive data from context
  if (event.contexts) {
    // Remove sensitive environment variables
    delete event.contexts.runtime?.env;
    
    // Sanitize user input
    if (event.contexts.state) {
      event.contexts.state = sanitizeObject(event.contexts.state);
    }
  }

  // Remove sensitive data from extra context
  if (event.extra) {
    event.extra = sanitizeObject(event.extra);
  }

  // Remove sensitive tags
  if (event.tags) {
    delete event.tags.userId;
    delete event.tags.sessionId;
  }

  return event;
}

// Sanitize sensitive information from objects
function sanitizeObject(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;

  const sensitiveKeys = [
    'password',
    'token',
    'secret',
    'key',
    'auth',
    'credit_card',
    'ssn',
    'social_security',
    'bank_account',
  ];

  const sanitized = { ...obj };

  for (const key of Object.keys(sanitized)) {
    const lowerKey = key.toLowerCase();
    
    if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
      sanitized[key] = '[Filtered]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeObject(sanitized[key]);
    }
  }

  return sanitized;
}

// Get current user for Sentry context (implement based on your auth system)
function getCurrentUser(): { id: string; email: string; username?: string } | null {
  try {
    // This would typically come from your auth context or state management
    const userString = localStorage.getItem('user');
    if (userString) {
      const user = JSON.parse(userString);
      return {
        id: user.id,
        email: user.email,
        username: user.username || user.full_name,
      };
    }
  } catch (error) {
    console.warn('Failed to get user context for Sentry:', error);
  }
  return null;
}

// Custom error boundary with Sentry integration
export const SentryErrorBoundary = Sentry.withErrorBoundary;

// Performance monitoring utilities
export class PerformanceMonitor {
  private static spans: Map<string, Sentry.Span> = new Map();

  static startSpan(name: string, description?: string): string {
    const spanId = `${name}-${Date.now()}`;
    const span = Sentry.startTransaction({
      name,
      op: 'custom',
    });

    if (description) {
      span.setData('description', description);
    }

    this.spans.set(spanId, span);
    return spanId;
  }

  static finishSpan(spanId: string, tags?: Record<string, any>): void {
    const span = this.spans.get(spanId);
    if (span) {
      if (tags) {
        Object.entries(tags).forEach(([key, value]) => {
          span.setTag(key, value);
        });
      }
      span.finish();
      this.spans.delete(spanId);
    }
  }

  static recordMetric(name: string, value: number, tags?: Record<string, string>): void {
    Sentry.addBreadcrumb({
      message: `Metric: ${name}`,
      level: 'info',
      data: {
        value,
        ...tags,
      },
    });
  }

  static recordUserAction(action: string, category: string, data?: any): void {
    Sentry.addBreadcrumb({
      message: `User Action: ${action}`,
      category,
      level: 'info',
      data: sanitizeObject(data),
    });
  }
}

// React hooks for Sentry integration
import React, { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { createRoutesFromChildren, matchRoutes } from 'react-router-dom';

export const useSentryRouting = () => {
  const location = useLocation();

  useEffect(() => {
    // Track page views
    Sentry.addBreadcrumb({
      message: `Navigation to ${location.pathname}`,
      category: 'navigation',
      level: 'info',
    });
  }, [location]);
};

export const useSentryPerformance = (componentName: string) => {
  useEffect(() => {
    const spanId = PerformanceMonitor.startSpan(
      `component-render`,
      `Rendering ${componentName}`
    );

    return () => {
      PerformanceMonitor.finishSpan(spanId, {
        component: componentName,
      });
    };
  }, [componentName]);
};

// API monitoring
export class APIMonitor {
  static async wrapAPICall<T>(
    apiCall: () => Promise<T>,
    endpoint: string,
    method: string = 'GET'
  ): Promise<T> {
    const spanId = PerformanceMonitor.startSpan(
      `api-call`,
      `${method} ${endpoint}`
    );

    const startTime = performance.now();

    try {
      const result = await apiCall();
      const duration = performance.now() - startTime;

      PerformanceMonitor.finishSpan(spanId, {
        endpoint,
        method,
        status: 'success',
        duration: Math.round(duration),
      });

      // Record successful API call
      Sentry.addBreadcrumb({
        message: `API call: ${method} ${endpoint}`,
        category: 'http',
        level: 'info',
        data: {
          method,
          url: endpoint,
          status_code: 200,
          duration: Math.round(duration),
        },
      });

      return result;
    } catch (error) {
      const duration = performance.now() - startTime;

      PerformanceMonitor.finishSpan(spanId, {
        endpoint,
        method,
        status: 'error',
        duration: Math.round(duration),
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      // Capture API error
      Sentry.captureException(error, {
        tags: {
          api_endpoint: endpoint,
          api_method: method,
        },
        extra: {
          duration: Math.round(duration),
          endpoint,
          method,
        },
      });

      throw error;
    }
  }
}

// Database monitoring
export class DatabaseMonitor {
  static recordQuery(
    query: string,
    duration: number,
    table?: string,
    operation?: string
  ): void {
    Sentry.addBreadcrumb({
      message: `Database query: ${operation || 'query'} on ${table || 'unknown'}`,
      category: 'query',
      level: 'info',
      data: {
        query: query.substring(0, 100) + (query.length > 100 ? '...' : ''),
        duration: Math.round(duration),
        table,
        operation,
      },
    });

    // Record slow queries as issues
    if (duration > 1000) {
      Sentry.captureMessage(`Slow database query: ${duration}ms`, 'warning');
    }
  }
}

// Business logic monitoring
export class BusinessMonitor {
  static recordDealEvent(
    event: string,
    dealId: string,
    userId: string,
    data?: any
  ): void {
    Sentry.addBreadcrumb({
      message: `Deal event: ${event}`,
      category: 'business',
      level: 'info',
      data: {
        dealId,
        userId,
        event,
        ...sanitizeObject(data),
      },
    });
  }

  static recordUserOnboarding(step: string, userId: string, success: boolean): void {
    Sentry.addBreadcrumb({
      message: `Onboarding: ${step}`,
      category: 'onboarding',
      level: success ? 'info' : 'warning',
      data: {
        step,
        userId,
        success,
      },
    });

    if (!success) {
      Sentry.captureMessage(`Onboarding step failed: ${step}`, 'warning');
    }
  }

  static recordPaymentEvent(
    event: string,
    amount: number,
    currency: string,
    success: boolean
  ): void {
    Sentry.addBreadcrumb({
      message: `Payment event: ${event}`,
      category: 'payment',
      level: success ? 'info' : 'error',
      data: {
        event,
        amount,
        currency,
        success,
      },
    });

    if (!success) {
      Sentry.captureMessage(`Payment failed: ${event}`, 'error');
    }
  }
}

// Export Sentry utilities
export {
  Sentry,
  PerformanceMonitor,
  APIMonitor,
  DatabaseMonitor,
  BusinessMonitor,
};

// Initialize on module load if in browser
if (typeof window !== 'undefined') {
  initializeSentry();
}
