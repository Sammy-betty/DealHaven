import { supabase } from '@/integrations/supabase/client';
import { materializedViewService } from './materialized-views';

export interface DashboardWidget {
  id: string;
  title: string;
  type: 'metric' | 'chart' | 'table' | 'list';
  data_source: string;
  configuration: Record<string, any>;
  position: { x: number; y: number; width: number; height: number };
  refresh_interval: number; // in minutes
  last_updated: string;
}

export interface MetricCard {
  title: string;
  value: number | string;
  change: number;
  change_type: 'increase' | 'decrease' | 'neutral';
  format: 'number' | 'currency' | 'percentage' | 'duration';
  subtitle?: string;
  target?: number;
  icon?: string;
}

export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string;
    type?: 'line' | 'bar' | 'pie' | 'doughnut';
  }>;
}

export interface TableData {
  headers: string[];
  rows: Array<Record<string, any>>;
  sortable: boolean;
  pagination?: {
    page: number;
    total_pages: number;
    total_records: number;
  };
}

class DashboardService {
  // Get complete dashboard data
  async getDashboardData(tenantId: string, dateRange?: { start: string; end: string }): Promise<{
    metrics: Record<string, MetricCard>;
    charts: Record<string, ChartData>;
    tables: Record<string, TableData>;
    lastUpdated: string;
  }> {
    try {
      const defaultDateRange = dateRange || {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0],
      };

      // Get all dashboard components in parallel
      const [metrics, charts, tables] = await Promise.all([
        this.getMetricCards(tenantId, defaultDateRange),
        this.getChartData(tenantId, defaultDateRange),
        this.getTableData(tenantId, defaultDateRange),
      ]);

      return {
        metrics,
        charts,
        tables,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error getting dashboard data:', error);
      throw new Error('Failed to load dashboard data');
    }
  }

  // Pipeline Overview Dashboard
  async getPipelineDashboard(tenantId: string, dateRange: { start: string; end: string }) {
    const pipelineData = await materializedViewService.getKPIData(
      tenantId, 'pipeline', dateRange, 'daily'
    );

    const totalDeals = pipelineData.reduce((sum, day) => sum + (day.total_deals || 0), 0);
    const totalRevenue = pipelineData.reduce((sum, day) => sum + (day.total_revenue || 0), 0);
    const avgDealValue = totalDeals > 0 ? totalRevenue / totalDeals : 0;
    const closedWon = pipelineData.reduce((sum, day) => sum + (day.closed_won || 0), 0);
    const conversionRate = totalDeals > 0 ? (closedWon / totalDeals) * 100 : 0;

    return {
      summary: {
        total_deals: totalDeals,
        total_revenue: totalRevenue,
        avg_deal_value: avgDealValue,
        conversion_rate: conversionRate,
      },
      timeline: pipelineData.map(day => ({
        date: day.metric_date,
        new_leads: day.new_leads || 0,
        qualified: day.qualified_deals || 0,
        under_contract: day.under_contract || 0,
        closed: day.closed_won || 0,
        revenue: day.total_revenue || 0,
      })),
      funnel: [
        { stage: 'Leads', count: pipelineData.reduce((sum, day) => sum + (day.new_leads || 0), 0) },
        { stage: 'Qualified', count: pipelineData.reduce((sum, day) => sum + (day.qualified_deals || 0), 0) },
        { stage: 'Under Contract', count: pipelineData.reduce((sum, day) => sum + (day.under_contract || 0), 0) },
        { stage: 'Closed Won', count: closedWon },
      ],
    };
  }

