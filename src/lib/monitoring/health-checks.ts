// Health checks and uptime monitoring

import { getConfig } from '../config/environment';

export interface HealthCheckResult {
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime: number;
  message?: string;
  metadata?: Record<string, any>;
}

export interface SystemHealthStatus {
  overall: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  uptime: number;
  checks: HealthCheckResult[];
  metrics: {
    memoryUsage?: MemoryInfo;
    performanceMetrics: Record<string, number>;
  };
}

export type HealthCheckFunction = () => Promise<HealthCheckResult>;

export class HealthMonitor {
  private checks: Map<string, HealthCheckFunction> = new Map();
  private intervalId: NodeJS.Timeout | null = null;
  private lastStatus: SystemHealthStatus | null = null;
  private config = getConfig();

  constructor() {
    this.registerDefaultChecks();
  }

  // Register a health check
  registerCheck(name: string, checkFn: HealthCheckFunction): void {
    this.checks.set(name, checkFn);
  }

  // Remove a health check
  removeCheck(name: string): void {
    this.checks.delete(name);
  }

  // Run all health checks
  async runHealthChecks(): Promise<SystemHealthStatus> {
    const startTime = Date.now();
    const checks: HealthCheckResult[] = [];

    // Run all registered checks in parallel
    const checkPromises = Array.from(this.checks.entries()).map(async ([name, checkFn]) => {
      try {
        const result = await Promise.race([
          checkFn(),
          new Promise<HealthCheckResult>((_, reject) =>
            setTimeout(() => reject(new Error('Health check timeout')), 10000)
          )
        ]);
        return result;
      } catch (error) {
        return {
          name,
          status: 'unhealthy' as const,
          responseTime: Date.now() - startTime,
          message: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    const checkResults = await Promise.all(checkPromises);
    checks.push(...checkResults);

    // Calculate overall health status
    const healthyChecks = checks.filter(check => check.status === 'healthy').length;
    const totalChecks = checks.length;
    const healthPercentage = totalChecks > 0 ? (healthyChecks / totalChecks) * 100 : 100;

    let overall: 'healthy' | 'degraded' | 'unhealthy';
    if (healthPercentage === 100) {
      overall = 'healthy';
    } else if (healthPercentage >= 70) {
      overall = 'degraded';
    } else {
      overall = 'unhealthy';
    }

    const status: SystemHealthStatus = {
      overall,
      timestamp: new Date().toISOString(),
      version: import.meta.env.VITE_APP_VERSION || 'unknown',
      uptime: this.getUptime(),
      checks,
      metrics: {
        memoryUsage: this.getMemoryInfo(),
        performanceMetrics: this.getPerformanceMetrics(),
      },
    };

    this.lastStatus = status;
    return status;
  }

  // Get the last health check result
  getLastStatus(): SystemHealthStatus | null {
    return this.lastStatus;
  }

  // Start periodic health checks
  startPeriodicChecks(intervalMs: number = 60000): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    this.intervalId = setInterval(async () => {
      try {
        const status = await this.runHealthChecks();
        this.handleHealthStatusChange(status);
      } catch (error) {
        console.error('Health check failed:', error);
      }
    }, intervalMs);

    console.info(`Health checks started with ${intervalMs}ms interval`);
  }

  // Stop periodic health checks
  stopPeriodicChecks(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.info('Health checks stopped');
    }
  }

  // Register default health checks
  private registerDefaultChecks(): void {
    // API connectivity check
    this.registerCheck('api', async () => {
      const startTime = Date.now();
      try {
        const response = await fetch(`${this.config.api.baseUrl}/health`, {
          method: 'GET',
          timeout: 5000,
        } as any);
        
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
          return {
            name: 'api',
            status: 'healthy',
            responseTime,
            message: `API responding in ${responseTime}ms`,
          };
        } else {
          return {
            name: 'api',
            status: 'unhealthy',
            responseTime,
            message: `API returned status ${response.status}`,
          };
        }
      } catch (error) {
        return {
          name: 'api',
          status: 'unhealthy',
          responseTime: Date.now() - startTime,
          message: error instanceof Error ? error.message : 'API connection failed',
        };
      }
    });

    // Supabase connectivity check
    this.registerCheck('database', async () => {
      const startTime = Date.now();
      try {
        // Simple ping to Supabase
        const response = await fetch(`${this.config.supabase.url}/rest/v1/`, {
          method: 'HEAD',
          headers: {
            'apikey': this.config.supabase.anonKey,
          },
        });
        
        const responseTime = Date.now() - startTime;
        
        if (response.ok) {
          return {
            name: 'database',
            status: 'healthy',
            responseTime,
            message: `Database responding in ${responseTime}ms`,
          };
        } else {
          return {
            name: 'database',
            status: 'unhealthy',
            responseTime,
            message: `Database returned status ${response.status}`,
          };
        }
      } catch (error) {
        return {
          name: 'database',
          status: 'unhealthy',
          responseTime: Date.now() - startTime,
          message: error instanceof Error ? error.message : 'Database connection failed',
        };
      }
    });

    // Local storage check
    this.registerCheck('localStorage', async () => {
      const startTime = Date.now();
      try {
        const testKey = 'health-check-test';
        const testValue = Date.now().toString();
        
        localStorage.setItem(testKey, testValue);
        const retrievedValue = localStorage.getItem(testKey);
        localStorage.removeItem(testKey);
        
        const responseTime = Date.now() - startTime;
        
        if (retrievedValue === testValue) {
          return {
            name: 'localStorage',
            status: 'healthy',
            responseTime,
            message: 'Local storage functioning correctly',
          };
        } else {
          return {
            name: 'localStorage',
            status: 'unhealthy',
            responseTime,
            message: 'Local storage read/write mismatch',
          };
        }
      } catch (error) {
        return {
          name: 'localStorage',
          status: 'unhealthy',
          responseTime: Date.now() - startTime,
          message: error instanceof Error ? error.message : 'Local storage not available',
        };
      }
    });

    // Memory usage check
    this.registerCheck('memory', async () => {
      const startTime = Date.now();
      try {
        const memInfo = this.getMemoryInfo();
        const responseTime = Date.now() - startTime;
        
        if (!memInfo) {
          return {
            name: 'memory',
            status: 'degraded',
            responseTime,
            message: 'Memory info not available',
          };
        }
        
        const usedMemoryMB = memInfo.usedJSHeapSize / 1024 / 1024;
        const memoryLimitMB = memInfo.jsHeapSizeLimit / 1024 / 1024;
        const memoryUsagePercent = (usedMemoryMB / memoryLimitMB) * 100;
        
        let status: 'healthy' | 'degraded' | 'unhealthy';
        let message: string;
        
        if (memoryUsagePercent < 70) {
          status = 'healthy';
          message = `Memory usage: ${memoryUsagePercent.toFixed(1)}%`;
        } else if (memoryUsagePercent < 90) {
          status = 'degraded';
          message = `High memory usage: ${memoryUsagePercent.toFixed(1)}%`;
        } else {
          status = 'unhealthy';
          message = `Critical memory usage: ${memoryUsagePercent.toFixed(1)}%`;
        }
        
        return {
          name: 'memory',
          status,
          responseTime,
          message,
          metadata: {
            usedMemoryMB: Math.round(usedMemoryMB),
            memoryLimitMB: Math.round(memoryLimitMB),
            memoryUsagePercent: Math.round(memoryUsagePercent),
          },
        };
      } catch (error) {
        return {
          name: 'memory',
          status: 'unhealthy',
          responseTime: Date.now() - startTime,
          message: error instanceof Error ? error.message : 'Memory check failed',
        };
      }
    });

    // Network connectivity check
    this.registerCheck('network', async () => {
      const startTime = Date.now();
      try {
        const online = navigator.onLine;
        const responseTime = Date.now() - startTime;
        
        if (online) {
          // Additional connectivity test
          try {
            await fetch('https://www.google.com/favicon.ico', {
              mode: 'no-cors',
              cache: 'no-cache',
            });
            
            return {
              name: 'network',
              status: 'healthy',
              responseTime: Date.now() - startTime,
              message: 'Network connectivity confirmed',
            };
          } catch {
            return {
              name: 'network',
              status: 'degraded',
              responseTime: Date.now() - startTime,
              message: 'Limited network connectivity',
            };
          }
        } else {
          return {
            name: 'network',
            status: 'unhealthy',
            responseTime,
            message: 'No network connectivity',
          };
        }
      } catch (error) {
        return {
          name: 'network',
          status: 'unhealthy',
          responseTime: Date.now() - startTime,
          message: error instanceof Error ? error.message : 'Network check failed',
        };
      }
    });
  }

  // Get memory information
  private getMemoryInfo(): MemoryInfo | undefined {
    return (performance as any).memory;
  }

  // Get performance metrics
  private getPerformanceMetrics(): Record<string, number> {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const paint = performance.getEntriesByType('paint');
    
    const metrics: Record<string, number> = {};
    
    if (navigation) {
      metrics.domContentLoaded = navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart;
      metrics.loadComplete = navigation.loadEventEnd - navigation.loadEventStart;
      metrics.ttfb = navigation.responseStart - navigation.fetchStart;
    }
    
    paint.forEach(entry => {
      if (entry.name === 'first-contentful-paint') {
        metrics.fcp = entry.startTime;
      } else if (entry.name === 'first-paint') {
        metrics.fp = entry.startTime;
      }
    });
    
    return metrics;
  }

  // Get application uptime
  private getUptime(): number {
    const loadTime = performance.timeOrigin;
    return Date.now() - loadTime;
  }

  // Handle health status changes
  private handleHealthStatusChange(status: SystemHealthStatus): void {
    const previousStatus = this.lastStatus?.overall;
    const currentStatus = status.overall;
    
    // Status changed
    if (previousStatus && previousStatus !== currentStatus) {
      console.warn(`Health status changed: ${previousStatus} -> ${currentStatus}`);
      
      // Send alert for degraded or unhealthy status
      if (currentStatus === 'degraded' || currentStatus === 'unhealthy') {
        this.sendHealthAlert(status);
      }
    }
    
    // Log unhealthy checks
    const unhealthyChecks = status.checks.filter(check => check.status === 'unhealthy');
    if (unhealthyChecks.length > 0) {
      console.error('Unhealthy components:', unhealthyChecks.map(check => check.name));
    }
  }

  // Send health alerts (implement based on your alerting system)
  private async sendHealthAlert(status: SystemHealthStatus): Promise<void> {
    try {
      // Example: Send to webhook, Slack, email, etc.
      const alertData = {
        type: 'health_alert',
        status: status.overall,
        timestamp: status.timestamp,
        version: status.version,
        unhealthyChecks: status.checks
          .filter(check => check.status === 'unhealthy')
          .map(check => ({
            name: check.name,
            message: check.message,
            responseTime: check.responseTime,
          })),
      };

      // Send to monitoring service
      if (this.config.logging.enableRemoteLogging) {
        await fetch('/api/alerts/health', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(alertData),
        });
      }
    } catch (error) {
      console.error('Failed to send health alert:', error);
    }
  }
}

