import { supabase } from '@/integrations/supabase/client';

export interface MaterializedView {
  view_name: string;
  base_tables: string[];
  refresh_interval: 'hourly' | 'daily' | 'weekly' | 'monthly';
  last_refreshed: string;
  row_count: number;
  created_at: string;
}

export interface KPIMetric {
  metric_name: string;
  metric_value: number;
  metric_type: 'count' | 'sum' | 'average' | 'percentage' | 'currency';
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  date: string;
  tenant_id: string;
  metadata?: Record<string, any>;
}

class MaterializedViewService {
  // Core materialized view SQL definitions
  private readonly VIEW_DEFINITIONS = {
    daily_pipeline_metrics: `
      CREATE MATERIALIZED VIEW daily_pipeline_metrics AS
      SELECT 
        d.tenant_id,
        DATE(d.created_at) as metric_date,
        COUNT(*) as total_deals,
        COUNT(*) FILTER (WHERE d.status = 'lead') as new_leads,
        COUNT(*) FILTER (WHERE d.status = 'qualified') as qualified_deals,
        COUNT(*) FILTER (WHERE d.status = 'under_contract') as under_contract,
        COUNT(*) FILTER (WHERE d.status = 'closed_won') as closed_won,
        COUNT(*) FILTER (WHERE d.status = 'closed_lost') as closed_lost,
        AVG(d.deal_value) as avg_deal_value,
        SUM(d.deal_value) FILTER (WHERE d.status = 'closed_won') as total_revenue,
        AVG(EXTRACT(EPOCH FROM (d.close_date - d.created_at))/86400) 
          FILTER (WHERE d.status = 'closed_won') as avg_days_to_close
      FROM deals d
      WHERE d.created_at >= CURRENT_DATE - INTERVAL '90 days'
      GROUP BY d.tenant_id, DATE(d.created_at);
    `,

    weekly_conversion_metrics: `
      CREATE MATERIALIZED VIEW weekly_conversion_metrics AS
      SELECT 
        d.tenant_id,
        DATE_TRUNC('week', d.created_at) as week_start,
        COUNT(*) as total_leads,
        COUNT(*) FILTER (WHERE d.status IN ('qualified', 'under_contract', 'closed_won')) as converted_leads,
        ROUND(
          COUNT(*) FILTER (WHERE d.status IN ('qualified', 'under_contract', 'closed_won'))::numeric 
          / NULLIF(COUNT(*), 0) * 100, 2
        ) as conversion_rate,
        COUNT(*) FILTER (WHERE d.status = 'closed_won') as closed_deals,
        ROUND(
          COUNT(*) FILTER (WHERE d.status = 'closed_won')::numeric 
          / NULLIF(COUNT(*), 0) * 100, 2
        ) as close_rate,
        AVG(d.deal_value) FILTER (WHERE d.status = 'closed_won') as avg_closed_value,
        SUM(d.deal_value) FILTER (WHERE d.status = 'closed_won') as weekly_revenue
      FROM deals d
      WHERE d.created_at >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY d.tenant_id, DATE_TRUNC('week', d.created_at);
    `,

    monthly_agent_performance: `
      CREATE MATERIALIZED VIEW monthly_agent_performance AS
      SELECT 
        d.tenant_id,
        d.assigned_agent_id,
        u.full_name as agent_name,
        DATE_TRUNC('month', d.created_at) as month_start,
        COUNT(*) as total_deals,
        COUNT(*) FILTER (WHERE d.status = 'closed_won') as deals_closed,
        SUM(d.deal_value) FILTER (WHERE d.status = 'closed_won') as total_commission_value,
        AVG(d.deal_value) FILTER (WHERE d.status = 'closed_won') as avg_deal_size,
        ROUND(
          COUNT(*) FILTER (WHERE d.status = 'closed_won')::numeric 
          / NULLIF(COUNT(*), 0) * 100, 2
        ) as close_rate,
        AVG(EXTRACT(EPOCH FROM (d.close_date - d.created_at))/86400) 
          FILTER (WHERE d.status = 'closed_won') as avg_days_to_close,
        COUNT(DISTINCT d.client_id) as unique_clients_served
      FROM deals d
      JOIN users u ON d.assigned_agent_id = u.id
      WHERE d.created_at >= CURRENT_DATE - INTERVAL '24 months'
      GROUP BY d.tenant_id, d.assigned_agent_id, u.full_name, DATE_TRUNC('month', d.created_at);
    `,

    daily_lead_sources: `
      CREATE MATERIALIZED VIEW daily_lead_sources AS
      SELECT 
        l.tenant_id,
        DATE(l.created_at) as metric_date,
        l.source,
        COUNT(*) as lead_count,
        COUNT(*) FILTER (WHERE l.status = 'qualified') as qualified_leads,
        ROUND(
          COUNT(*) FILTER (WHERE l.status = 'qualified')::numeric 
          / NULLIF(COUNT(*), 0) * 100, 2
        ) as qualification_rate,
        COUNT(d.id) as converted_to_deals,
        ROUND(
          COUNT(d.id)::numeric / NULLIF(COUNT(*), 0) * 100, 2
        ) as deal_conversion_rate,
        AVG(d.deal_value) FILTER (WHERE d.status = 'closed_won') as avg_deal_value
      FROM leads l
      LEFT JOIN deals d ON l.id = d.lead_id
      WHERE l.created_at >= CURRENT_DATE - INTERVAL '90 days'
      GROUP BY l.tenant_id, DATE(l.created_at), l.source;
    `,

    weekly_property_metrics: `
      CREATE MATERIALIZED VIEW weekly_property_metrics AS
      SELECT 
        p.tenant_id,
        DATE_TRUNC('week', p.created_at) as week_start,
        p.type as property_type,
        COUNT(*) as properties_listed,
        COUNT(*) FILTER (WHERE p.status = 'sold') as properties_sold,
        COUNT(*) FILTER (WHERE p.status = 'under_contract') as under_contract,
        AVG(p.price_list) as avg_list_price,
        AVG(p.price_sold) FILTER (WHERE p.status = 'sold') as avg_sold_price,
        AVG(EXTRACT(EPOCH FROM (p.sold_date - p.created_at))/86400) 
          FILTER (WHERE p.status = 'sold') as avg_days_on_market,
        ROUND(
          AVG(p.price_sold / NULLIF(p.price_list, 0)) 
          FILTER (WHERE p.status = 'sold') * 100, 2
        ) as avg_sale_to_list_ratio
      FROM properties p
      WHERE p.created_at >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY p.tenant_id, DATE_TRUNC('week', p.created_at), p.type;
    `,

    monthly_revenue_metrics: `
      CREATE MATERIALIZED VIEW monthly_revenue_metrics AS
      SELECT 
        p.tenant_id,
        DATE_TRUNC('month', p.created_at) as month_start,
        COUNT(*) as total_transactions,
        SUM(p.amount) as total_revenue,
        AVG(p.amount) as avg_transaction_value,
        SUM(p.amount) FILTER (WHERE p.type = 'commission') as commission_revenue,
        SUM(p.amount) FILTER (WHERE p.type = 'referral_fee') as referral_revenue,
        SUM(p.amount) FILTER (WHERE p.type = 'closing_fee') as closing_fee_revenue,
        COUNT(DISTINCT p.deal_id) as unique_deals,
        COUNT(DISTINCT p.client_id) as unique_clients
      FROM payments p
      WHERE p.status = 'succeeded' 
        AND p.created_at >= CURRENT_DATE - INTERVAL '24 months'
      GROUP BY p.tenant_id, DATE_TRUNC('month', p.created_at);
    `,
  };

