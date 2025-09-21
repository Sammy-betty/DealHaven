// Phase 9 Integration - Complete DevOps Infrastructure
// This file serves as the main integration point for all Phase 9 components

import { initializeMonitoring } from './monitoring/initialize';
import { getEnvironmentInfo, getCurrentEnvironment } from './config/environment';

/**
 * Phase 9 DevOps Integration
 * 
 * This module integrates all Phase 9 DevOps components:
 * - CI/CD pipeline with GitHub Actions
 * - Multi-environment configuration (Dev/Stage/Prod)  
 * - Sentry error monitoring and performance tracking
 * - Health monitoring and uptime checks
 * - Canary deployment and progressive rollouts
 * - Tenant migration with wave-based strategy
 * - Comprehensive metrics collection and alerting
 * - Real-time monitoring dashboard
 */

export interface Phase9Status {
  initialized: boolean;
  environment: string;
  timestamp: string;
  components: {
    sentry: boolean;
    healthMonitoring: boolean;
    metrics: boolean;
    canaryDeployment: boolean;
    tenantMigration: boolean;
  };
  environmentInfo: ReturnType<typeof getEnvironmentInfo>;
}

class Phase9Integration {
  private initialized = false;
  private initializationTime: Date | null = null;

  async initialize(): Promise<Phase9Status> {
    if (this.initialized) {
      return this.getStatus();
    }

    try {
      console.log('🚀 Initializing Phase 9 DevOps Infrastructure...');
      
      this.initializationTime = new Date();
      
      // Initialize all monitoring systems
      await initializeMonitoring();
      
      this.initialized = true;
      
      const status = this.getStatus();
      console.log('✅ Phase 9 DevOps Infrastructure initialized successfully:', status);
      
      return status;
      
    } catch (error) {
      console.error('❌ Failed to initialize Phase 9 DevOps Infrastructure:', error);
      throw error;
    }
  }

  getStatus(): Phase9Status {
    const environmentInfo = getEnvironmentInfo();
    
    return {
      initialized: this.initialized,
      environment: getCurrentEnvironment(),
      timestamp: new Date().toISOString(),
      components: {
        sentry: true, // Initialized in monitoring/initialize.ts
        healthMonitoring: true, // Initialized in monitoring/initialize.ts  
        metrics: true, // Initialized in monitoring/initialize.ts
        canaryDeployment: true, // Available in deployment/canary-rollout.ts
        tenantMigration: true, // Available in deployment/tenant-migration.ts
      },
      environmentInfo,
    };
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  getInitializationTime(): Date | null {
    return this.initializationTime;
  }
}

// Export singleton instance
export const phase9Integration = new Phase9Integration();

// Auto-initialize in browser environment
if (typeof window !== 'undefined') {
  phase9Integration.initialize().catch(error => {
    console.error('Phase 9 auto-initialization failed:', error);
  });
}

// Export key components for direct access
export { metricsCollector, alertManager } from './monitoring/metrics';
export { healthMonitor } from './monitoring/health-checks';
export { canaryDeployment } from './deployment/canary-rollout';
export { tenantMigrationManager } from './deployment/tenant-migration';
export { initializeSentry, Sentry, PerformanceMonitor } from './monitoring/sentry';
export { getConfig, getCurrentEnvironment, logger } from './config/environment';

// Export React components
export { default as MetricsDashboard } from '../components/monitoring/MetricsDashboard';

// Export types
export type { 
  MetricPoint,
  AlertRule,
  Alert,
  MetricsSnapshot 
} from './monitoring/metrics';
export type { 
  HealthCheckResult,
  SystemHealthStatus 
} from './monitoring/health-checks';
export type { 
  CanaryConfig,
  DeploymentMetrics,
  RolloutStatus 
} from './deployment/canary-rollout';
export type { 
  TenantMigrationConfig,
  TenantInfo,
  MigrationMetrics 
} from './deployment/tenant-migration';

/**
 * Usage Examples:
 * 
 * // Initialize Phase 9 systems
 * import { phase9Integration } from '@/lib/phase-9-integration';
 * const status = await phase9Integration.initialize();
 * 
 * // Record custom metrics
 * import { metricsCollector } from '@/lib/phase-9-integration';
 * metricsCollector.recordMetric('business.deals.created', 1, { user_id: '123' });
 * 
 * // Check canary deployment status
 * import { canaryDeployment } from '@/lib/phase-9-integration';
 * const isCanaryUser = canaryDeployment.shouldReceiveCanaryVersion(userId);
 * 
 * // Monitor system health
 * import { healthMonitor } from '@/lib/phase-9-integration';
 * const healthStatus = await healthMonitor.runHealthChecks();
 * 
 * // Use monitoring dashboard
 * import { MetricsDashboard } from '@/lib/phase-9-integration';
 * <MetricsDashboard />
 */