// Singleton health monitor
export const healthMonitor = new HealthMonitor();

// React hook for health monitoring
import { useState, useEffect } from 'react';

export const useHealthMonitor = (intervalMs: number = 60000) => {
  const [healthStatus, setHealthStatus] = useState<SystemHealthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkHealth = async () => {
      try {
        const status = await healthMonitor.runHealthChecks();
        if (mounted) {
          setHealthStatus(status);
          setLoading(false);
        }
      } catch (error) {
        console.error('Health check failed:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Initial check
    checkHealth();

    // Periodic checks
    const intervalId = setInterval(checkHealth, intervalMs);

    return () => {
      mounted = false;
      clearInterval(intervalId);
    };
  }, [intervalMs]);

  return { healthStatus, loading, refresh: () => healthMonitor.runHealthChecks() };
};

// Health check API endpoint handler
export async function handleHealthCheckRequest(): Promise<Response> {
  try {
    const status = await healthMonitor.runHealthChecks();
    
    const httpStatus = status.overall === 'healthy' ? 200 : 
                      status.overall === 'degraded' ? 206 : 503;
    
    return new Response(JSON.stringify(status), {
      status: httpStatus,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({
      overall: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Health check failed',
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

// Initialize health monitoring
export function initializeHealthMonitoring(): void {
  // Start periodic health checks in production
  if (getConfig().environment === 'production') {
    healthMonitor.startPeriodicChecks(30000); // Every 30 seconds
  } else {
    healthMonitor.startPeriodicChecks(60000); // Every minute for non-prod
  }
  
  console.info('Health monitoring initialized');
}