  // Create materialized views
  async createMaterializedViews(): Promise<{ created: string[]; errors: string[] }> {
    const created: string[] = [];
    const errors: string[] = [];

    for (const [viewName, sql] of Object.entries(this.VIEW_DEFINITIONS)) {
      try {
        // Drop existing view if it exists
        await supabase.rpc('execute_sql', {
          sql: `DROP MATERIALIZED VIEW IF EXISTS ${viewName};`,
        });

        // Create new view
        const { error } = await supabase.rpc('execute_sql', { sql });
        
        if (error) throw error;

        // Create indexes for better performance
        await this.createViewIndexes(viewName);

        // Register view in our tracking table
        await supabase
          .from('materialized_views')
          .upsert({
            view_name: viewName,
            base_tables: this.getBaseTables(sql),
            refresh_interval: this.getRefreshInterval(viewName),
            last_refreshed: new Date().toISOString(),
            row_count: 0,
            created_at: new Date().toISOString(),
          }, {
            onConflict: 'view_name',
          });

        created.push(viewName);
      } catch (error) {
        console.error(`Error creating view ${viewName}:`, error);
        errors.push(`${viewName}: ${error}`);
      }
    }

    return { created, errors };
  }

  // Refresh materialized views
  async refreshMaterializedView(viewName: string): Promise<boolean> {
    try {
      const startTime = Date.now();

      // Refresh the view
      const { error } = await supabase.rpc('execute_sql', {
        sql: `REFRESH MATERIALIZED VIEW ${viewName};`,
      });

      if (error) throw error;

      // Get row count
      const { data: countData, error: countError } = await supabase.rpc('execute_sql', {
        sql: `SELECT COUNT(*) as count FROM ${viewName};`,
      });

      const rowCount = countError ? 0 : parseInt(countData?.[0]?.count || '0');
      const refreshTime = Date.now() - startTime;

      // Update tracking information
      await supabase
        .from('materialized_views')
        .update({
          last_refreshed: new Date().toISOString(),
          row_count: rowCount,
          refresh_duration_ms: refreshTime,
          updated_at: new Date().toISOString(),
        })
        .eq('view_name', viewName);

      // Log refresh activity
      await supabase
        .from('view_refresh_logs')
        .insert({
          view_name: viewName,
          refresh_duration_ms: refreshTime,
          row_count: rowCount,
          status: 'success',
          refreshed_at: new Date().toISOString(),
        });

      return true;
    } catch (error) {
      console.error(`Error refreshing view ${viewName}:`, error);
      
      // Log error
      await supabase
        .from('view_refresh_logs')
        .insert({
          view_name: viewName,
          status: 'error',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          refreshed_at: new Date().toISOString(),
        });

      return false;
    }
  }