  // Agent Performance Dashboard
  async getAgentPerformanceDashboard(tenantId: string, dateRange: { start: string; end: string }) {
    const agentData = await materializedViewService.getKPIData(
      tenantId, 'agent_performance', dateRange, 'monthly'
    );

    const leaderboard = agentData
      .reduce((agents: any[], record) => {
        const existing = agents.find(a => a.agent_id === record.assigned_agent_id);
        if (existing) {
          existing.total_deals += record.total_deals || 0;
          existing.deals_closed += record.deals_closed || 0;
          existing.total_commission += record.total_commission_value || 0;
        } else {
          agents.push({
            agent_id: record.assigned_agent_id,
            agent_name: record.agent_name,
            total_deals: record.total_deals || 0,
            deals_closed: record.deals_closed || 0,
            total_commission: record.total_commission_value || 0,
            close_rate: record.close_rate || 0,
            avg_days_to_close: record.avg_days_to_close || 0,
          });
        }
        return agents;
      }, [])
      .sort((a, b) => b.total_commission - a.total_commission);

    const performance_metrics = {
      top_performer: leaderboard[0] || null,
      avg_close_rate: leaderboard.reduce((sum, agent) => sum + agent.close_rate, 0) / leaderboard.length,
      total_agents: leaderboard.length,
      total_commission: leaderboard.reduce((sum, agent) => sum + agent.total_commission, 0),
    };

    return {
      leaderboard: leaderboard.slice(0, 10),
      performance_metrics,
      monthly_trends: agentData.map(record => ({
        month: record.month_start,
        agent_name: record.agent_name,
        deals_closed: record.deals_closed || 0,
        commission: record.total_commission_value || 0,
      })),
    };
  }

  // Revenue Dashboard
  async getRevenueDashboard(tenantId: string, dateRange: { start: string; end: string }) {
    const revenueData = await materializedViewService.getKPIData(
      tenantId, 'revenue', dateRange, 'monthly'
    );

    const totalRevenue = revenueData.reduce((sum, month) => sum + (month.total_revenue || 0), 0);
    const commissionRevenue = revenueData.reduce((sum, month) => sum + (month.commission_revenue || 0), 0);
    const avgMonthlyRevenue = revenueData.length > 0 ? totalRevenue / revenueData.length : 0;

    const revenueBySource = revenueData.reduce((sources: any, month) => ({
      commission: sources.commission + (month.commission_revenue || 0),
      referral: sources.referral + (month.referral_revenue || 0),
      closing_fees: sources.closing_fees + (month.closing_fee_revenue || 0),
    }), { commission: 0, referral: 0, closing_fees: 0 });

    return {
      summary: {
        total_revenue: totalRevenue,
        commission_revenue: commissionRevenue,
        avg_monthly_revenue: avgMonthlyRevenue,
        revenue_growth: this.calculateGrowthRate(revenueData.map(r => r.total_revenue || 0)),
      },
      monthly_trends: revenueData.map(month => ({
        month: month.month_start,
        total_revenue: month.total_revenue || 0,
        commission_revenue: month.commission_revenue || 0,
        transactions: month.total_transactions || 0,
      })),
      revenue_by_source: revenueBySource,
    };
  }

  // Conversion Analytics Dashboard
  async getConversionDashboard(tenantId: string, dateRange: { start: string; end: string }) {
    const [conversionData, leadSourceData] = await Promise.all([
      materializedViewService.getKPIData(tenantId, 'conversion', dateRange, 'weekly'),
      materializedViewService.getKPIData(tenantId, 'lead_sources', dateRange, 'daily'),
    ]);

    const avgConversionRate = conversionData.length > 0
      ? conversionData.reduce((sum, week) => sum + (week.conversion_rate || 0), 0) / conversionData.length
      : 0;

    const avgCloseRate = conversionData.length > 0
      ? conversionData.reduce((sum, week) => sum + (week.close_rate || 0), 0) / conversionData.length
      : 0;

    const leadSourcePerformance = leadSourceData
      .reduce((sources: any[], record) => {
        const existing = sources.find(s => s.source === record.source);
        if (existing) {
          existing.lead_count += record.lead_count || 0;
          existing.qualified_leads += record.qualified_leads || 0;
          existing.converted_deals += record.converted_to_deals || 0;
        } else {
          sources.push({
            source: record.source,
            lead_count: record.lead_count || 0,
            qualified_leads: record.qualified_leads || 0,
            converted_deals: record.converted_to_deals || 0,
            avg_deal_value: record.avg_deal_value || 0,
          });
        }
        return sources;
      }, [])
      .map(source => ({
        ...source,
        qualification_rate: source.lead_count > 0 ? (source.qualified_leads / source.lead_count) * 100 : 0,
        conversion_rate: source.lead_count > 0 ? (source.converted_deals / source.lead_count) * 100 : 0,
      }))
      .sort((a, b) => b.conversion_rate - a.conversion_rate);

    return {
      summary: {
        avg_conversion_rate: avgConversionRate,
        avg_close_rate: avgCloseRate,
        best_lead_source: leadSourcePerformance[0]?.source || 'N/A',
        total_lead_sources: leadSourcePerformance.length,
      },
      conversion_trends: conversionData.map(week => ({
        week: week.week_start,
        conversion_rate: week.conversion_rate || 0,
        close_rate: week.close_rate || 0,
        leads: week.total_leads || 0,
      })),
      lead_source_performance: leadSourcePerformance.slice(0, 10),
    };
  }

