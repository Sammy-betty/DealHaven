// Comprehensive metrics monitoring and alerting system

import { getConfig } from '../config/environment';
import { healthMonitor } from './health-checks';
import { canaryDeployment } from '../deployment/canary-rollout';
import { tenantMigrationManager } from '../deployment/tenant-migration';
import { Sentry } from './sentry';

export interface MetricPoint {
  name: string;
  value: number;
  timestamp: Date;
  tags: Record<string, string>;
  metadata?: Record<string, any>;
}

export interface AlertRule {
  id: string;
  name: string;
  metric: string;
  condition: 'above' | 'below' | 'equals';
  threshold: number;
  duration: number; // minutes
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  channels: AlertChannel[];
}

export interface AlertChannel {
  type: 'email' | 'slack' | 'webhook' | 'sms' | 'pagerduty';
  config: Record<string, any>;
}

export interface Alert {
  id: string;
  ruleId: string;
  metric: string;
  value: number;
  threshold: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  triggeredAt: Date;
  resolvedAt?: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
}

export interface MetricsSnapshot {
  timestamp: Date;
  application: {
    uptime: number;
    version: string;
    environment: string;
    healthStatus: string;
  };
  performance: {
    responseTime: number;
    errorRate: number;
    throughput: number;
    cpuUsage: number;
    memoryUsage: number;
  };
  business: {
    activeUsers: number;
    completedTransactions: number;
    revenue: number;
    conversionRate: number;
  };
  deployment: {
    canaryStatus: string;
    canaryPercentage: number;
    migrationProgress: number;
    rollbackCount: number;
  };
  infrastructure: {
    databaseConnections: number;
    apiResponseTime: number;
    storageUsage: number;
    networkLatency: number;
  };
}

export class MetricsCollector {
  private metrics: Map<string, MetricPoint[]> = new Map();
  private config = getConfig();
  private collectionInterval: NodeJS.Timeout | null = null;
  private retentionDays = 30;

  constructor() {
    this.startCollection();
  }

  // Record a metric point
  recordMetric(
    name: string,
    value: number,
    tags: Record<string, string> = {},
    metadata?: Record<string, any>
  ): void {
    const point: MetricPoint = {
      name,
      value,
      timestamp: new Date(),
      tags: {
        environment: this.config.environment,
        version: import.meta.env.VITE_APP_VERSION || 'unknown',
        ...tags,
      },
      metadata,
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const metricPoints = this.metrics.get(name)!;
    metricPoints.push(point);

    // Keep only recent data
    const cutoff = new Date(Date.now() - this.retentionDays * 24 * 60 * 60 * 1000);
    this.metrics.set(
      name,
      metricPoints.filter(p => p.timestamp > cutoff)
    );

    // Send to remote metrics service
    this.sendToRemoteMetrics(point);
  }

  // Get metrics for a specific time range
  getMetrics(
    name: string,
    startTime: Date,
    endTime: Date
  ): MetricPoint[] {
    const metricPoints = this.metrics.get(name) || [];
    return metricPoints.filter(
      p => p.timestamp >= startTime && p.timestamp <= endTime
    );
  }

  // Get latest metric value
  getLatestMetric(name: string): MetricPoint | null {
    const metricPoints = this.metrics.get(name) || [];
    if (metricPoints.length === 0) return null;
    return metricPoints[metricPoints.length - 1];
  }

  // Calculate metric statistics
  getMetricStats(
    name: string,
    timeWindowMinutes: number = 60
  ): {
    count: number;
    average: number;
    min: number;
    max: number;
    median: number;
    percentile95: number;
  } {
    const cutoff = new Date(Date.now() - timeWindowMinutes * 60 * 1000);
    const points = this.getMetrics(name, cutoff, new Date());
    
    if (points.length === 0) {
      return { count: 0, average: 0, min: 0, max: 0, median: 0, percentile95: 0 };
    }

    const values = points.map(p => p.value).sort((a, b) => a - b);
    const sum = values.reduce((acc, val) => acc + val, 0);

    return {
      count: values.length,
      average: sum / values.length,
      min: values[0],
      max: values[values.length - 1],
      median: values[Math.floor(values.length / 2)],
      percentile95: values[Math.floor(values.length * 0.95)],
    };
  }

  // Start automatic metrics collection
  private startCollection(): void {
    this.collectionInterval = setInterval(() => {
      this.collectSystemMetrics();
    }, 30000); // Collect every 30 seconds

    console.info('Metrics collection started');
  }

  // Stop metrics collection
  stopCollection(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = null;
      console.info('Metrics collection stopped');
    }
  }