  // Refresh all materialized views
  async refreshAllViews(): Promise<{ refreshed: string[]; failed: string[] }> {
    const { data: views, error } = await supabase
      .from('materialized_views')
      .select('view_name, refresh_interval, last_refreshed')
      .order('view_name');

    if (error || !views) {
      return { refreshed: [], failed: ['Failed to get view list'] };
    }

    const refreshed: string[] = [];
    const failed: string[] = [];

    for (const view of views) {
      // Check if refresh is needed based on interval
      if (this.shouldRefreshView(view.last_refreshed, view.refresh_interval)) {
        const success = await this.refreshMaterializedView(view.view_name);
        if (success) {
          refreshed.push(view.view_name);
        } else {
          failed.push(view.view_name);
        }
      }
    }

    return { refreshed, failed };
  }

  // Schedule automatic refresh (to be called by cron job)
  async scheduleRefresh(): Promise<void> {
    try {
      const result = await this.refreshAllViews();
      
      // Log scheduled refresh results
      await supabase
        .from('scheduled_refresh_logs')
        .insert({
          refresh_type: 'scheduled',
          views_refreshed: result.refreshed,
          views_failed: result.failed,
          executed_at: new Date().toISOString(),
        });

      console.log('Scheduled refresh completed:', result);
    } catch (error) {
      console.error('Scheduled refresh failed:', error);
      
      await supabase
        .from('scheduled_refresh_logs')
        .insert({
          refresh_type: 'scheduled',
          views_refreshed: [],
          views_failed: ['all'],
          error_message: error instanceof Error ? error.message : 'Unknown error',
          executed_at: new Date().toISOString(),
        });
    }
  }

