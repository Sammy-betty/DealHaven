// Analytics Suite - Main Index
export * from './materialized-views';
export * from './dashboard-service';
export * from './export-service';
export * from './email-reports';

import { supabase } from '@/integrations/supabase/client';
import { materializedViewService } from './materialized-views';
import { dashboardService } from './dashboard-service';
import { exportService } from './export-service';
import { emailReportService } from './email-reports';

export interface AnalyticsConfig {
  materialized_views: {
    auto_refresh: boolean;
    refresh_intervals: {
      hourly: string[];
      daily: string[];
      weekly: string[];
      monthly: string[];
    };
  };
  dashboards: {
    cache_duration_minutes: number;
    real_time_updates: boolean;
    default_date_range_days: number;
  };
  exports: {
    max_records: number;
    retention_days: number;
    allowed_formats: string[];
    auto_cleanup: boolean;
  };
  email_reports: {
    enabled: boolean;
    max_recipients: number;
    templates: string[];
    send_time_window: { start: string; end: string };
  };
}

export interface AnalyticsMetrics {
  views_refreshed: number;
  dashboard_requests: number;
  exports_generated: number;
  emails_sent: number;
  last_updated: string;
}

class AnalyticsService {
  private readonly DEFAULT_CONFIG: AnalyticsConfig = {
    materialized_views: {
      auto_refresh: true,
      refresh_intervals: {
        hourly: ['daily_pipeline_metrics', 'daily_lead_sources'],
        daily: ['weekly_conversion_metrics', 'weekly_property_metrics'],
        weekly: ['monthly_agent_performance', 'monthly_revenue_metrics'],
        monthly: [],
      },
    },
    dashboards: {
      cache_duration_minutes: 15,
      real_time_updates: false,
      default_date_range_days: 30,
    },
    exports: {
      max_records: 50000,
      retention_days: 30,
      allowed_formats: ['csv', 'excel', 'json'],
      auto_cleanup: true,
    },
    email_reports: {
      enabled: true,
      max_recipients: 20,
      templates: ['daily_summary', 'weekly_detailed', 'monthly_executive'],
      send_time_window: { start: '06:00', end: '22:00' },
    },
  };

