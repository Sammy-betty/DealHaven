import { supabase } from '@/integrations/supabase/client';
import CryptoJS from 'crypto-js';

export interface AuditLogEntry {
  id: string;
  tenant_id: string;
  user_id: string;
  session_id?: string;
  event_type: string;
  event_category: 'authentication' | 'authorization' | 'data_access' | 'data_modification' | 'system' | 'security' | 'compliance';
  resource_type?: string;
  resource_id?: string;
  action: string;
  result: 'success' | 'failure' | 'error';
  ip_address?: string;
  user_agent?: string;
  event_metadata: Record<string, any>;
  risk_score: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  hash_chain_previous: string;
  hash_chain_current: string;
  digital_signature?: string;
  retention_until: string;
}

export interface TamperCheckResult {
  is_tampered: boolean;
  total_logs_checked: number;
  tampered_logs: string[];
  hash_chain_breaks: number;
  last_verified_timestamp: string;
}

export interface AuditReport {
  id: string;
  tenant_id: string;
  report_type: 'security' | 'compliance' | 'user_activity' | 'data_access' | 'system_events';
  date_range_start: string;
  date_range_end: string;
  filters: Record<string, any>;
  generated_by: string;
  generated_at: string;
  report_data: Record<string, any>;
  file_path?: string;
}

class AuditLoggingService {
  private lastLogHash: string | null = null;

  // Core audit logging
  async logEvent(event: {
    tenant_id: string;
    user_id: string;
    session_id?: string;
    event_type: string;
    event_category: 'authentication' | 'authorization' | 'data_access' | 'data_modification' | 'system' | 'security' | 'compliance';
    resource_type?: string;
    resource_id?: string;
    action: string;
    result: 'success' | 'failure' | 'error';
    event_metadata?: Record<string, any>;
    ip_address?: string;
    user_agent?: string;
  }): Promise<string> {
    try {
      const timestamp = new Date().toISOString();
      const riskScore = this.calculateRiskScore(event);
      const severity = this.determineSeverity(event, riskScore);
      
      // Get previous hash for chain integrity
      const previousHash = await this.getLastLogHash(event.tenant_id);
      
      // Create log entry
      const logData = {
        ...event,
        event_metadata: event.event_metadata || {},
        risk_score: riskScore,
        severity,
        timestamp,
        hash_chain_previous: previousHash,
        retention_until: this.calculateRetentionDate(event.event_category, event.tenant_id),
      };

      // Calculate current hash
      const currentHash = this.calculateLogHash(logData);
      logData.hash_chain_current = currentHash;

      // Add digital signature for critical events
      if (severity === 'critical') {
        logData.digital_signature = await this.signLogEntry(logData);
      }

      // Insert into database
      const { data, error } = await supabase
        .from('audit_logs')
        .insert(logData)
        .select()
        .single();

      if (error) throw error;

      // Update last hash cache
      this.lastLogHash = currentHash;

      // Trigger alerts for high-risk events
      if (riskScore > 8 || severity === 'critical') {
        await this.triggerSecurityAlert(data);
      }

      return data.id;
    } catch (error) {
      console.error('Error logging audit event:', error);
      // Fallback logging to prevent audit log failures from breaking functionality
      await this.logToFallbackStorage(event);
      throw new Error('Failed to log audit event');
    }
  }

  // Pre-built logging methods for common events
  async logAuthentication(
    userId: string,
    tenantId: string,
    action: 'login_attempt' | 'login_success' | 'login_failure' | 'logout' | '2fa_required' | '2fa_success' | '2fa_failure',
    result: 'success' | 'failure' | 'error',
    metadata: Record<string, any> = {},
    ipAddress?: string,
    userAgent?: string
  ): Promise<string> {
    return this.logEvent({
      tenant_id: tenantId,
      user_id: userId,
      event_type: action,
      event_category: 'authentication',
      action: action,
      result,
      event_metadata: {
        ...metadata,
        auth_method: metadata.auth_method || 'password',
      },
      ip_address: ipAddress,
      user_agent: userAgent,
    });
  }

  async logDataAccess(
    userId: string,
    tenantId: string,
    resourceType: string,
    resourceId: string,
    action: 'read' | 'query' | 'search' | 'export',
    result: 'success' | 'failure' | 'error',
    metadata: Record<string, any> = {}
  ): Promise<string> {
    return this.logEvent({
      tenant_id: tenantId,
      user_id: userId,
      event_type: 'data_access',
      event_category: 'data_access',
      resource_type: resourceType,
      resource_id: resourceId,
      action: action,
      result,
      event_metadata: {
        ...metadata,
        access_method: metadata.access_method || 'ui',
        record_count: metadata.record_count || 1,
      },
    });
  }