  // Collect system metrics
  private async collectSystemMetrics(): Promise<void> {
    try {
      // Application metrics
      this.recordMetric('app.uptime', this.getAppUptime(), { type: 'system' });
      
      // Performance metrics
      const perfMetrics = this.getPerformanceMetrics();
      Object.entries(perfMetrics).forEach(([key, value]) => {
        this.recordMetric(`performance.${key}`, value, { type: 'performance' });
      });

      // Memory metrics
      const memoryInfo = this.getMemoryMetrics();
      if (memoryInfo) {
        this.recordMetric('memory.used', memoryInfo.usedJSHeapSize, { type: 'memory' });
        this.recordMetric('memory.total', memoryInfo.totalJSHeapSize, { type: 'memory' });
        this.recordMetric('memory.limit', memoryInfo.jsHeapSizeLimit, { type: 'memory' });
      }

      // Health metrics
      const healthStatus = healthMonitor.getLastStatus();
      if (healthStatus) {
        const healthScore = healthStatus.overall === 'healthy' ? 1 : 
                           healthStatus.overall === 'degraded' ? 0.5 : 0;
        this.recordMetric('health.score', healthScore, { type: 'health' });
        this.recordMetric('health.checks.total', healthStatus.checks.length, { type: 'health' });
        this.recordMetric('health.checks.healthy', 
          healthStatus.checks.filter(c => c.status === 'healthy').length, 
          { type: 'health' }
        );
      }

      // Deployment metrics
      const canaryStatus = canaryDeployment.getCurrentStatus();
      if (canaryStatus) {
        this.recordMetric('deployment.canary.percentage', canaryStatus.percentage, { type: 'deployment' });
        this.recordMetric('deployment.canary.active_users', canaryStatus.metrics.activeUsers, { type: 'deployment' });
        this.recordMetric('deployment.canary.error_rate', canaryStatus.metrics.errorRate, { type: 'deployment' });
      }

      // Business metrics (would integrate with your analytics)
      this.collectBusinessMetrics();

    } catch (error) {
      console.error('Failed to collect system metrics:', error);
    }
  }

  // Collect business metrics
  private collectBusinessMetrics(): void {
    // These would typically come from your application's business logic
    const activeUsers = this.estimateActiveUsers();
    const sessionDuration = this.getAverageSessionDuration();
    
    this.recordMetric('business.active_users', activeUsers, { type: 'business' });
    this.recordMetric('business.session_duration', sessionDuration, { type: 'business' });
    
    // Page views and interactions
    const pageViews = this.getPageViews();
    const interactions = this.getUserInteractions();
    
    this.recordMetric('business.page_views', pageViews, { type: 'business' });
    this.recordMetric('business.user_interactions', interactions, { type: 'business' });
  }

  // Get application uptime
  private getAppUptime(): number {
    return performance.now();
  }

  // Get performance metrics
  private getPerformanceMetrics(): Record<string, number> {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    
    const metrics: Record<string, number> = {};
    
    if (navigation) {
      metrics.dom_content_loaded = navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart;
      metrics.load_complete = navigation.loadEventEnd - navigation.loadEventStart;
      metrics.ttfb = navigation.responseStart - navigation.fetchStart;
    }

    if (entries.length > 0) {
      const totalDuration = entries.reduce((sum, entry) => sum + entry.duration, 0);
      metrics.avg_resource_time = totalDuration / entries.length;
      
      const errorCount = entries.filter(entry => 
        (entry as any).responseStatus >= 400
      ).length;
      metrics.error_rate = entries.length > 0 ? errorCount / entries.length : 0;
    }

    return metrics;
  }

  // Get memory metrics
  private getMemoryMetrics(): MemoryInfo | null {
    return (performance as any).memory || null;
  }

  // Estimate active users (placeholder - would integrate with analytics)
  private estimateActiveUsers(): number {
    const stored = localStorage.getItem('active_users_estimate');
    return stored ? parseInt(stored, 10) : Math.floor(Math.random() * 100) + 10;
  }

  // Get average session duration
  private getAverageSessionDuration(): number {
    const sessionStart = sessionStorage.getItem('session_start');
    if (!sessionStart) {
      sessionStorage.setItem('session_start', Date.now().toString());
      return 0;
    }
    return Date.now() - parseInt(sessionStart, 10);
  }

