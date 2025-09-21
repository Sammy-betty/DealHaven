// Audit Logging System for Compliance
import { useAuth } from '@/hooks/useAuth';

export interface AuditEvent {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: AuditAction;
  resource: AuditResource;
  resourceId: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  outcome: 'success' | 'failure' | 'warning';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  metadata?: Record<string, any>;
}

export type AuditAction = 
  | 'message_sent'
  | 'message_received' 
  | 'message_edited'
  | 'message_deleted'
  | 'file_uploaded'
  | 'file_downloaded'
  | 'conversation_created'
  | 'conversation_archived'
  | 'conversation_deleted'
  | 'user_joined_conversation'
  | 'user_left_conversation'
  | 'typing_started'
  | 'typing_stopped'
  | 'message_read'
  | 'conversation_searched'
  | 'settings_changed'
  | 'permission_changed'
  | 'login_attempted'
  | 'logout_performed'
  | 'session_expired'
  | 'password_changed'
  | 'export_performed'
  | 'data_accessed'
  | 'system_error'
  | 'security_violation';

export type AuditResource = 
  | 'message'
  | 'conversation'
  | 'file'
  | 'user'
  | 'session'
  | 'system'
  | 'export'
  | 'search';

export interface AuditFilter {
  userId?: string;
  action?: AuditAction;
  resource?: AuditResource;
  outcome?: AuditEvent['outcome'];
  riskLevel?: AuditEvent['riskLevel'];
  startDate?: Date;
  endDate?: Date;
  ipAddress?: string;
  limit?: number;
  offset?: number;
}

export interface AuditSummary {
  totalEvents: number;
  riskDistribution: Record<AuditEvent['riskLevel'], number>;
  actionDistribution: Record<AuditAction, number>;
  outcomeDistribution: Record<AuditEvent['outcome'], number>;
  topUsers: Array<{ userId: string; userName: string; count: number }>;
  timelineData: Array<{ date: string; count: number; riskLevel: AuditEvent['riskLevel'] }>;
}

class AuditLogger {
  private events: AuditEvent[] = [];
  private isEnabled: boolean = true;
  private maxEvents: number = 10000; // In-memory limit
  private retentionDays: number = 90;

  constructor() {
    this.loadPersistedEvents();
    this.setupCleanupInterval();
  }

  private loadPersistedEvents() {
    try {
      const stored = localStorage.getItem('audit_events');
      if (stored) {
        this.events = JSON.parse(stored);
        this.cleanupOldEvents();
      }
    } catch (error) {
      console.error('Failed to load persisted audit events:', error);
    }
  }

  private persistEvents() {
    try {
      // Keep only recent events in localStorage
      const recentEvents = this.events.slice(-1000);
      localStorage.setItem('audit_events', JSON.stringify(recentEvents));
    } catch (error) {
      console.error('Failed to persist audit events:', error);
    }
  }

  private setupCleanupInterval() {
    // Clean up old events every hour
    setInterval(() => {
      this.cleanupOldEvents();
    }, 60 * 60 * 1000);
  }

  private cleanupOldEvents() {
    const cutoffDate = new Date(Date.now() - this.retentionDays * 24 * 60 * 60 * 1000);
    this.events = this.events.filter(event => 
      new Date(event.timestamp) > cutoffDate
    );

    // Limit total events in memory
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }

    this.persistEvents();
  }

  private getBrowserInfo() {
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled
    };
  }

  private async getClientIP(): Promise<string> {
    try {
      // In a real application, you might use a service to get the client IP
      // For demo purposes, we'll use a placeholder
      return 'client-ip-placeholder';
    } catch {
      return 'unknown';
    }
  }

  private generateEventId(): string {
    return `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private determineRiskLevel(action: AuditAction, details: Record<string, any>): AuditEvent['riskLevel'] {
    // Risk assessment logic
    const highRiskActions: AuditAction[] = [
      'message_deleted',
      'conversation_deleted',
      'permission_changed',
      'password_changed',
      'export_performed',
      'security_violation'
    ];

    const mediumRiskActions: AuditAction[] = [
      'file_uploaded',
      'file_downloaded',
      'conversation_created',
      'settings_changed',
      'login_attempted'
    ];

    if (highRiskActions.includes(action)) {
      return 'high';
    }

    if (mediumRiskActions.includes(action)) {
      return 'medium';
    }

    // Check for suspicious patterns
    if (details.fileSize && details.fileSize > 50 * 1024 * 1024) {
      return 'medium'; // Large file upload
    }

    if (details.failedAttempts && details.failedAttempts > 3) {
      return 'high'; // Multiple failed attempts
    }

    return 'low';
  }

  async log(
    action: AuditAction,
    resource: AuditResource,
    resourceId: string,
    details: Record<string, any> = {},
    outcome: AuditEvent['outcome'] = 'success'
  ): Promise<void> {
    if (!this.isEnabled) return;

    try {
      const user = this.getCurrentUser();
      const browserInfo = this.getBrowserInfo();
      const ipAddress = await this.getClientIP();
      
      const event: AuditEvent = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        userId: user.id,
        userName: user.name,
        action,
        resource,
        resourceId,
        details,
        ipAddress,
        userAgent: browserInfo.userAgent,
        sessionId: this.getSessionId(),
        outcome,
        riskLevel: this.determineRiskLevel(action, details),
        metadata: {
          ...browserInfo,
          timestamp: Date.now()
        }
      };

      this.events.push(event);
      this.persistEvents();

      // Send to server in real application
      this.sendToAuditServer(event);

      // Trigger alerts for high-risk events
      if (event.riskLevel === 'critical' || event.riskLevel === 'high') {
        this.triggerSecurityAlert(event);
      }

    } catch (error) {
      console.error('Audit logging failed:', error);
      // Still try to log the failure
      this.logSystemError('audit_logging_failed', error);
    }
  }

  private getCurrentUser() {
    // In a real app, this would get the current authenticated user
    // For demo purposes, we'll use a placeholder
    return {
      id: 'current-user-id',
      name: 'Current User'
    };
  }

  private getSessionId(): string {
    // Get or generate session ID
    let sessionId = sessionStorage.getItem('audit_session_id');
    if (!sessionId) {
      sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('audit_session_id', sessionId);
    }
    return sessionId;
  }

  private async sendToAuditServer(event: AuditEvent): Promise<void> {
    try {
      // In a real application, send to audit server
      // await fetch('/api/audit', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(event)
      // });
      
      console.log('Audit event logged:', event);
    } catch (error) {
      console.error('Failed to send audit event to server:', error);
    }
  }

  private triggerSecurityAlert(event: AuditEvent): void {
    // In a real application, this would trigger security alerts
    console.warn('Security alert triggered:', event);
    
    // Could send notifications, emails, or trigger other security measures
  }

  private logSystemError(action: string, error: any): void {
    try {
      const event: AuditEvent = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        userId: 'system',
        userName: 'System',
        action: 'system_error' as AuditAction,
        resource: 'system',
        resourceId: 'audit-logger',
        details: {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
          action
        },
        outcome: 'failure',
        riskLevel: 'medium'
      };

      this.events.push(event);
      this.persistEvents();
    } catch (criticalError) {
      console.error('Critical audit logging failure:', criticalError);
    }
  }

  getEvents(filter: AuditFilter = {}): AuditEvent[] {
    let filtered = [...this.events];

    if (filter.userId) {
      filtered = filtered.filter(event => event.userId === filter.userId);
    }

    if (filter.action) {
      filtered = filtered.filter(event => event.action === filter.action);
    }

    if (filter.resource) {
      filtered = filtered.filter(event => event.resource === filter.resource);
    }

    if (filter.outcome) {
      filtered = filtered.filter(event => event.outcome === filter.outcome);
    }

    if (filter.riskLevel) {
      filtered = filtered.filter(event => event.riskLevel === filter.riskLevel);
    }

    if (filter.startDate) {
      filtered = filtered.filter(event => 
        new Date(event.timestamp) >= filter.startDate!
      );
    }

    if (filter.endDate) {
      filtered = filtered.filter(event => 
        new Date(event.timestamp) <= filter.endDate!
      );
    }

    if (filter.ipAddress) {
      filtered = filtered.filter(event => event.ipAddress === filter.ipAddress);
    }

    // Sort by timestamp (newest first)
    filtered.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    // Apply pagination
    const offset = filter.offset || 0;
    const limit = filter.limit || 100;
    
    return filtered.slice(offset, offset + limit);
  }

  getSummary(filter: AuditFilter = {}): AuditSummary {
    const events = this.getEvents({ ...filter, limit: undefined, offset: undefined });

    const riskDistribution: Record<AuditEvent['riskLevel'], number> = {
      low: 0, medium: 0, high: 0, critical: 0
    };

    const actionDistribution: Record<string, number> = {};
    const outcomeDistribution: Record<AuditEvent['outcome'], number> = {
      success: 0, failure: 0, warning: 0
    };

    const userCounts: Record<string, { name: string; count: number }> = {};
    const dailyCounts: Record<string, Record<AuditEvent['riskLevel'], number>> = {};

    events.forEach(event => {
      // Risk distribution
      riskDistribution[event.riskLevel]++;

      // Action distribution
      actionDistribution[event.action] = (actionDistribution[event.action] || 0) + 1;

      // Outcome distribution
      outcomeDistribution[event.outcome]++;

      // User counts
      if (!userCounts[event.userId]) {
        userCounts[event.userId] = { name: event.userName, count: 0 };
      }
      userCounts[event.userId].count++;

      // Daily timeline
      const date = new Date(event.timestamp).toISOString().split('T')[0];
      if (!dailyCounts[date]) {
        dailyCounts[date] = { low: 0, medium: 0, high: 0, critical: 0 };
      }
      dailyCounts[date][event.riskLevel]++;
    });

    const topUsers = Object.entries(userCounts)
      .map(([userId, data]) => ({ userId, userName: data.name, count: data.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const timelineData = Object.entries(dailyCounts)
      .map(([date, counts]) => {
        const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
        const highestRisk = counts.critical > 0 ? 'critical' :
                           counts.high > 0 ? 'high' :
                           counts.medium > 0 ? 'medium' : 'low';
        
        return { date, count: total, riskLevel: highestRisk as AuditEvent['riskLevel'] };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalEvents: events.length,
      riskDistribution,
      actionDistribution: actionDistribution as Record<AuditAction, number>,
      outcomeDistribution,
      topUsers,
      timelineData
    };
  }

  exportEvents(filter: AuditFilter = {}, format: 'json' | 'csv' = 'json'): string {
    const events = this.getEvents(filter);

    if (format === 'csv') {
      const headers = [
        'ID', 'Timestamp', 'User ID', 'User Name', 'Action', 'Resource', 
        'Resource ID', 'Outcome', 'Risk Level', 'IP Address', 'Details'
      ];

      const rows = events.map(event => [
        event.id,
        event.timestamp,
        event.userId,
        event.userName,
        event.action,
        event.resource,
        event.resourceId,
        event.outcome,
        event.riskLevel,
        event.ipAddress || '',
        JSON.stringify(event.details)
      ]);

      return [headers, ...rows].map(row => 
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      ).join('\n');
    }

    return JSON.stringify(events, null, 2);
  }

  clearEvents(): void {
    this.events = [];
    this.persistEvents();
    localStorage.removeItem('audit_events');
  }

  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  isLoggingEnabled(): boolean {
    return this.isEnabled;
  }
}

// Singleton instance
export const auditLogger = new AuditLogger();

// Convenience functions for common audit actions
export const auditLog = {
  messageSent: (conversationId: string, messageId: string, details: any = {}) =>
    auditLogger.log('message_sent', 'message', messageId, { conversationId, ...details }),

  messageReceived: (conversationId: string, messageId: string, details: any = {}) =>
    auditLogger.log('message_received', 'message', messageId, { conversationId, ...details }),

  fileUploaded: (fileId: string, fileName: string, fileSize: number, details: any = {}) =>
    auditLogger.log('file_uploaded', 'file', fileId, { fileName, fileSize, ...details }),

  conversationCreated: (conversationId: string, participants: string[], details: any = {}) =>
    auditLogger.log('conversation_created', 'conversation', conversationId, { participants, ...details }),

  searchPerformed: (query: string, results: number, details: any = {}) =>
    auditLogger.log('conversation_searched', 'search', query, { resultsCount: results, ...details }),

  securityViolation: (violation: string, severity: 'medium' | 'high' | 'critical', details: any = {}) =>
    auditLogger.log('security_violation', 'system', violation, details, 'failure'),

  dataExported: (exportType: string, recordCount: number, details: any = {}) =>
    auditLogger.log('export_performed', 'export', exportType, { recordCount, ...details })
};

// React hook for using audit logger
export function useAuditLogger() {
  return {
    log: auditLogger.log.bind(auditLogger),
    getEvents: auditLogger.getEvents.bind(auditLogger),
    getSummary: auditLogger.getSummary.bind(auditLogger),
    exportEvents: auditLogger.exportEvents.bind(auditLogger),
    auditLog
  };
}