  async logDataModification(
    userId: string,
    tenantId: string,
    resourceType: string,
    resourceId: string,
    action: 'create' | 'update' | 'delete' | 'bulk_update' | 'bulk_delete',
    result: 'success' | 'failure' | 'error',
    metadata: Record<string, any> = {}
  ): Promise<string> {
    return this.logEvent({
      tenant_id: tenantId,
      user_id: userId,
      event_type: 'data_modification',
      event_category: 'data_modification',
      resource_type: resourceType,
      resource_id: resourceId,
      action: action,
      result,
      event_metadata: {
        ...metadata,
        changed_fields: metadata.changed_fields || [],
        old_values: metadata.old_values || {},
        new_values: metadata.new_values || {},
      },
    });
  }

  async logSecurityEvent(
    userId: string,
    tenantId: string,
    eventType: string,
    result: 'success' | 'failure' | 'error',
    metadata: Record<string, any> = {}
  ): Promise<string> {
    return this.logEvent({
      tenant_id: tenantId,
      user_id: userId,
      event_type: eventType,
      event_category: 'security',
      action: eventType,
      result,
      event_metadata: {
        ...metadata,
        security_context: metadata.security_context || 'unknown',
      },
    });
  }

  async logComplianceEvent(
    userId: string,
    tenantId: string,
    eventType: string,
    result: 'success' | 'failure' | 'error',
    metadata: Record<string, any> = {}
  ): Promise<string> {
    return this.logEvent({
      tenant_id: tenantId,
      user_id: userId,
      event_type: eventType,
      event_category: 'compliance',
      action: eventType,
      result,
      event_metadata: {
        ...metadata,
        compliance_requirement: metadata.compliance_requirement || 'gdpr',
      },
    });
  }

  // Tamper detection and verification
  async verifyLogIntegrity(tenantId: string, startDate?: string, endDate?: string): Promise<TamperCheckResult> {
    try {
      let query = supabase
        .from('audit_logs')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('timestamp', { ascending: true });

      if (startDate) {
        query = query.gte('timestamp', startDate);
      }
      if (endDate) {
        query = query.lte('timestamp', endDate);
      }

      const { data: logs, error } = await query;
      
      if (error) throw error;

      const result: TamperCheckResult = {
        is_tampered: false,
        total_logs_checked: logs?.length || 0,
        tampered_logs: [],
        hash_chain_breaks: 0,
        last_verified_timestamp: '',
      };

      if (!logs || logs.length === 0) return result;

      let previousHash = '';
      
      for (const log of logs) {
        // Verify individual log hash
        const expectedHash = this.calculateLogHash({
          ...log,
          hash_chain_current: undefined, // Exclude current hash from calculation
        });

        if (log.hash_chain_current !== expectedHash) {
          result.is_tampered = true;
          result.tampered_logs.push(log.id);
        }

        // Verify hash chain
        if (previousHash && log.hash_chain_previous !== previousHash) {
          result.is_tampered = true;
          result.hash_chain_breaks++;
        }

        // Verify digital signature for critical events
        if (log.digital_signature) {
          const signatureValid = await this.verifyLogSignature(log);
          if (!signatureValid) {
            result.is_tampered = true;
            result.tampered_logs.push(log.id);
          }
        }

        previousHash = log.hash_chain_current;
        result.last_verified_timestamp = log.timestamp;
      }

      // Log integrity check result
      await this.logEvent({
        tenant_id: tenantId,
        user_id: 'system',
        event_type: 'integrity_verification',
        event_category: 'security',
        action: 'verify_audit_logs',
        result: result.is_tampered ? 'failure' : 'success',
        event_metadata: {
          logs_checked: result.total_logs_checked,
          tampered_logs: result.tampered_logs.length,
          hash_chain_breaks: result.hash_chain_breaks,
        },
      });

      return result;
    } catch (error) {
      console.error('Error verifying log integrity:', error);
      throw new Error('Failed to verify log integrity');
    }
  }