  // Get page views
  private getPageViews(): number {
    const views = localStorage.getItem('page_views') || '0';
    const current = parseInt(views, 10) + 1;
    localStorage.setItem('page_views', current.toString());
    return current;
  }

  // Get user interactions
  private getUserInteractions(): number {
    const interactions = sessionStorage.getItem('user_interactions') || '0';
    return parseInt(interactions, 10);
  }

  // Send metrics to remote service
  private async sendToRemoteMetrics(point: MetricPoint): Promise<void> {
    if (!this.config.logging.enableRemoteLogging) {
      return;
    }

    try {
      const payload = {
        metric: point.name,
        value: point.value,
        timestamp: point.timestamp.toISOString(),
        tags: point.tags,
        metadata: point.metadata,
      };

      // Send to metrics endpoint
      await fetch('/api/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      // Also send to Sentry for performance tracking
      Sentry.addBreadcrumb({
        message: `Metric: ${point.name}`,
        level: 'info',
        data: {
          value: point.value,
          tags: point.tags,
        },
      });

    } catch (error) {
      console.warn('Failed to send metric to remote service:', error);
    }
  }

  // Generate metrics snapshot
  async generateSnapshot(): Promise<MetricsSnapshot> {
    const healthStatus = healthMonitor.getLastStatus();
    const canaryStatus = canaryDeployment.getCurrentStatus();
    
    return {
      timestamp: new Date(),
      application: {
        uptime: this.getAppUptime(),
        version: import.meta.env.VITE_APP_VERSION || 'unknown',
        environment: this.config.environment,
        healthStatus: healthStatus?.overall || 'unknown',
      },
      performance: {
        responseTime: this.getLatestMetric('performance.avg_resource_time')?.value || 0,
        errorRate: this.getLatestMetric('performance.error_rate')?.value || 0,
        throughput: this.getLatestMetric('business.page_views')?.value || 0,
        cpuUsage: 0, // Would come from system monitoring
        memoryUsage: this.getLatestMetric('memory.used')?.value || 0,
      },
      business: {
        activeUsers: this.getLatestMetric('business.active_users')?.value || 0,
        completedTransactions: 0, // Would come from business logic
        revenue: 0, // Would come from payment processing
        conversionRate: 0, // Would be calculated from analytics
      },
      deployment: {
        canaryStatus: canaryStatus?.phase || 'none',
        canaryPercentage: canaryStatus?.percentage || 0,
        migrationProgress: 0, // Would come from migration manager
        rollbackCount: 0, // Would be tracked separately
      },
      infrastructure: {
        databaseConnections: 0, // Would come from database monitoring
        apiResponseTime: this.getLatestMetric('health.api')?.value || 0,
        storageUsage: 0, // Would come from storage monitoring
        networkLatency: 0, // Would come from network monitoring
      },
    };
  }
}

export class AlertManager {
  private rules: Map<string, AlertRule> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private metricsCollector: MetricsCollector;
  private evaluationInterval: NodeJS.Timeout | null = null;

  constructor(metricsCollector: MetricsCollector) {
    this.metricsCollector = metricsCollector;
    this.setupDefaultAlerts();
    this.startEvaluation();
  }

  // Add alert rule
  addRule(rule: AlertRule): void {
    this.rules.set(rule.id, rule);
    console.info(`Alert rule added: ${rule.name}`);
  }

  // Remove alert rule
  removeRule(ruleId: string): void {
    this.rules.delete(ruleId);
    console.info(`Alert rule removed: ${ruleId}`);
  }

  // Get all active alerts
  getActiveAlerts(): Alert[] {
    return Array.from(this.alerts.values()).filter(alert => !alert.resolvedAt);
  }

  // Acknowledge alert
  acknowledgeAlert(alertId: string, acknowledgedBy: string): void {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.acknowledged = true;
      alert.acknowledgedBy = acknowledgedBy;
      alert.acknowledgedAt = new Date();
      console.info(`Alert acknowledged: ${alertId} by ${acknowledgedBy}`);
    }
  }

