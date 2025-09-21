// Canary deployment and progressive rollout strategies

import { getConfig, getCurrentEnvironment } from '../config/environment';
import { PerformanceMonitor } from '../monitoring/sentry';

export interface CanaryConfig {
  enabled: boolean;
  percentage: number; // Percentage of users to receive new version
  duration: number; // Duration in milliseconds to run canary
  rollbackThreshold: {
    errorRate: number; // Error rate threshold (0-1)
    responseTime: number; // Response time threshold in ms
    userSatisfaction: number; // User satisfaction threshold (0-1)
  };
  audiences: {
    earlyAdopters: boolean;
    internalUsers: boolean;
    specificTenants: string[];
    geographicRegions: string[];
  };
}

export interface DeploymentMetrics {
  errorRate: number;
  averageResponseTime: number;
  userSatisfaction: number;
  activeUsers: number;
  completedTransactions: number;
  userFeedback: {
    positive: number;
    negative: number;
    neutral: number;
  };
}

export interface RolloutStatus {
  phase: 'canary' | 'full' | 'rollback' | 'paused';
  percentage: number;
  startTime: Date;
  metrics: DeploymentMetrics;
  decision: 'continue' | 'rollback' | 'pause';
  reason?: string;
}

export class CanaryDeployment {
  private config: CanaryConfig;
  private currentRollout: RolloutStatus | null = null;
  private metricsCollectionInterval: NodeJS.Timeout | null = null;
  private readonly storageKey = 'canary-deployment-status';

  constructor(config: CanaryConfig) {
    this.config = config;
    this.loadPersistedState();
  }

  // Check if user should receive canary version
  shouldReceiveCanaryVersion(userId: string, tenantId?: string): boolean {
    if (!this.config.enabled || !this.currentRollout) {
      return false;
    }

    if (this.currentRollout.phase !== 'canary') {
      return this.currentRollout.phase === 'full';
    }

    // Check if user is in target audience
    if (!this.isUserInTargetAudience(userId, tenantId)) {
      return false;
    }

    // Deterministic percentage-based rollout
    const hash = this.hashUserId(userId);
    const userPercentile = (hash % 100) + 1;
    
    return userPercentile <= this.currentRollout.percentage;
  }

  // Start canary deployment
  async startCanaryDeployment(initialPercentage: number = 10): Promise<void> {
    if (this.currentRollout) {
      throw new Error('Canary deployment already in progress');
    }

    console.info(`Starting canary deployment at ${initialPercentage}%`);

    this.currentRollout = {
      phase: 'canary',
      percentage: initialPercentage,
      startTime: new Date(),
      metrics: this.getInitialMetrics(),
      decision: 'continue',
    };

    this.persistState();
    this.startMetricsCollection();

    // Schedule automatic progression
    setTimeout(() => {
      this.evaluateAndProgress();
    }, this.config.duration);
  }

  // Manually progress canary deployment
  async progressDeployment(newPercentage: number): Promise<void> {
    if (!this.currentRollout || this.currentRollout.phase !== 'canary') {
      throw new Error('No active canary deployment to progress');
    }

    console.info(`Progressing canary deployment to ${newPercentage}%`);

    this.currentRollout.percentage = Math.min(newPercentage, 100);
    
    if (this.currentRollout.percentage === 100) {
      this.currentRollout.phase = 'full';
    }

    this.persistState();
  }

  // Rollback deployment
  async rollbackDeployment(reason: string): Promise<void> {
    if (!this.currentRollout) {
      throw new Error('No active deployment to rollback');
    }

    console.warn(`Rolling back deployment: ${reason}`);

    this.currentRollout.phase = 'rollback';
    this.currentRollout.decision = 'rollback';
    this.currentRollout.reason = reason;
    this.currentRollout.percentage = 0;

    this.persistState();
    this.stopMetricsCollection();

    // Notify stakeholders
    await this.notifyRollback(reason);
  }

  // Complete successful deployment
  async completeDeployment(): Promise<void> {
    if (!this.currentRollout) {
      throw new Error('No active deployment to complete');
    }

    console.info('Completing successful deployment');

    this.currentRollout.phase = 'full';
    this.currentRollout.percentage = 100;

    this.persistState();
    this.stopMetricsCollection();

    // Notify stakeholders
    await this.notifySuccess();

    // Clean up after delay
    setTimeout(() => {
      this.currentRollout = null;
      this.clearPersistedState();
    }, 24 * 60 * 60 * 1000); // Clean up after 24 hours
  }

  // Get current rollout status
  getCurrentStatus(): RolloutStatus | null {
    return this.currentRollout;
  }