  // Audit reporting
  async generateAuditReport(request: {
    tenant_id: string;
    report_type: 'security' | 'compliance' | 'user_activity' | 'data_access' | 'system_events';
    date_range_start: string;
    date_range_end: string;
    filters?: Record<string, any>;
    generated_by: string;
  }): Promise<AuditReport> {
    try {
      let query = supabase
        .from('audit_logs')
        .select('*')
        .eq('tenant_id', request.tenant_id)
        .gte('timestamp', request.date_range_start)
        .lte('timestamp', request.date_range_end);

      // Apply report type filter
      switch (request.report_type) {
        case 'security':
          query = query.in('event_category', ['security', 'authentication']);
          break;
        case 'compliance':
          query = query.in('event_category', ['compliance', 'data_access']);
          break;
        case 'user_activity':
          query = query.in('event_category', ['authentication', 'data_access', 'data_modification']);
          break;
        case 'data_access':
          query = query.eq('event_category', 'data_access');
          break;
        case 'system_events':
          query = query.eq('event_category', 'system');
          break;
      }

      // Apply additional filters
      if (request.filters) {
        for (const [key, value] of Object.entries(request.filters)) {
          if (key === 'user_id' && value) {
            query = query.eq('user_id', value);
          } else if (key === 'result' && value) {
            query = query.eq('result', value);
          } else if (key === 'severity' && value) {
            query = query.eq('severity', value);
          } else if (key === 'risk_score_min' && value) {
            query = query.gte('risk_score', value);
          }
        }
      }

      const { data: logs, error } = await query.order('timestamp', { ascending: false });
      
      if (error) throw error;

      // Generate report data
      const reportData = this.analyzeAuditLogs(logs || [], request.report_type);

      // Store report
      const { data: report, error: reportError } = await supabase
        .from('audit_reports')
        .insert({
          tenant_id: request.tenant_id,
          report_type: request.report_type,
          date_range_start: request.date_range_start,
          date_range_end: request.date_range_end,
          filters: request.filters || {},
          generated_by: request.generated_by,
          generated_at: new Date().toISOString(),
          report_data: reportData,
        })
        .select()
        .single();

      if (reportError) throw reportError;

      // Log report generation
      await this.logEvent({
        tenant_id: request.tenant_id,
        user_id: request.generated_by,
        event_type: 'audit_report_generated',
        event_category: 'compliance',
        action: 'generate_report',
        result: 'success',
        event_metadata: {
          report_id: report.id,
          report_type: request.report_type,
          log_count: logs?.length || 0,
        },
      });

      return report;
    } catch (error) {
      console.error('Error generating audit report:', error);
      throw new Error('Failed to generate audit report');
    }
  }

  // Log search and filtering
  async searchLogs(criteria: {
    tenant_id: string;
    user_id?: string;
    event_type?: string;
    event_category?: string;
    resource_type?: string;
    resource_id?: string;
    date_from?: string;
    date_to?: string;
    result?: string;
    severity?: string;
    risk_score_min?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ logs: AuditLogEntry[]; total_count: number }> {
    try {
      let query = supabase
        .from('audit_logs')
        .select('*', { count: 'exact' })
        .eq('tenant_id', criteria.tenant_id);

      // Apply filters
      if (criteria.user_id) query = query.eq('user_id', criteria.user_id);
      if (criteria.event_type) query = query.eq('event_type', criteria.event_type);
      if (criteria.event_category) query = query.eq('event_category', criteria.event_category);
      if (criteria.resource_type) query = query.eq('resource_type', criteria.resource_type);
      if (criteria.resource_id) query = query.eq('resource_id', criteria.resource_id);
      if (criteria.date_from) query = query.gte('timestamp', criteria.date_from);
      if (criteria.date_to) query = query.lte('timestamp', criteria.date_to);
      if (criteria.result) query = query.eq('result', criteria.result);
      if (criteria.severity) query = query.eq('severity', criteria.severity);
      if (criteria.risk_score_min) query = query.gte('risk_score', criteria.risk_score_min);

      // Apply pagination
      if (criteria.limit) query = query.limit(criteria.limit);
      if (criteria.offset) query = query.range(criteria.offset, (criteria.offset + (criteria.limit || 50)) - 1);

      query = query.order('timestamp', { ascending: false });

      const { data, error, count } = await query;
      
      if (error) throw error;

      return {
        logs: data || [],
        total_count: count || 0,
      };
    } catch (error) {
      console.error('Error searching logs:', error);
      return { logs: [], total_count: 0 };
    }
  }

  // Utility methods
  private calculateRiskScore(event: any): number {
    let score = 1;

    // Base score by event category
    const categoryScores = {
      authentication: 3,
      authorization: 4,
      data_access: 5,
      data_modification: 7,
      system: 6,
      security: 8,
      compliance: 6,
    };

    score += categoryScores[event.event_category] || 1;

    // Adjust for result
    if (event.result === 'failure') score += 3;
    if (event.result === 'error') score += 2;

    // Adjust for sensitive resources
    const sensitiveResources = ['users', 'payments', 'documents', 'clients'];
    if (event.resource_type && sensitiveResources.includes(event.resource_type)) {
      score += 2;
    }

    // Adjust for administrative actions
    const adminActions = ['delete', 'bulk_delete', 'export', 'admin_access'];
    if (event.action && adminActions.includes(event.action)) {
      score += 2;
    }

    // Adjust for off-hours access (simplified)
    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) {
      score += 1;
    }

    return Math.min(score, 10); // Cap at 10
  }