  // Setup default alert rules
  private setupDefaultAlerts(): void {
    const defaultRules: AlertRule[] = [
      {
        id: 'high-error-rate',
        name: 'High Error Rate',
        metric: 'performance.error_rate',
        condition: 'above',
        threshold: 0.05, // 5%
        duration: 5,
        severity: 'high',
        enabled: true,
        channels: [{ type: 'email', config: { recipients: ['ops@dealhaven.com'] } }],
      },
      {
        id: 'slow-response-time',
        name: 'Slow Response Time',
        metric: 'performance.avg_resource_time',
        condition: 'above',
        threshold: 2000, // 2 seconds
        duration: 10,
        severity: 'medium',
        enabled: true,
        channels: [{ type: 'slack', config: { channel: '#alerts' } }],
      },
      {
        id: 'memory-usage-high',
        name: 'High Memory Usage',
        metric: 'memory.used',
        condition: 'above',
        threshold: 100 * 1024 * 1024, // 100MB
        duration: 15,
        severity: 'medium',
        enabled: true,
        channels: [{ type: 'slack', config: { channel: '#alerts' } }],
      },
      {
        id: 'health-check-failing',
        name: 'Health Check Failing',
        metric: 'health.score',
        condition: 'below',
        threshold: 0.8,
        duration: 5,
        severity: 'critical',
        enabled: true,
        channels: [
          { type: 'email', config: { recipients: ['ops@dealhaven.com'] } },
          { type: 'slack', config: { channel: '#alerts' } },
        ],
      },
      {
        id: 'low-active-users',
        name: 'Unusually Low Active Users',
        metric: 'business.active_users',
        condition: 'below',
        threshold: 5,
        duration: 30,
        severity: 'low',
        enabled: true,
        channels: [{ type: 'slack', config: { channel: '#business' } }],
      },
    ];

    defaultRules.forEach(rule => this.addRule(rule));
  }

  // Start alert evaluation
  private startEvaluation(): void {
    this.evaluationInterval = setInterval(() => {
      this.evaluateAlerts();
    }, 60000); // Evaluate every minute

    console.info('Alert evaluation started');
  }

  // Stop alert evaluation
  stopEvaluation(): void {
    if (this.evaluationInterval) {
      clearInterval(this.evaluationInterval);
      this.evaluationInterval = null;
      console.info('Alert evaluation stopped');
    }
  }