  // Evaluate metrics and decide on progression
  private async evaluateAndProgress(): Promise<void> {
    if (!this.currentRollout || this.currentRollout.phase !== 'canary') {
      return;
    }

    const metrics = await this.collectCurrentMetrics();
    this.currentRollout.metrics = metrics;

    const decision = this.makeRolloutDecision(metrics);
    this.currentRollout.decision = decision.decision;
    this.currentRollout.reason = decision.reason;

    switch (decision.decision) {
      case 'continue':
        if (this.currentRollout.percentage < 100) {
          const newPercentage = Math.min(this.currentRollout.percentage * 2, 100);
          await this.progressDeployment(newPercentage);
          
          // Schedule next evaluation
          if (newPercentage < 100) {
            setTimeout(() => this.evaluateAndProgress(), this.config.duration);
          } else {
            await this.completeDeployment();
          }
        } else {
          await this.completeDeployment();
        }
        break;

      case 'rollback':
        await this.rollbackDeployment(decision.reason || 'Automatic rollback triggered');
        break;

      case 'pause':
        console.warn(`Pausing deployment: ${decision.reason}`);
        this.currentRollout.phase = 'paused';
        break;
    }

    this.persistState();
  }

  // Make rollout decision based on metrics
  private makeRolloutDecision(metrics: DeploymentMetrics): {
    decision: 'continue' | 'rollback' | 'pause';
    reason?: string;
  } {
    const { rollbackThreshold } = this.config;

    // Check error rate
    if (metrics.errorRate > rollbackThreshold.errorRate) {
      return {
        decision: 'rollback',
        reason: `Error rate too high: ${(metrics.errorRate * 100).toFixed(2)}%`,
      };
    }

    // Check response time
    if (metrics.averageResponseTime > rollbackThreshold.responseTime) {
      return {
        decision: 'rollback',
        reason: `Response time too slow: ${metrics.averageResponseTime}ms`,
      };
    }

    // Check user satisfaction
    if (metrics.userSatisfaction < rollbackThreshold.userSatisfaction) {
      return {
        decision: 'rollback',
        reason: `User satisfaction too low: ${(metrics.userSatisfaction * 100).toFixed(2)}%`,
      };
    }

    // Check for insufficient data
    if (metrics.activeUsers < 10) {
      return {
        decision: 'pause',
        reason: 'Insufficient user data for evaluation',
      };
    }

    return { decision: 'continue' };
  }