  // Initialize analytics system
  async initializeAnalytics(tenantId: string): Promise<{
    success: boolean;
    created_views: string[];
    configured_dashboards: number;
    errors: string[];
  }> {
    try {
      const errors: string[] = [];
      
      // Create materialized views
      console.log('Creating materialized views...');
      const { created, errors: viewErrors } = await materializedViewService.createMaterializedViews();
      errors.push(...viewErrors);

      // Set up default dashboard configurations
      console.log('Setting up dashboard configurations...');
      const dashboardCount = await this.setupDefaultDashboards(tenantId);

      // Create analytics configuration
      await this.saveAnalyticsConfig(tenantId, this.DEFAULT_CONFIG);

      // Log initialization
      await this.logAnalyticsEvent(tenantId, 'system', 'analytics_initialized', {
        views_created: created.length,
        dashboards_configured: dashboardCount,
        errors_count: errors.length,
      });

      return {
        success: errors.length === 0,
        created_views: created,
        configured_dashboards: dashboardCount,
        errors,
      };
    } catch (error) {
      console.error('Error initializing analytics:', error);
      return {
        success: false,
        created_views: [],
        configured_dashboards: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  // Get comprehensive analytics overview
  async getAnalyticsOverview(tenantId: string, dateRange?: { start: string; end: string }): Promise<{
    summary: Record<string, any>;
    dashboards: Record<string, any>;
    recent_exports: any[];
    scheduled_reports: any[];
    system_health: Record<string, any>;
  }> {
    try {
      const defaultDateRange = dateRange || {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0],
      };

      // Get dashboard data
      const dashboards = await dashboardService.getDashboardData(tenantId, defaultDateRange);

      // Get recent exports
      const { data: recentExports } = await supabase
        .from('export_requests')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(5);

      // Get scheduled reports
      const { data: scheduledReports } = await supabase
        .from('email_reports')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('is_active', true);

      // Get system health
      const systemHealth = await this.getSystemHealth(tenantId);

      // Generate summary
      const summary = await this.generateAnalyticsSummary(tenantId, defaultDateRange);

      return {
        summary,
        dashboards,
        recent_exports: recentExports || [],
        scheduled_reports: scheduledReports || [],
        system_health: systemHealth,
      };
    } catch (error) {
      console.error('Error getting analytics overview:', error);
      throw new Error('Failed to get analytics overview');
    }
  }

  // Run analytics maintenance tasks
  async runMaintenanceTasks(): Promise<{
    views_refreshed: number;
    exports_cleaned: number;
    reports_sent: number;
    errors: string[];
  }> {
    const results = {
      views_refreshed: 0,
      exports_cleaned: 0,
      reports_sent: 0,
      errors: [] as string[],
    };

    try {
      // Refresh materialized views
      console.log('Refreshing materialized views...');
      const { refreshed, failed } = await materializedViewService.refreshAllViews();
      results.views_refreshed = refreshed.length;
      results.errors.push(...failed.map(f => `View refresh failed: ${f}`));

      // Clean up expired exports
      console.log('Cleaning up expired exports...');
      results.exports_cleaned = await exportService.cleanupExpiredExports();

      // Process scheduled email reports
      console.log('Processing scheduled reports...');
      const { sent, failed: reportsFailed } = await emailReportService.processScheduledReports();
      results.reports_sent = sent;
      if (reportsFailed > 0) {
        results.errors.push(`${reportsFailed} email reports failed to send`);
      }

      // Log maintenance completion
      await this.logAnalyticsEvent('system', 'system', 'maintenance_completed', {
        views_refreshed: results.views_refreshed,
        exports_cleaned: results.exports_cleaned,
        reports_sent: results.reports_sent,
        errors_count: results.errors.length,
      });

      console.log('Analytics maintenance completed:', results);
    } catch (error) {
      console.error('Error during maintenance tasks:', error);
      results.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return results;
  }

  // Get analytics metrics for monitoring
  async getAnalyticsMetrics(tenantId?: string): Promise<AnalyticsMetrics> {
    try {
      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      let viewRefreshQuery = supabase
        .from('view_refresh_logs')
        .select('*', { count: 'exact' })
        .gte('refreshed_at', last24Hours)
        .eq('status', 'success');

      let exportQuery = supabase
        .from('export_requests')
        .select('*', { count: 'exact' })
        .gte('created_at', last24Hours);

      let emailQuery = supabase
        .from('report_send_logs')
        .select('*', { count: 'exact' })
        .gte('sent_at', last24Hours)
        .eq('status', 'sent');

      if (tenantId) {
        exportQuery = exportQuery.eq('tenant_id', tenantId);
        emailQuery = emailQuery.eq('tenant_id', tenantId);
      }

      const [viewRefreshes, exports, emails] = await Promise.all([
        viewRefreshQuery,
        exportQuery,
        emailQuery,
      ]);

      // Count dashboard requests from audit logs
      let dashboardQuery = supabase
        .from('audit_logs')
        .select('*', { count: 'exact' })
        .gte('timestamp', last24Hours)
        .eq('event_type', 'dashboard_accessed');

      if (tenantId) {
        dashboardQuery = dashboardQuery.eq('tenant_id', tenantId);
      }

      const { count: dashboardRequests } = await dashboardQuery;

      return {
        views_refreshed: viewRefreshes.count || 0,
        dashboard_requests: dashboardRequests || 0,
        exports_generated: exports.count || 0,
        emails_sent: emails.count || 0,
        last_updated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error getting analytics metrics:', error);
      return {
        views_refreshed: 0,
        dashboard_requests: 0,
        exports_generated: 0,
        emails_sent: 0,
        last_updated: new Date().toISOString(),
      };
    }
  }

  // Get system health status
  private async getSystemHealth(tenantId: string): Promise<Record<string, any>> {
    try {
      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      // Check materialized view freshness
      const { data: viewStatus } = await supabase
        .from('materialized_views')
        .select('view_name, last_refreshed, row_count')
        .order('last_refreshed', { ascending: true });

      const staleViews = viewStatus?.filter(view => 
        new Date(view.last_refreshed) < new Date(Date.now() - 25 * 60 * 60 * 1000)
      ) || [];

      // Check recent errors
      const { data: recentErrors } = await supabase
        .from('view_refresh_logs')
        .select('*', { count: 'exact' })
        .gte('refreshed_at', last24Hours)
        .eq('status', 'error');

      const { data: exportErrors } = await supabase
        .from('export_requests')
        .select('*', { count: 'exact' })
        .eq('tenant_id', tenantId)
        .gte('created_at', last24Hours)
        .eq('status', 'failed');

      const { data: emailErrors } = await supabase
        .from('report_send_logs')
        .select('*', { count: 'exact' })
        .eq('tenant_id', tenantId)
        .gte('sent_at', last24Hours)
        .eq('status', 'failed');

      return {
        materialized_views: {
          total: viewStatus?.length || 0,
          stale: staleViews.length,
          last_refresh: viewStatus?.[viewStatus.length - 1]?.last_refreshed,
        },
        errors_24h: {
          view_refreshes: recentErrors?.count || 0,
          exports: exportErrors?.count || 0,
          email_reports: emailErrors?.count || 0,
        },
        overall_status: staleViews.length === 0 && 
          (recentErrors?.count || 0) === 0 && 
          (exportErrors?.count || 0) === 0 && 
          (emailErrors?.count || 0) === 0 ? 'healthy' : 'degraded',
      };
    } catch (error) {
      console.error('Error checking system health:', error);
      return {
        overall_status: 'error',
        error_message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Generate analytics summary
  private async generateAnalyticsSummary(tenantId: string, dateRange: { start: string; end: string }): Promise<Record<string, any>> {
    try {
      const kpis = await materializedViewService.getDashboardKPIs(tenantId);
      
      return {
        period: `${dateRange.start} to ${dateRange.end}`,
        total_deals: kpis.summary?.total_deals || 0,
        total_revenue: kpis.summary?.total_revenue || 0,
        avg_deal_value: kpis.summary?.avg_deal_value || 0,
        conversion_rate: kpis.summary?.conversion_rate || 0,
        active_agents: kpis.agents?.total_active || 0,
        top_performer: kpis.agents?.top_performers?.[0]?.agent_name || 'N/A',
        revenue_change: kpis.revenue?.change || 0,
        deals_change: kpis.pipeline?.change || 0,
        last_calculated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error generating analytics summary:', error);
      return {
        error: 'Failed to generate summary',
        last_calculated: new Date().toISOString(),
      };
    }
  }

  // Setup default dashboards for new tenant
  private async setupDefaultDashboards(tenantId: string): Promise<number> {
    const defaultDashboards = [
      {
        tenant_id: tenantId,
        dashboard_name: 'Executive Overview',
        dashboard_type: 'executive',
        layout: {
          sections: [
            { title: 'Key Metrics', type: 'metrics', position: { x: 0, y: 0, w: 12, h: 4 } },
            { title: 'Revenue Trend', type: 'chart', position: { x: 0, y: 4, w: 6, h: 6 } },
            { title: 'Pipeline Funnel', type: 'chart', position: { x: 6, y: 4, w: 6, h: 6 } },
            { title: 'Agent Leaderboard', type: 'table', position: { x: 0, y: 10, w: 12, h: 6 } },
          ],
        },
        is_default: true,
        created_at: new Date().toISOString(),
      },
      {
        tenant_id: tenantId,
        dashboard_name: 'Sales Performance',
        dashboard_type: 'sales',
        layout: {
          sections: [
            { title: 'Pipeline Metrics', type: 'metrics', position: { x: 0, y: 0, w: 12, h: 4 } },
            { title: 'Conversion Funnel', type: 'chart', position: { x: 0, y: 4, w: 8, h: 6 } },
            { title: 'Lead Sources', type: 'chart', position: { x: 8, y: 4, w: 4, h: 6 } },
            { title: 'Time to Close', type: 'chart', position: { x: 0, y: 10, w: 12, h: 6 } },
          ],
        },
        is_default: true,
        created_at: new Date().toISOString(),
      },
      {
        tenant_id: tenantId,
        dashboard_name: 'Agent Analytics',
        dashboard_type: 'agents',
        layout: {
          sections: [
            { title: 'Agent Overview', type: 'metrics', position: { x: 0, y: 0, w: 12, h: 4 } },
            { title: 'Performance Trends', type: 'chart', position: { x: 0, y: 4, w: 8, h: 6 } },
            { title: 'Top Performers', type: 'table', position: { x: 8, y: 4, w: 4, h: 6 } },
            { title: 'Activity Heatmap', type: 'chart', position: { x: 0, y: 10, w: 12, h: 6 } },
          ],
        },
        is_default: true,
        created_at: new Date().toISOString(),
      },
    ];

    try {
      const { error } = await supabase
        .from('dashboard_configurations')
        .insert(defaultDashboards);

      if (error) throw error;
      return defaultDashboards.length;
    } catch (error) {
      console.error('Error setting up default dashboards:', error);
      return 0;
    }
  }

  // Save analytics configuration
  private async saveAnalyticsConfig(tenantId: string, config: AnalyticsConfig): Promise<void> {
    try {
      await supabase
        .from('analytics_configurations')
        .upsert({
          tenant_id: tenantId,
          configuration: config,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'tenant_id',
        });
    } catch (error) {
      console.error('Error saving analytics config:', error);
    }
  }

  // Log analytics events
  private async logAnalyticsEvent(
    tenantId: string,
    userId: string,
    eventType: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      await supabase
        .from('analytics_audit_logs')
        .insert({
          tenant_id: tenantId,
          user_id: userId,
          event_type: eventType,
          event_metadata: metadata || {},
          created_at: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging analytics event:', error);
    }
  }

  // Quick actions for common analytics tasks
  async quickRefreshDashboard(tenantId: string): Promise<boolean> {
    try {
      await materializedViewService.refreshAllViews();
      await this.logAnalyticsEvent(tenantId, 'system', 'dashboard_refresh', {
        trigger: 'manual',
      });
      return true;
    } catch (error) {
      console.error('Error refreshing dashboard:', error);
      return false;
    }
  }

  async generateQuickExport(
    tenantId: string,
    dataSource: string,
    format: 'csv' | 'excel',
    userId: string
  ): Promise<string | null> {
    try {
      const dateRange = {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0],
      };

      const exportRequest = await exportService.requestExport({
        tenant_id: tenantId,
        export_type: format,
        data_source: dataSource,
        date_range: dateRange,
        requested_by: userId,
      });

      return exportRequest.id;
    } catch (error) {
      console.error('Error generating quick export:', error);
      return null;
    }
  }

  async createQuickReport(
    tenantId: string,
    reportType: 'daily' | 'weekly' | 'monthly',
    recipients: string[],
    userId: string
  ): Promise<string | null> {
    try {
      const templateMap = {
        daily: 'daily_summary',
        weekly: 'weekly_detailed',
        monthly: 'monthly_executive',
      };

      const report = await emailReportService.createEmailReport({
        tenant_id: tenantId,
        report_name: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Performance Report`,
        report_type: reportType,
        recipients,
        template_id: templateMap[reportType],
        dashboard_config: { sections: [] },
        schedule: {
          frequency: reportType,
          time: '08:00',
          timezone: 'America/New_York',
        },
        is_active: true,
        created_by: userId,
        created_at: new Date().toISOString(),
      });

      return report.id;
    } catch (error) {
      console.error('Error creating quick report:', error);
      return null;
    }
  }
}

export const analyticsService = new AnalyticsService();

// Export individual services for direct access
export {
  materializedViewService,
  dashboardService,
  exportService,
  emailReportService,
};