  private determineSeverity(event: any, riskScore: number): 'low' | 'medium' | 'high' | 'critical' {
    if (riskScore >= 9) return 'critical';
    if (riskScore >= 7) return 'high';
    if (riskScore >= 4) return 'medium';
    return 'low';
  }

  private calculateRetentionDate(eventCategory: string, tenantId: string): string {
    // Default retention periods (in years)
    const retentionPeriods = {
      authentication: 1,
      authorization: 1,
      data_access: 3,
      data_modification: 7,
      system: 2,
      security: 7,
      compliance: 7,
    };

    const years = retentionPeriods[eventCategory] || 3;
    const retentionDate = new Date();
    retentionDate.setFullYear(retentionDate.getFullYear() + years);
    
    return retentionDate.toISOString();
  }

  private async getLastLogHash(tenantId: string): Promise<string> {
    if (this.lastLogHash) return this.lastLogHash;

    const { data, error } = await supabase
      .from('audit_logs')
      .select('hash_chain_current')
      .eq('tenant_id', tenantId)
      .order('timestamp', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) return 'genesis_hash';
    
    this.lastLogHash = data.hash_chain_current;
    return this.lastLogHash;
  }

  private calculateLogHash(logData: any): string {
    // Create deterministic string from log data
    const hashInput = [
      logData.tenant_id,
      logData.user_id,
      logData.event_type,
      logData.action,
      logData.result,
      logData.timestamp,
      logData.hash_chain_previous,
      JSON.stringify(logData.event_metadata || {}),
    ].join('|');

    return CryptoJS.SHA256(hashInput).toString();
  }

  private async signLogEntry(logData: any): Promise<string> {
    // In production, use proper digital signing with private key
    const signingKey = process.env.LOG_SIGNING_KEY || 'default-signing-key';
    const dataToSign = JSON.stringify({
      id: logData.id,
      timestamp: logData.timestamp,
      hash: logData.hash_chain_current,
    });

    return CryptoJS.HmacSHA256(dataToSign, signingKey).toString();
  }

  private async verifyLogSignature(log: any): Promise<boolean> {
    if (!log.digital_signature) return true;

    try {
      const signingKey = process.env.LOG_SIGNING_KEY || 'default-signing-key';
      const dataToSign = JSON.stringify({
        id: log.id,
        timestamp: log.timestamp,
        hash: log.hash_chain_current,
      });

      const expectedSignature = CryptoJS.HmacSHA256(dataToSign, signingKey).toString();
      return log.digital_signature === expectedSignature;
    } catch (error) {
      console.error('Error verifying log signature:', error);
      return false;
    }
  }

  private analyzeAuditLogs(logs: any[], reportType: string): Record<string, any> {
    const analysis = {
      total_events: logs.length,
      date_range: {
        start: logs[logs.length - 1]?.timestamp,
        end: logs[0]?.timestamp,
      },
      event_categories: this.groupBy(logs, 'event_category'),
      event_types: this.groupBy(logs, 'event_type'),
      results: this.groupBy(logs, 'result'),
      severity_distribution: this.groupBy(logs, 'severity'),
      top_users: this.getTopUsers(logs),
      risk_analysis: this.analyzeRisk(logs),
      timeline: this.createTimeline(logs),
    };

    // Add report-specific analysis
    switch (reportType) {
      case 'security':
        analysis.security_incidents = logs.filter(log => log.severity === 'critical' || log.risk_score >= 8);
        analysis.failed_authentications = logs.filter(log => 
          log.event_category === 'authentication' && log.result === 'failure'
        );
        break;
      case 'compliance':
        analysis.gdpr_events = logs.filter(log => 
          log.event_metadata?.compliance_requirement === 'gdpr'
        );
        analysis.data_access_summary = logs.filter(log => log.event_category === 'data_access');
        break;
      case 'user_activity':
        analysis.user_sessions = this.analyzeUserSessions(logs);
        analysis.data_modifications = logs.filter(log => log.event_category === 'data_modification');
        break;
    }

    return analysis;
  }