  // Get KPI data from materialized views
  async getKPIData(
    tenantId: string,
    kpiType: 'pipeline' | 'conversion' | 'agent_performance' | 'lead_sources' | 'properties' | 'revenue',
    dateRange: { start: string; end: string },
    period: 'daily' | 'weekly' | 'monthly' = 'daily'
  ): Promise<any[]> {
    try {
      const viewName = this.getViewName(kpiType, period);
      
      let query = supabase
        .from(viewName)
        .select('*')
        .eq('tenant_id', tenantId);

      // Apply date range based on view type
      const dateColumn = this.getDateColumn(viewName);
      query = query
        .gte(dateColumn, dateRange.start)
        .lte(dateColumn, dateRange.end)
        .order(dateColumn, { ascending: true });

      const { data, error } = await query;
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error(`Error getting KPI data for ${kpiType}:`, error);
      return [];
    }
  }

  // Get aggregated KPIs for dashboard
  async getDashboardKPIs(tenantId: string): Promise<Record<string, any>> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const lastMonth = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Get current period data
      const [pipelineData, revenueData, agentData] = await Promise.all([
        this.getKPIData(tenantId, 'pipeline', { start: thirtyDaysAgo, end: today }, 'daily'),
        this.getKPIData(tenantId, 'revenue', { start: thirtyDaysAgo, end: today }, 'monthly'),
        this.getKPIData(tenantId, 'agent_performance', { start: thirtyDaysAgo, end: today }, 'monthly'),
      ]);

      // Get previous period for comparison
      const [prevPipelineData, prevRevenueData] = await Promise.all([
        this.getKPIData(tenantId, 'pipeline', { start: lastMonth, end: thirtyDaysAgo }, 'daily'),
        this.getKPIData(tenantId, 'revenue', { start: lastMonth, end: thirtyDaysAgo }, 'monthly'),
      ]);

      // Calculate aggregated metrics
      const currentPipeline = this.aggregatePipelineData(pipelineData);
      const previousPipeline = this.aggregatePipelineData(prevPipelineData);
      const currentRevenue = this.aggregateRevenueData(revenueData);
      const previousRevenue = this.aggregateRevenueData(prevRevenueData);
      const topAgents = this.getTopAgents(agentData);

      return {
        pipeline: {
          current: currentPipeline,
          previous: previousPipeline,
          change: this.calculateChange(currentPipeline.total_deals, previousPipeline.total_deals),
        },
        revenue: {
          current: currentRevenue,
          previous: previousRevenue,
          change: this.calculateChange(currentRevenue.total_revenue, previousRevenue.total_revenue),
        },
        agents: {
          top_performers: topAgents,
          total_active: agentData.length,
        },
        summary: {
          total_deals: currentPipeline.total_deals,
          total_revenue: currentRevenue.total_revenue,
          avg_deal_value: currentPipeline.avg_deal_value,
          conversion_rate: currentPipeline.conversion_rate,
          last_updated: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Error getting dashboard KPIs:', error);
      return {};
    }
  }

  // Utility methods
  private async createViewIndexes(viewName: string): Promise<void> {
    const indexes = {
      daily_pipeline_metrics: [
        'CREATE INDEX IF NOT EXISTS idx_daily_pipeline_tenant_date ON daily_pipeline_metrics(tenant_id, metric_date);',
      ],
      weekly_conversion_metrics: [
        'CREATE INDEX IF NOT EXISTS idx_weekly_conversion_tenant_week ON weekly_conversion_metrics(tenant_id, week_start);',
      ],
      monthly_agent_performance: [
        'CREATE INDEX IF NOT EXISTS idx_monthly_agent_tenant_month ON monthly_agent_performance(tenant_id, month_start);',
        'CREATE INDEX IF NOT EXISTS idx_monthly_agent_performance ON monthly_agent_performance(tenant_id, assigned_agent_id);',
      ],
      daily_lead_sources: [
        'CREATE INDEX IF NOT EXISTS idx_daily_leads_tenant_date ON daily_lead_sources(tenant_id, metric_date);',
      ],
      weekly_property_metrics: [
        'CREATE INDEX IF NOT EXISTS idx_weekly_property_tenant_week ON weekly_property_metrics(tenant_id, week_start);',
      ],
      monthly_revenue_metrics: [
        'CREATE INDEX IF NOT EXISTS idx_monthly_revenue_tenant_month ON monthly_revenue_metrics(tenant_id, month_start);',
      ],
    };

    const viewIndexes = indexes[viewName as keyof typeof indexes] || [];
    
    for (const indexSql of viewIndexes) {
      try {
        await supabase.rpc('execute_sql', { sql: indexSql });
      } catch (error) {
        console.warn(`Warning: Could not create index for ${viewName}:`, error);
      }
    }
  }