  // Time to Close Analytics
  async getTimeToCloseDashboard(tenantId: string, dateRange: { start: string; end: string }) {
    const pipelineData = await materializedViewService.getKPIData(
      tenantId, 'pipeline', dateRange, 'daily'
    );

    const timeToCloseData = pipelineData
      .filter(day => day.avg_days_to_close > 0)
      .map(day => ({
        date: day.metric_date,
        avg_days: day.avg_days_to_close,
        deals_closed: day.closed_won || 0,
      }));

    const overallAvgDays = timeToCloseData.length > 0
      ? timeToCloseData.reduce((sum, day) => sum + day.avg_days, 0) / timeToCloseData.length
      : 0;

    // Calculate trends
    const trend = this.calculateTrend(timeToCloseData.map(d => d.avg_days));

    return {
      summary: {
        avg_days_to_close: Math.round(overallAvgDays),
        trend: trend > 0 ? 'increasing' : trend < 0 ? 'decreasing' : 'stable',
        fastest_close: Math.min(...timeToCloseData.map(d => d.avg_days)),
        slowest_close: Math.max(...timeToCloseData.map(d => d.avg_days)),
      },
      timeline: timeToCloseData,
      distribution: this.calculateTimeDistribution(timeToCloseData.map(d => d.avg_days)),
    };
  }

  // Get metric cards for dashboard
  private async getMetricCards(tenantId: string, dateRange: { start: string; end: string }): Promise<Record<string, MetricCard>> {
    const kpis = await materializedViewService.getDashboardKPIs(tenantId);

    return {
      total_deals: {
        title: 'Total Deals',
        value: kpis.summary?.total_deals || 0,
        change: kpis.pipeline?.change || 0,
        change_type: (kpis.pipeline?.change || 0) >= 0 ? 'increase' : 'decrease',
        format: 'number',
        icon: 'deals',
      },
      total_revenue: {
        title: 'Total Revenue',
        value: kpis.summary?.total_revenue || 0,
        change: kpis.revenue?.change || 0,
        change_type: (kpis.revenue?.change || 0) >= 0 ? 'increase' : 'decrease',
        format: 'currency',
        icon: 'revenue',
      },
      avg_deal_value: {
        title: 'Avg Deal Value',
        value: kpis.summary?.avg_deal_value || 0,
        change: 0, // Would need previous period calculation
        change_type: 'neutral',
        format: 'currency',
        icon: 'deal-value',
      },
      conversion_rate: {
        title: 'Conversion Rate',
        value: kpis.summary?.conversion_rate || 0,
        change: 0,
        change_type: 'neutral',
        format: 'percentage',
        icon: 'conversion',
      },
      active_agents: {
        title: 'Active Agents',
        value: kpis.agents?.total_active || 0,
        change: 0,
        change_type: 'neutral',
        format: 'number',
        icon: 'agents',
      },
    };
  }