  // Evaluate all alert rules
  private async evaluateAlerts(): Promise<void> {
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      try {
        await this.evaluateRule(rule);
      } catch (error) {
        console.error(`Failed to evaluate rule ${rule.id}:`, error);
      }
    }
  }

  // Evaluate a specific rule
  private async evaluateRule(rule: AlertRule): Promise<void> {
    const stats = this.metricsCollector.getMetricStats(rule.metric, rule.duration);
    
    if (stats.count === 0) return; // No data to evaluate

    const value = stats.average;
    const isTriggered = this.evaluateCondition(value, rule.condition, rule.threshold);

    const existingAlert = Array.from(this.alerts.values())
      .find(alert => alert.ruleId === rule.id && !alert.resolvedAt);

    if (isTriggered && !existingAlert) {
      // Create new alert
      const alert: Alert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ruleId: rule.id,
        metric: rule.metric,
        value,
        threshold: rule.threshold,
        severity: rule.severity,
        message: this.generateAlertMessage(rule, value),
        triggeredAt: new Date(),
        acknowledged: false,
      };

      this.alerts.set(alert.id, alert);
      await this.sendAlert(alert, rule);
      
    } else if (!isTriggered && existingAlert) {
      // Resolve existing alert
      existingAlert.resolvedAt = new Date();
      await this.sendResolution(existingAlert, rule);
    }
  }

  // Evaluate condition
  private evaluateCondition(value: number, condition: string, threshold: number): boolean {
    switch (condition) {
      case 'above': return value > threshold;
      case 'below': return value < threshold;
      case 'equals': return value === threshold;
      default: return false;
    }
  }

  // Generate alert message
  private generateAlertMessage(rule: AlertRule, value: number): string {
    return `Alert: ${rule.name} - ${rule.metric} is ${rule.condition} ${rule.threshold} (current: ${value.toFixed(2)})`;
  }

  // Send alert through configured channels
  private async sendAlert(alert: Alert, rule: AlertRule): Promise<void> {
    console.warn(`ALERT TRIGGERED: ${alert.message}`);

    for (const channel of rule.channels) {
      try {
        await this.sendToChannel(channel, {
          type: 'alert',
          alert,
          rule,
        });
      } catch (error) {
        console.error(`Failed to send alert to ${channel.type}:`, error);
      }
    }
  }

  // Send resolution notification
  private async sendResolution(alert: Alert, rule: AlertRule): Promise<void> {
    console.info(`ALERT RESOLVED: ${alert.message}`);

    for (const channel of rule.channels) {
      try {
        await this.sendToChannel(channel, {
          type: 'resolution',
          alert,
          rule,
        });
      } catch (error) {
        console.error(`Failed to send resolution to ${channel.type}:`, error);
      }
    }
  }

  // Send to specific channel
  private async sendToChannel(
    channel: AlertChannel,
    payload: { type: 'alert' | 'resolution'; alert: Alert; rule: AlertRule }
  ): Promise<void> {
    const { type, alert, rule } = payload;

    switch (channel.type) {
      case 'email':
        await this.sendEmail(channel.config, type, alert, rule);
        break;
      case 'slack':
        await this.sendSlack(channel.config, type, alert, rule);
        break;
      case 'webhook':
        await this.sendWebhook(channel.config, payload);
        break;
      default:
        console.warn(`Unsupported alert channel type: ${channel.type}`);
    }
  }

  // Send email alert (placeholder implementation)
  private async sendEmail(
    config: any,
    type: string,
    alert: Alert,
    rule: AlertRule
  ): Promise<void> {
    const subject = type === 'alert' ? `🚨 Alert: ${rule.name}` : `✅ Resolved: ${rule.name}`;
    
    await fetch('/api/notifications/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: config.recipients,
        subject,
        body: `
          ${type === 'alert' ? 'Alert Triggered' : 'Alert Resolved'}
          
          Rule: ${rule.name}
          Metric: ${alert.metric}
          Value: ${alert.value}
          Threshold: ${alert.threshold}
          Severity: ${alert.severity}
          Time: ${alert.triggeredAt.toISOString()}
          
          ${type === 'resolution' && alert.resolvedAt ? 
            `Resolved: ${alert.resolvedAt.toISOString()}` : ''}
        `,
      }),
    });
  }

  // Send Slack alert (placeholder implementation)
  private async sendSlack(
    config: any,
    type: string,
    alert: Alert,
    rule: AlertRule
  ): Promise<void> {
    const color = alert.severity === 'critical' ? 'danger' : 
                  alert.severity === 'high' ? 'warning' : 'good';
    
    await fetch('/api/notifications/slack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: config.channel,
        text: type === 'alert' ? `🚨 Alert: ${rule.name}` : `✅ Resolved: ${rule.name}`,
        attachments: [{
          color,
          fields: [
            { title: 'Metric', value: alert.metric, short: true },
            { title: 'Value', value: alert.value.toString(), short: true },
            { title: 'Threshold', value: alert.threshold.toString(), short: true },
            { title: 'Severity', value: alert.severity, short: true },
          ],
          ts: Math.floor(alert.triggeredAt.getTime() / 1000),
        }],
      }),
    });
  }

  // Send webhook alert
  private async sendWebhook(config: any, payload: any): Promise<void> {
    await fetch(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
}

// Singleton instances
export const metricsCollector = new MetricsCollector();
export const alertManager = new AlertManager(metricsCollector);

// React hooks for metrics
import { useState, useEffect } from 'react';

export const useMetrics = (metricName: string, timeWindowMinutes: number = 60) => {
  const [stats, setStats] = useState<ReturnType<MetricsCollector['getMetricStats']> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const updateStats = () => {
      const newStats = metricsCollector.getMetricStats(metricName, timeWindowMinutes);
      setStats(newStats);
      setLoading(false);
    };

    updateStats();
    const interval = setInterval(updateStats, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [metricName, timeWindowMinutes]);

  return { stats, loading };
};

export const useAlerts = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    const updateAlerts = () => {
      setAlerts(alertManager.getActiveAlerts());
    };

    updateAlerts();
    const interval = setInterval(updateAlerts, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  return { alerts, acknowledge: (alertId: string, user: string) => 
    alertManager.acknowledgeAlert(alertId, user) };
};

// Initialize metrics monitoring
export function initializeMetricsMonitoring(): void {
  console.info('Metrics monitoring initialized');
  
  // Track user interactions
  if (typeof window !== 'undefined') {
    let interactionCount = 0;
    
    ['click', 'keydown', 'scroll'].forEach(eventType => {
      document.addEventListener(eventType, () => {
        interactionCount++;
        sessionStorage.setItem('user_interactions', interactionCount.toString());
      }, { passive: true });
    });
  }
}