  private groupBy(array: any[], key: string): Record<string, number> {
    return array.reduce((groups, item) => {
      const group = item[key] || 'unknown';
      groups[group] = (groups[group] || 0) + 1;
      return groups;
    }, {});
  }

  private getTopUsers(logs: any[]): Array<{ user_id: string; event_count: number }> {
    const userCounts = this.groupBy(logs, 'user_id');
    return Object.entries(userCounts)
      .map(([user_id, count]) => ({ user_id, event_count: count as number }))
      .sort((a, b) => b.event_count - a.event_count)
      .slice(0, 10);
  }

  private analyzeRisk(logs: any[]): Record<string, any> {
    const riskScores = logs.map(log => log.risk_score);
    return {
      average_risk_score: riskScores.reduce((sum, score) => sum + score, 0) / riskScores.length,
      high_risk_events: logs.filter(log => log.risk_score >= 7).length,
      risk_distribution: {
        low: logs.filter(log => log.risk_score <= 3).length,
        medium: logs.filter(log => log.risk_score > 3 && log.risk_score <= 6).length,
        high: logs.filter(log => log.risk_score > 6).length,
      },
    };
  }

  private createTimeline(logs: any[]): Array<{ date: string; event_count: number }> {
    const daily = logs.reduce((timeline, log) => {
      const date = log.timestamp.split('T')[0];
      timeline[date] = (timeline[date] || 0) + 1;
      return timeline;
    }, {});

    return Object.entries(daily)
      .map(([date, count]) => ({ date, event_count: count as number }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private analyzeUserSessions(logs: any[]): Record<string, any> {
    const sessions = logs.filter(log => log.session_id).reduce((sessions, log) => {
      if (!sessions[log.session_id]) {
        sessions[log.session_id] = {
          user_id: log.user_id,
          start_time: log.timestamp,
          end_time: log.timestamp,
          event_count: 0,
        };
      }
      sessions[log.session_id].end_time = log.timestamp;
      sessions[log.session_id].event_count++;
      return sessions;
    }, {});

    return {
      total_sessions: Object.keys(sessions).length,
      average_events_per_session: Object.values(sessions).reduce((sum: number, session: any) => sum + session.event_count, 0) / Object.keys(sessions).length,
    };
  }

  private async triggerSecurityAlert(logEntry: any): Promise<void> {
    // In production, integrate with alerting systems
    console.warn('Security Alert:', {
      log_id: logEntry.id,
      severity: logEntry.severity,
      risk_score: logEntry.risk_score,
      event_type: logEntry.event_type,
      user_id: logEntry.user_id,
      timestamp: logEntry.timestamp,
    });

    // Store alert
    await supabase
      .from('security_alerts')
      .insert({
        tenant_id: logEntry.tenant_id,
        log_id: logEntry.id,
        alert_type: 'high_risk_event',
        severity: logEntry.severity,
        description: `High-risk event detected: ${logEntry.event_type}`,
        triggered_at: new Date().toISOString(),
        status: 'open',
      });
  }

  private async logToFallbackStorage(event: any): Promise<void> {
    // Fallback logging to prevent total failure
    try {
      console.error('Fallback audit log:', JSON.stringify({
        timestamp: new Date().toISOString(),
        ...event,
      }));
    } catch (fallbackError) {
      // Silent failure - we've done our best
    }
  }

  // Cleanup and maintenance
  async cleanupExpiredLogs(): Promise<number> {
    try {
      const { data: expiredLogs, error } = await supabase
        .from('audit_logs')
        .select('id')
        .lt('retention_until', new Date().toISOString());

      if (error) throw error;

      if (expiredLogs && expiredLogs.length > 0) {
        const { error: deleteError } = await supabase
          .from('audit_logs')
          .delete()
          .lt('retention_until', new Date().toISOString());

        if (deleteError) throw deleteError;

        // Log cleanup activity
        await this.logEvent({
          tenant_id: 'system',
          user_id: 'system',
          event_type: 'log_cleanup',
          event_category: 'system',
          action: 'delete_expired_logs',
          result: 'success',
          event_metadata: {
            deleted_count: expiredLogs.length,
          },
        });
      }

      return expiredLogs?.length || 0;
    } catch (error) {
      console.error('Error cleaning up expired logs:', error);
      return 0;
    }
  }
}

export const auditLoggingService = new AuditLoggingService();