  // Get chart data for dashboard
  private async getChartData(tenantId: string, dateRange: { start: string; end: string }): Promise<Record<string, ChartData>> {
    const [pipelineData, revenueData, leadSourceData] = await Promise.all([
      materializedViewService.getKPIData(tenantId, 'pipeline', dateRange, 'daily'),
      materializedViewService.getKPIData(tenantId, 'revenue', dateRange, 'monthly'),
      materializedViewService.getKPIData(tenantId, 'lead_sources', dateRange, 'daily'),
    ]);

    return {
      pipeline_funnel: {
        labels: ['Leads', 'Qualified', 'Under Contract', 'Closed Won'],
        datasets: [{
          label: 'Pipeline Funnel',
          data: [
            pipelineData.reduce((sum, day) => sum + (day.new_leads || 0), 0),
            pipelineData.reduce((sum, day) => sum + (day.qualified_deals || 0), 0),
            pipelineData.reduce((sum, day) => sum + (day.under_contract || 0), 0),
            pipelineData.reduce((sum, day) => sum + (day.closed_won || 0), 0),
          ],
          backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'],
          type: 'bar',
        }],
      },
      revenue_trend: {
        labels: revenueData.map(month => new Date(month.month_start).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })),
        datasets: [{
          label: 'Monthly Revenue',
          data: revenueData.map(month => month.total_revenue || 0),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          type: 'line',
        }],
      },
      lead_sources: {
        labels: [...new Set(leadSourceData.map(record => record.source))],
        datasets: [{
          label: 'Lead Sources',
          data: [...new Set(leadSourceData.map(record => record.source))].map(source => 
            leadSourceData
              .filter(record => record.source === source)
              .reduce((sum, record) => sum + (record.lead_count || 0), 0)
          ),
          backgroundColor: [
            '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
            '#f97316', '#06b6d4', '#84cc16', '#ec4899', '#6b7280'
          ],
          type: 'pie',
        }],
      },
    };
  }

  // Get table data for dashboard
  private async getTableData(tenantId: string, dateRange: { start: string; end: string }): Promise<Record<string, TableData>> {
    const agentData = await materializedViewService.getKPIData(
      tenantId, 'agent_performance', dateRange, 'monthly'
    );

    const leaderboard = agentData
      .reduce((agents: any[], record) => {
        const existing = agents.find(a => a.agent_id === record.assigned_agent_id);
        if (existing) {
          existing.total_deals += record.total_deals || 0;
          existing.deals_closed += record.deals_closed || 0;
          existing.total_commission += record.total_commission_value || 0;
        } else {
          agents.push({
            agent_name: record.agent_name,
            total_deals: record.total_deals || 0,
            deals_closed: record.deals_closed || 0,
            total_commission: record.total_commission_value || 0,
            close_rate: record.close_rate || 0,
          });
        }
        return agents;
      }, [])
      .sort((a, b) => b.total_commission - a.total_commission);

    return {
      agent_leaderboard: {
        headers: ['Agent', 'Total Deals', 'Closed Deals', 'Commission', 'Close Rate'],
        rows: leaderboard.slice(0, 10).map(agent => ({
          agent: agent.agent_name,
          total_deals: agent.total_deals,
          closed_deals: agent.deals_closed,
          commission: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(agent.total_commission),
          close_rate: `${agent.close_rate.toFixed(1)}%`,
        })),
        sortable: true,
      },
    };
  }

  // Utility methods
  private calculateGrowthRate(values: number[]): number {
    if (values.length < 2) return 0;
    const recent = values.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, values.length);
    const previous = values.slice(-6, -3).reduce((a, b) => a + b, 0) / Math.min(3, values.slice(-6, -3).length);
    return previous > 0 ? ((recent - previous) / previous) * 100 : 0;
  }

  private calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;
    const mid = Math.floor(values.length / 2);
    const firstHalf = values.slice(0, mid).reduce((a, b) => a + b, 0) / mid;
    const secondHalf = values.slice(mid).reduce((a, b) => a + b, 0) / (values.length - mid);
    return secondHalf - firstHalf;
  }

  private calculateTimeDistribution(days: number[]): Array<{ range: string; count: number }> {
    const ranges = [
      { min: 0, max: 30, label: '0-30 days' },
      { min: 31, max: 60, label: '31-60 days' },
      { min: 61, max: 90, label: '61-90 days' },
      { min: 91, max: 120, label: '91-120 days' },
      { min: 121, max: Infinity, label: '120+ days' },
    ];

    return ranges.map(range => ({
      range: range.label,
      count: days.filter(day => day >= range.min && day <= range.max).length,
    }));
  }
}

export const dashboardService = new DashboardService();