  private getBaseTables(sql: string): string[] {
    const matches = sql.match(/FROM\s+(\w+)|JOIN\s+(\w+)/gi);
    return matches ? matches.map(match => match.replace(/FROM\s+|JOIN\s+/i, '')) : [];
  }

  private getRefreshInterval(viewName: string): 'hourly' | 'daily' | 'weekly' | 'monthly' {
    if (viewName.includes('daily')) return 'hourly';
    if (viewName.includes('weekly')) return 'daily';
    if (viewName.includes('monthly')) return 'weekly';
    return 'daily';
  }

  private shouldRefreshView(lastRefreshed: string, interval: string): boolean {
    const lastRefreshDate = new Date(lastRefreshed);
    const now = new Date();
    const diffHours = (now.getTime() - lastRefreshDate.getTime()) / (1000 * 60 * 60);

    switch (interval) {
      case 'hourly': return diffHours >= 1;
      case 'daily': return diffHours >= 24;
      case 'weekly': return diffHours >= 168; // 7 days
      case 'monthly': return diffHours >= 720; // 30 days
      default: return true;
    }
  }

  private getViewName(kpiType: string, period: string): string {
    const viewMap = {
      pipeline: 'daily_pipeline_metrics',
      conversion: 'weekly_conversion_metrics',
      agent_performance: 'monthly_agent_performance',
      lead_sources: 'daily_lead_sources',
      properties: 'weekly_property_metrics',
      revenue: 'monthly_revenue_metrics',
    };
    
    return viewMap[kpiType as keyof typeof viewMap] || 'daily_pipeline_metrics';
  }

  private getDateColumn(viewName: string): string {
    if (viewName.includes('daily')) return 'metric_date';
    if (viewName.includes('weekly')) return 'week_start';
    if (viewName.includes('monthly')) return 'month_start';
    return 'created_at';
  }

  private aggregatePipelineData(data: any[]): any {
    return data.reduce((acc, row) => ({
      total_deals: acc.total_deals + (row.total_deals || 0),
      new_leads: acc.new_leads + (row.new_leads || 0),
      closed_won: acc.closed_won + (row.closed_won || 0),
      closed_lost: acc.closed_lost + (row.closed_lost || 0),
      total_revenue: acc.total_revenue + (row.total_revenue || 0),
      avg_deal_value: (acc.avg_deal_value + (row.avg_deal_value || 0)) / 2,
      conversion_rate: data.length > 0 ? (acc.closed_won / acc.total_deals) * 100 : 0,
    }), { total_deals: 0, new_leads: 0, closed_won: 0, closed_lost: 0, total_revenue: 0, avg_deal_value: 0, conversion_rate: 0 });
  }

  private aggregateRevenueData(data: any[]): any {
    return data.reduce((acc, row) => ({
      total_revenue: acc.total_revenue + (row.total_revenue || 0),
      commission_revenue: acc.commission_revenue + (row.commission_revenue || 0),
      total_transactions: acc.total_transactions + (row.total_transactions || 0),
      avg_transaction_value: (acc.avg_transaction_value + (row.avg_transaction_value || 0)) / 2,
    }), { total_revenue: 0, commission_revenue: 0, total_transactions: 0, avg_transaction_value: 0 });
  }

  private getTopAgents(data: any[]): any[] {
    return data
      .sort((a, b) => (b.total_commission_value || 0) - (a.total_commission_value || 0))
      .slice(0, 5)
      .map(agent => ({
        agent_name: agent.agent_name,
        total_commission: agent.total_commission_value || 0,
        deals_closed: agent.deals_closed || 0,
        close_rate: agent.close_rate || 0,
      }));
  }

  private calculateChange(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }
}

export const materializedViewService = new MaterializedViewService();