  // Collect current deployment metrics
  private async collectCurrentMetrics(): Promise<DeploymentMetrics> {
    try {
      // This would integrate with your actual metrics collection system
      const response = await fetch('/api/metrics/deployment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rolloutId: this.generateRolloutId(),
          startTime: this.currentRollout?.startTime,
          percentage: this.currentRollout?.percentage,
        }),
      });

      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Failed to collect deployment metrics:', error);
    }

    // Fallback to estimated metrics
    return this.estimateMetrics();
  }

  // Estimate metrics from client-side data
  private estimateMetrics(): DeploymentMetrics {
    const errorRate = this.calculateErrorRate();
    const responseTime = this.calculateAverageResponseTime();
    const userSatisfaction = this.estimateUserSatisfaction();

    return {
      errorRate,
      averageResponseTime: responseTime,
      userSatisfaction,
      activeUsers: this.estimateActiveUsers(),
      completedTransactions: this.estimateCompletedTransactions(),
      userFeedback: {
        positive: Math.floor(userSatisfaction * 100),
        negative: Math.floor((1 - userSatisfaction) * 50),
        neutral: Math.floor((1 - userSatisfaction) * 50),
      },
    };
  }

  // Calculate error rate from performance entries
  private calculateErrorRate(): number {
    const entries = performance.getEntriesByType('navigation');
    const resourceEntries = performance.getEntriesByType('resource');
    
    const totalRequests = entries.length + resourceEntries.length;
    const failedRequests = resourceEntries.filter(entry => 
      (entry as PerformanceResourceTiming).responseStatus >= 400
    ).length;

    return totalRequests > 0 ? failedRequests / totalRequests : 0;
  }

  // Calculate average response time
  private calculateAverageResponseTime(): number {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    
    if (entries.length === 0) return 0;
    
    const totalTime = entries.reduce((sum, entry) => sum + entry.duration, 0);
    return totalTime / entries.length;
  }

  // Estimate user satisfaction based on performance
  private estimateUserSatisfaction(): number {
    const errorRate = this.calculateErrorRate();
    const responseTime = this.calculateAverageResponseTime();
    
    // Simple heuristic: good performance = high satisfaction
    let satisfaction = 1.0;
    
    // Reduce satisfaction based on error rate
    satisfaction -= errorRate * 2;
    
    // Reduce satisfaction based on slow response times
    if (responseTime > 1000) {
      satisfaction -= Math.min(0.5, (responseTime - 1000) / 5000);
    }
    
    return Math.max(0, Math.min(1, satisfaction));
  }

  // Estimate active users
  private estimateActiveUsers(): number {
    // This would typically come from your analytics
    return Math.floor(Math.random() * 100) + 50; // Placeholder
  }

  // Estimate completed transactions
  private estimateCompletedTransactions(): number {
    // This would typically come from your analytics
    return Math.floor(Math.random() * 50) + 10; // Placeholder
  }

  // Check if user is in target audience
  private isUserInTargetAudience(userId: string, tenantId?: string): boolean {
    const { audiences } = this.config;

    // Check early adopters (would be determined by user preferences)
    if (audiences.earlyAdopters && this.isEarlyAdopter(userId)) {
      return true;
    }

    // Check internal users
    if (audiences.internalUsers && this.isInternalUser(userId)) {
      return true;
    }

    // Check specific tenants
    if (tenantId && audiences.specificTenants.includes(tenantId)) {
      return true;
    }

    // Check geographic regions (would need geolocation data)
    if (audiences.geographicRegions.length > 0) {
      const userRegion = this.getUserRegion();
      if (userRegion && audiences.geographicRegions.includes(userRegion)) {
        return true;
      }
    }

    return true; // Default to including user
  }

  // Helper methods for user classification
  private isEarlyAdopter(userId: string): boolean {
    // Check user preferences or early adopter flag
    return localStorage.getItem(`early_adopter_${userId}`) === 'true';
  }

  private isInternalUser(userId: string): boolean {
    // Check if user is from internal domain
    const userEmail = this.getUserEmail(userId);
    return userEmail?.endsWith('@dealhaven.com') || false;
  }

  private getUserEmail(userId: string): string | null {
    // Get user email from auth context or storage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.email || null;
  }

  private getUserRegion(): string | null {
    // Get user region from geolocation or preferences
    return localStorage.getItem('user_region');
  }

  // Hash user ID for consistent bucketing
  private hashUserId(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Generate unique rollout ID
  private generateRolloutId(): string {
    return `rollout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Start metrics collection
  private startMetricsCollection(): void {
    this.metricsCollectionInterval = setInterval(async () => {
      if (this.currentRollout) {
        const metrics = await this.collectCurrentMetrics();
        this.currentRollout.metrics = metrics;
        this.persistState();
      }
    }, 30000); // Collect metrics every 30 seconds
  }

  // Stop metrics collection
  private stopMetricsCollection(): void {
    if (this.metricsCollectionInterval) {
      clearInterval(this.metricsCollectionInterval);
      this.metricsCollectionInterval = null;
    }
  }

  // Initial metrics structure
  private getInitialMetrics(): DeploymentMetrics {
    return {
      errorRate: 0,
      averageResponseTime: 0,
      userSatisfaction: 1,
      activeUsers: 0,
      completedTransactions: 0,
      userFeedback: { positive: 0, negative: 0, neutral: 0 },
    };
  }

  // Persist state to localStorage
  private persistState(): void {
    if (this.currentRollout) {
      localStorage.setItem(this.storageKey, JSON.stringify({
        ...this.currentRollout,
        startTime: this.currentRollout.startTime.toISOString(),
      }));
    }
  }

  // Load persisted state
  private loadPersistedState(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.currentRollout = {
          ...parsed,
          startTime: new Date(parsed.startTime),
        };
      }
    } catch (error) {
      console.warn('Failed to load persisted canary state:', error);
    }
  }

  // Clear persisted state
  private clearPersistedState(): void {
    localStorage.removeItem(this.storageKey);
  }

  // Notify stakeholders of rollback
  private async notifyRollback(reason: string): Promise<void> {
    try {
      await fetch('/api/notifications/deployment-rollback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'rollback',
          reason,
          timestamp: new Date().toISOString(),
          metrics: this.currentRollout?.metrics,
        }),
      });
    } catch (error) {
      console.error('Failed to notify rollback:', error);
    }
  }

  // Notify stakeholders of successful deployment
  private async notifySuccess(): Promise<void> {
    try {
      await fetch('/api/notifications/deployment-success', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'success',
          timestamp: new Date().toISOString(),
          metrics: this.currentRollout?.metrics,
          duration: this.currentRollout ? 
            Date.now() - this.currentRollout.startTime.getTime() : 0,
        }),
      });
    } catch (error) {
      console.error('Failed to notify success:', error);
    }
  }
}

// Default canary configuration
export const defaultCanaryConfig: CanaryConfig = {
  enabled: getCurrentEnvironment() === 'production',
  percentage: 10,
  duration: 10 * 60 * 1000, // 10 minutes
  rollbackThreshold: {
    errorRate: 0.05, // 5%
    responseTime: 2000, // 2 seconds
    userSatisfaction: 0.7, // 70%
  },
  audiences: {
    earlyAdopters: true,
    internalUsers: true,
    specificTenants: [],
    geographicRegions: [],
  },
};

// Singleton canary deployment manager
export const canaryDeployment = new CanaryDeployment(defaultCanaryConfig);

// React hook for canary deployment
import { useState, useEffect } from 'react';

export const useCanaryDeployment = () => {
  const [status, setStatus] = useState<RolloutStatus | null>(null);
  const [isCanaryUser, setIsCanaryUser] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userId = user.id;
    const tenantId = user.tenant_id;

    if (userId) {
      setIsCanaryUser(canaryDeployment.shouldReceiveCanaryVersion(userId, tenantId));
    }

    setStatus(canaryDeployment.getCurrentStatus());

    // Update status periodically
    const interval = setInterval(() => {
      setStatus(canaryDeployment.getCurrentStatus());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return { status, isCanaryUser };
};

// Initialize canary deployment monitoring
if (typeof window !== 'undefined' && getCurrentEnvironment() === 'production') {
  console.info('Canary deployment system initialized');
}
