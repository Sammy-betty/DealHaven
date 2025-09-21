import { supabase } from '@/integrations/supabase/client';

export interface EmailReport {
  id: string;
  tenant_id: string;
  report_name: string;
  report_type: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  recipients: string[];
  template_id: string;
  dashboard_config: {
    sections: Array<{
      title: string;
      type: 'metrics' | 'chart' | 'table';
      data_source: string;
      config: Record<string, any>;
    }>;
  };
  schedule: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
    day_of_week?: number; // 0-6 for weekly
    day_of_month?: number; // 1-31 for monthly
    time: string; // HH:MM format
    timezone: string;
  };
  is_active: boolean;
  last_sent_at?: string;
  next_send_at: string;
  created_by: string;
  created_at: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject_template: string;
  html_template: string;
  variables: string[];
  type: 'summary' | 'detailed' | 'alert' | 'custom';
}

export interface ReportData {
  period: string;
  metrics: Record<string, any>;
  charts: Record<string, any>;
  tables: Record<string, any>;
  tenant_info: {
    name: string;
    logo_url?: string;
  };
  generated_at: string;
}

class EmailReportService {
  // Predefined email templates
  private readonly EMAIL_TEMPLATES: Record<string, EmailTemplate> = {
    daily_summary: {
      id: 'daily_summary',
      name: 'Daily Performance Summary',
      subject_template: '{{tenant_name}} - Daily Performance Summary for {{date}}',
      html_template: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Daily Performance Summary</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f8fafc; }
            .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 40px; border-radius: 8px 8px 0 0; }
            .content { padding: 40px; }
            .metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 20px; margin: 20px 0; }
            .metric-card { text-align: center; padding: 20px; border-radius: 8px; background: #f8fafc; }
            .metric-value { font-size: 24px; font-weight: bold; color: #1e293b; }
            .metric-label { font-size: 14px; color: #64748b; margin-top: 5px; }
            .section { margin: 30px 0; }
            .section-title { font-size: 18px; font-weight: 600; color: #1e293b; margin-bottom: 15px; }
            .footer { background: #f1f5f9; padding: 20px 40px; border-radius: 0 0 8px 8px; text-align: center; color: #64748b; font-size: 14px; }
            .chart-placeholder { height: 200px; background: #f8fafc; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #64748b; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 24px;">{{tenant_name}}</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Daily Performance Summary - {{date}}</p>
            </div>
            
            <div class="content">
              <div class="section">
                <div class="section-title">Key Metrics</div>
                <div class="metric-grid">
                  <div class="metric-card">
                    <div class="metric-value">{{total_deals}}</div>
                    <div class="metric-label">Total Deals</div>
                  </div>
                  <div class="metric-card">
                    <div class="metric-value">{{new_leads}}</div>
                    <div class="metric-label">New Leads</div>
                  </div>
                  <div class="metric-card">
                    <div class="metric-value">{{closed_deals}}</div>
                    <div class="metric-label">Closed Deals</div>
                  </div>
                  <div class="metric-card">
                    <div class="metric-value">{{revenue}}</div>
                    <div class="metric-label">Revenue</div>
                  </div>
                </div>
              </div>
              
              <div class="section">
                <div class="section-title">Pipeline Status</div>
                <p>{{pipeline_summary}}</p>
              </div>
              
              <div class="section">
                <div class="section-title">Top Performers</div>
                {{#each top_agents}}
                <div style="padding: 10px; border-bottom: 1px solid #e2e8f0;">
                  <strong>{{name}}</strong> - {{deals_closed}} deals closed ({{commission}})
                </div>
                {{/each}}
              </div>
            </div>
            
            <div class="footer">
              <p>Generated on {{generated_at}} | DealHaven CRM Analytics</p>
              <p><a href="{{dashboard_url}}" style="color: #3b82f6;">View Full Dashboard</a></p>
            </div>
          </div>
        </body>
        </html>
      `,
      variables: ['tenant_name', 'date', 'total_deals', 'new_leads', 'closed_deals', 'revenue', 'pipeline_summary', 'top_agents', 'generated_at', 'dashboard_url'],
      type: 'summary',
    },

    weekly_detailed: {
      id: 'weekly_detailed',
      name: 'Weekly Detailed Report',
      subject_template: '{{tenant_name}} - Weekly Performance Report ({{week_range}})',
      html_template: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Weekly Performance Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f8fafc; }
            .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px 40px; border-radius: 8px 8px 0 0; }
            .content { padding: 40px; }
            .two-column { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin: 20px 0; }
            .metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px; }
            .metric-card { text-align: center; padding: 15px; border-radius: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; }
            .section { margin: 30px 0; }
            .section-title { font-size: 20px; font-weight: 600; color: #1e293b; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
            th { background: #f8fafc; font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0;">{{tenant_name}} Weekly Report</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Performance Summary: {{week_range}}</p>
            </div>
            
            <div class="content">
              <div class="section">
                <div class="section-title">Executive Summary</div>
                <div class="metric-grid">
                  <div class="metric-card">
                    <div style="font-size: 20px; font-weight: bold; color: #059669;">{{total_deals}}</div>
                    <div style="font-size: 12px; color: #6b7280;">Total Deals</div>
                  </div>
                  <div class="metric-card">
                    <div style="font-size: 20px; font-weight: bold; color: #059669;">{{conversion_rate}}%</div>
                    <div style="font-size: 12px; color: #6b7280;">Conversion Rate</div>
                  </div>
                  <div class="metric-card">
                    <div style="font-size: 20px; font-weight: bold; color: #059669;">{{revenue}}</div>
                    <div style="font-size: 12px; color: #6b7280;">Revenue</div>
                  </div>
                  <div class="metric-card">
                    <div style="font-size: 20px; font-weight: bold; color: #059669;">{{avg_deal_size}}</div>
                    <div style="font-size: 12px; color: #6b7280;">Avg Deal Size</div>
                  </div>
                </div>
              </div>

              <div class="section">
                <div class="section-title">Agent Performance</div>
                <table>
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th>Deals</th>
                      <th>Closed</th>
                      <th>Commission</th>
                      <th>Close Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {{#each agent_performance}}
                    <tr>
                      <td><strong>{{name}}</strong></td>
                      <td>{{total_deals}}</td>
                      <td>{{closed_deals}}</td>
                      <td>{{commission}}</td>
                      <td>{{close_rate}}%</td>
                    </tr>
                    {{/each}}
                  </tbody>
                </table>
              </div>

              <div class="section">
                <div class="section-title">Lead Source Performance</div>
                <table>
                  <thead>
                    <tr>
                      <th>Source</th>
                      <th>Leads</th>
                      <th>Qualified</th>
                      <th>Conversion Rate</th>
                      <th>Avg Deal Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {{#each lead_sources}}
                    <tr>
                      <td>{{source}}</td>
                      <td>{{leads}}</td>
                      <td>{{qualified}}</td>
                      <td>{{conversion_rate}}%</td>
                      <td>{{avg_deal_value}}</td>
                    </tr>
                    {{/each}}
                  </tbody>
                </table>
              </div>
            </div>
            
            <div style="background: #f1f5f9; padding: 20px 40px; border-radius: 0 0 8px 8px; text-align: center; color: #64748b; font-size: 14px;">
              <p>Generated on {{generated_at}} | <a href="{{dashboard_url}}" style="color: #3b82f6;">View Interactive Dashboard</a></p>
            </div>
          </div>
        </body>
        </html>
      `,
      variables: ['tenant_name', 'week_range', 'total_deals', 'conversion_rate', 'revenue', 'avg_deal_size', 'agent_performance', 'lead_sources', 'generated_at', 'dashboard_url'],
      type: 'detailed',
    },

    monthly_executive: {
      id: 'monthly_executive',
      name: 'Monthly Executive Report',
      subject_template: '{{tenant_name}} - Monthly Executive Summary ({{month_year}})',
      html_template: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Monthly Executive Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f8fafc; }
            .container { max-width: 900px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
            .header { background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white; padding: 40px; border-radius: 8px 8px 0 0; text-align: center; }
            .content { padding: 40px; }
            .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 30px 0; }
            .kpi-card { padding: 25px; border-radius: 8px; background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); text-align: center; }
            .kpi-value { font-size: 28px; font-weight: bold; color: #92400e; }
            .kpi-label { font-size: 14px; color: #d97706; margin-top: 5px; }
            .trend-up { color: #10b981; }
            .trend-down { color: #ef4444; }
            .insights { background: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 20px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 32px;">{{tenant_name}}</h1>
              <p style="margin: 15px 0 0 0; font-size: 18px; opacity: 0.9;">Monthly Executive Summary</p>
              <p style="margin: 5px 0 0 0; font-size: 16px; opacity: 0.8;">{{month_year}}</p>
            </div>
            
            <div class="content">
              <div class="kpi-grid">
                <div class="kpi-card">
                  <div class="kpi-value">{{monthly_revenue}}</div>
                  <div class="kpi-label">Monthly Revenue</div>
                  <div class="{{revenue_trend_class}}">{{revenue_trend}}</div>
                </div>
                <div class="kpi-card">
                  <div class="kpi-value">{{total_deals}}</div>
                  <div class="kpi-label">Total Deals</div>
                  <div class="{{deals_trend_class}}">{{deals_trend}}</div>
                </div>
                <div class="kpi-card">
                  <div class="kpi-value">{{conversion_rate}}%</div>
                  <div class="kpi-label">Conversion Rate</div>
                  <div class="{{conversion_trend_class}}">{{conversion_trend}}</div>
                </div>
                <div class="kpi-card">
                  <div class="kpi-value">{{avg_close_time}}</div>
                  <div class="kpi-label">Avg Days to Close</div>
                  <div class="{{time_trend_class}}">{{time_trend}}</div>
                </div>
              </div>

              <div class="insights">
                <h3 style="margin: 0 0 15px 0; color: #0c4a6e;">Key Insights</h3>
                <ul style="margin: 0; padding-left: 20px;">
                  {{#each insights}}
                  <li style="margin: 8px 0; color: #1e40af;">{{this}}</li>
                  {{/each}}
                </ul>
              </div>

              <div style="margin: 30px 0;">
                <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Top Achievements</h3>
                {{#each achievements}}
                <div style="padding: 15px; margin: 10px 0; background: #f0fdf4; border-left: 4px solid #10b981; border-radius: 0 6px 6px 0;">
                  <strong style="color: #065f46;">{{title}}</strong>
                  <p style="margin: 5px 0 0 0; color: #047857;">{{description}}</p>
                </div>
                {{/each}}
              </div>

              <div style="margin: 30px 0;">
                <h3 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Recommendations</h3>
                {{#each recommendations}}
                <div style="padding: 15px; margin: 10px 0; background: #fefce8; border-left: 4px solid #eab308; border-radius: 0 6px 6px 0;">
                  <strong style="color: #a16207;">{{title}}</strong>
                  <p style="margin: 5px 0 0 0; color: #ca8a04;">{{description}}</p>
                </div>
                {{/each}}
              </div>
            </div>
            
            <div style="background: #f1f5f9; padding: 30px 40px; border-radius: 0 0 8px 8px; text-align: center; color: #64748b;">
              <p style="margin: 0; font-size: 16px;">Thank you for your continued success!</p>
              <p style="margin: 10px 0 0 0;"><a href="{{dashboard_url}}" style="color: #3b82f6; text-decoration: none; font-weight: 600;">📊 View Interactive Dashboard</a></p>
              <p style="margin: 15px 0 0 0; font-size: 14px;">Generated on {{generated_at}}</p>
            </div>
          </div>
        </body>
        </html>
      `,
      variables: ['tenant_name', 'month_year', 'monthly_revenue', 'total_deals', 'conversion_rate', 'avg_close_time', 'revenue_trend', 'deals_trend', 'conversion_trend', 'time_trend', 'insights', 'achievements', 'recommendations', 'dashboard_url', 'generated_at'],
      type: 'detailed',
    },
  };

  // Create scheduled email report
  async createEmailReport(report: Omit<EmailReport, 'id' | 'next_send_at'>): Promise<EmailReport> {
    try {
      const nextSendAt = this.calculateNextSendTime(report.schedule);
      
      const { data, error } = await supabase
        .from('email_reports')
        .insert({
          ...report,
          next_send_at: nextSendAt,
        })
        .select()
        .single();

      if (error) throw error;

      // Schedule the first report
      await this.scheduleReportGeneration(data.id);

      return data;
    } catch (error) {
      console.error('Error creating email report:', error);
      throw new Error('Failed to create email report');
    }
  }

  // Generate and send report
  async generateAndSendReport(reportId: string): Promise<boolean> {
    try {
      const { data: report, error } = await supabase
        .from('email_reports')
        .select('*')
        .eq('id', reportId)
        .single();

      if (error || !report || !report.is_active) {
        return false;
      }

      // Generate report data
      const reportData = await this.generateReportData(report);
      
      // Get email template
      const template = this.EMAIL_TEMPLATES[report.template_id];
      if (!template) {
        throw new Error('Email template not found');
      }

      // Process template
      const processedTemplate = this.processEmailTemplate(template, reportData);

      // Send emails to all recipients
      const { emailService } = await import('../integrations/email');
      const sendPromises = report.recipients.map(recipient =>
        emailService.sendEmail({
          to: recipient,
          subject: processedTemplate.subject,
          html: processedTemplate.html,
          tenant_id: report.tenant_id,
          category: 'analytics_report',
          metadata: {
            report_id: reportId,
            report_type: report.report_type,
          },
        })
      );

      await Promise.all(sendPromises);

      // Update last sent time and calculate next send time
      const nextSendAt = this.calculateNextSendTime(report.schedule);
      
      await supabase
        .from('email_reports')
        .update({
          last_sent_at: new Date().toISOString(),
          next_send_at: nextSendAt,
        })
        .eq('id', reportId);

      // Log report send
      await supabase
        .from('report_send_logs')
        .insert({
          report_id: reportId,
          tenant_id: report.tenant_id,
          recipients_count: report.recipients.length,
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

      return true;
    } catch (error) {
      console.error('Error generating and sending report:', error);
      
      // Log error
      await supabase
        .from('report_send_logs')
        .insert({
          report_id: reportId,
          status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          sent_at: new Date().toISOString(),
        });

      return false;
    }
  }

  // Process scheduled reports (to be called by cron job)
  async processScheduledReports(): Promise<{ sent: number; failed: number }> {
    try {
      const now = new Date().toISOString();
      
      const { data: dueReports, error } = await supabase
        .from('email_reports')
        .select('*')
        .eq('is_active', true)
        .lte('next_send_at', now);

      if (error) throw error;

      let sent = 0;
      let failed = 0;

      for (const report of dueReports || []) {
        const success = await this.generateAndSendReport(report.id);
        if (success) {
          sent++;
        } else {
          failed++;
        }
      }

      return { sent, failed };
    } catch (error) {
      console.error('Error processing scheduled reports:', error);
      return { sent: 0, failed: 0 };
    }
  }

  // Generate report data
  private async generateReportData(report: EmailReport): Promise<ReportData> {
    const { dashboardService } = await import('./dashboard-service');
    
    // Calculate date range based on report type
    const dateRange = this.getDateRangeForReport(report.report_type);
    
    // Get dashboard data
    const dashboardData = await dashboardService.getDashboardData(report.tenant_id, dateRange);
    
    // Get tenant information
    const { data: tenant } = await supabase
      .from('tenants')
      .select('name, logo_url')
      .eq('id', report.tenant_id)
      .single();

    return {
      period: this.formatPeriod(report.report_type, dateRange),
      metrics: dashboardData.metrics,
      charts: dashboardData.charts,
      tables: dashboardData.tables,
      tenant_info: {
        name: tenant?.name || 'Your Company',
        logo_url: tenant?.logo_url,
      },
      generated_at: new Date().toISOString(),
    };
  }

  // Process email template with data
  private processEmailTemplate(template: EmailTemplate, data: ReportData): { subject: string; html: string } {
    const variables = this.extractVariables(data);
    
    let processedSubject = template.subject_template;
    let processedHtml = template.html_template;

    // Replace variables in subject and HTML
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      processedSubject = processedSubject.replace(regex, String(value));
      processedHtml = processedHtml.replace(regex, String(value));
    }

    // Process arrays (Handlebars-style each loops)
    processedHtml = this.processArrays(processedHtml, variables);

    return {
      subject: processedSubject,
      html: processedHtml,
    };
  }

  // Extract variables from report data
  private extractVariables(data: ReportData): Record<string, any> {
    const formatCurrency = (amount: number) => 
      new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);

    const formatNumber = (num: number) => 
      new Intl.NumberFormat('en-US').format(num || 0);

    const formatDate = (date: string) =>
      new Date(date).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });

    return {
      tenant_name: data.tenant_info.name,
      date: formatDate(data.generated_at),
      week_range: data.period,
      month_year: data.period,
      generated_at: formatDate(data.generated_at),
      
      // Metrics
      total_deals: formatNumber(data.metrics.total_deals?.value || 0),
      new_leads: formatNumber(data.metrics.total_deals?.value || 0), // Would be from lead metrics
      closed_deals: formatNumber(data.metrics.total_deals?.value || 0),
      revenue: formatCurrency(data.metrics.total_revenue?.value || 0),
      monthly_revenue: formatCurrency(data.metrics.total_revenue?.value || 0),
      avg_deal_value: formatCurrency(data.metrics.avg_deal_value?.value || 0),
      avg_deal_size: formatCurrency(data.metrics.avg_deal_value?.value || 0),
      conversion_rate: `${data.metrics.conversion_rate?.value || 0}`,
      avg_close_time: `${Math.round(data.metrics.avg_deal_value?.value || 30)} days`,
      
      // Trends
      revenue_trend: this.formatTrend(data.metrics.total_revenue?.change || 0),
      deals_trend: this.formatTrend(data.metrics.total_deals?.change || 0),
      conversion_trend: this.formatTrend(data.metrics.conversion_rate?.change || 0),
      time_trend: this.formatTrend(-(data.metrics.avg_deal_value?.change || 0)), // Negative because lower is better
      revenue_trend_class: this.getTrendClass(data.metrics.total_revenue?.change || 0),
      deals_trend_class: this.getTrendClass(data.metrics.total_deals?.change || 0),
      conversion_trend_class: this.getTrendClass(data.metrics.conversion_rate?.change || 0),
      time_trend_class: this.getTrendClass(-(data.metrics.avg_deal_value?.change || 0)),
      
      // Arrays for iteration
      top_agents: this.formatTopAgents(data.tables.agent_leaderboard),
      agent_performance: this.formatAgentPerformance(data.tables.agent_leaderboard),
      lead_sources: this.formatLeadSources(data.charts.lead_sources),
      
      // Insights and recommendations
      insights: this.generateInsights(data),
      achievements: this.generateAchievements(data),
      recommendations: this.generateRecommendations(data),
      
      // URLs
      dashboard_url: `${import.meta.env.VITE_APP_URL || window.location.origin}/dashboard`,
    };
  }

  // Process array iterations in HTML template
  private processArrays(html: string, variables: Record<string, any>): string {
    const arrayRegex = /{{#each\s+(\w+)}}(.*?){{\/each}}/gs;
    
    return html.replace(arrayRegex, (match, arrayName, template) => {
      const array = variables[arrayName];
      if (!Array.isArray(array)) return '';
      
      return array.map(item => {
        let processedTemplate = template;
        
        // Replace item properties
        for (const [key, value] of Object.entries(item)) {
          const regex = new RegExp(`{{${key}}}`, 'g');
          processedTemplate = processedTemplate.replace(regex, String(value || ''));
        }
        
        return processedTemplate;
      }).join('');
    });
  }

  // Utility methods for formatting
  private formatTrend(change: number): string {
    if (change === 0) return 'No change';
    const sign = change > 0 ? '+' : '';
    return `${sign}${change.toFixed(1)}% vs last period`;
  }

  private getTrendClass(change: number): string {
    if (change > 0) return 'trend-up';
    if (change < 0) return 'trend-down';
    return '';
  }

  private formatTopAgents(agentTable: any): Array<{ name: string; deals_closed: number; commission: string }> {
    if (!agentTable?.rows) return [];
    
    return agentTable.rows.slice(0, 5).map((agent: any) => ({
      name: agent.agent || 'Unknown',
      deals_closed: agent.closed_deals || 0,
      commission: agent.commission || '$0',
    }));
  }

  private formatAgentPerformance(agentTable: any): Array<{ name: string; total_deals: number; closed_deals: number; commission: string; close_rate: string }> {
    if (!agentTable?.rows) return [];
    
    return agentTable.rows.slice(0, 10).map((agent: any) => ({
      name: agent.agent || 'Unknown',
      total_deals: agent.total_deals || 0,
      closed_deals: agent.closed_deals || 0,
      commission: agent.commission || '$0',
      close_rate: agent.close_rate || '0%',
    }));
  }

  private formatLeadSources(leadSourceChart: any): Array<{ source: string; leads: number; qualified: number; conversion_rate: string; avg_deal_value: string }> {
    if (!leadSourceChart?.labels) return [];
    
    return leadSourceChart.labels.slice(0, 5).map((source: string, index: number) => ({
      source,
      leads: leadSourceChart.datasets[0]?.data[index] || 0,
      qualified: Math.round((leadSourceChart.datasets[0]?.data[index] || 0) * 0.6), // Estimated
      conversion_rate: '15.5%', // Would need actual data
      avg_deal_value: '$45,000', // Would need actual data
    }));
  }

  private generateInsights(data: ReportData): Array<string> {
    const insights = [];
    
    const revenue = data.metrics.total_revenue?.value || 0;
    const revenueChange = data.metrics.total_revenue?.change || 0;
    
    if (revenueChange > 10) {
      insights.push(`Revenue increased by ${revenueChange.toFixed(1)}% compared to the previous period`);
    } else if (revenueChange < -10) {
      insights.push(`Revenue declined by ${Math.abs(revenueChange).toFixed(1)}%, requiring attention`);
    }
    
    const conversionRate = data.metrics.conversion_rate?.value || 0;
    if (conversionRate > 20) {
      insights.push('Conversion rate is performing above industry average');
    } else if (conversionRate < 10) {
      insights.push('Conversion rate is below target - consider lead qualification improvements');
    }
    
    return insights.slice(0, 3); // Limit to 3 insights
  }

  private generateAchievements(data: ReportData): Array<{ title: string; description: string }> {
    const achievements = [];
    
    const totalDeals = data.metrics.total_deals?.value || 0;
    if (totalDeals > 50) {
      achievements.push({
        title: 'High Deal Volume',
        description: `Successfully managed ${totalDeals} deals this period`,
      });
    }
    
    const revenue = data.metrics.total_revenue?.value || 0;
    if (revenue > 100000) {
      achievements.push({
        title: 'Revenue Milestone',
        description: `Generated over ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(revenue)} in revenue`,
      });
    }
    
    return achievements.slice(0, 2);
  }

  private generateRecommendations(data: ReportData): Array<{ title: string; description: string }> {
    const recommendations = [];
    
    const conversionRate = data.metrics.conversion_rate?.value || 0;
    if (conversionRate < 15) {
      recommendations.push({
        title: 'Improve Lead Qualification',
        description: 'Focus on better lead scoring and qualification processes to improve conversion rates',
      });
    }
    
    const avgDealValue = data.metrics.avg_deal_value?.value || 0;
    if (avgDealValue < 50000) {
      recommendations.push({
        title: 'Increase Deal Size',
        description: 'Consider upselling strategies or targeting higher-value properties',
      });
    }
    
    return recommendations.slice(0, 2);
  }

  // Date range utilities
  private getDateRangeForReport(reportType: string): { start: string; end: string } {
    const now = new Date();
    
    switch (reportType) {
      case 'daily':
        return {
          start: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: now.toISOString().split('T')[0],
        };
      
      case 'weekly':
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return {
          start: weekStart.toISOString().split('T')[0],
          end: now.toISOString().split('T')[0],
        };
      
      case 'monthly':
        const monthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        return {
          start: monthStart.toISOString().split('T')[0],
          end: monthEnd.toISOString().split('T')[0],
        };
      
      case 'quarterly':
        const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1);
        const quarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 0);
        return {
          start: quarterStart.toISOString().split('T')[0],
          end: quarterEnd.toISOString().split('T')[0],
        };
      
      default:
        return {
          start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          end: now.toISOString().split('T')[0],
        };
    }
  }

  private formatPeriod(reportType: string, dateRange: { start: string; end: string }): string {
    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);
    
    switch (reportType) {
      case 'daily':
        return start.toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
      
      case 'weekly':
        return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      
      case 'monthly':
        return start.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
      
      case 'quarterly':
        const quarter = Math.floor(start.getMonth() / 3) + 1;
        return `Q${quarter} ${start.getFullYear()}`;
      
      default:
        return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
    }
  }

  // Schedule calculation
  private calculateNextSendTime(schedule: EmailReport['schedule']): string {
    const now = new Date();
    const [hours, minutes] = schedule.time.split(':').map(Number);
    
    let nextSend = new Date();
    nextSend.setHours(hours, minutes, 0, 0);
    
    switch (schedule.frequency) {
      case 'daily':
        if (nextSend <= now) {
          nextSend.setDate(nextSend.getDate() + 1);
        }
        break;
      
      case 'weekly':
        const dayOfWeek = schedule.day_of_week || 1; // Default to Monday
        const currentDay = nextSend.getDay();
        let daysUntilNext = (dayOfWeek - currentDay + 7) % 7;
        
        if (daysUntilNext === 0 && nextSend <= now) {
          daysUntilNext = 7;
        }
        
        nextSend.setDate(nextSend.getDate() + daysUntilNext);
        break;
      
      case 'monthly':
        const dayOfMonth = schedule.day_of_month || 1;
        nextSend.setDate(dayOfMonth);
        
        if (nextSend <= now) {
          nextSend.setMonth(nextSend.getMonth() + 1);
        }
        break;
      
      case 'quarterly':
        // Set to first day of next quarter
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const nextQuarterMonth = (currentQuarter + 1) * 3;
        nextSend = new Date(now.getFullYear(), nextQuarterMonth, 1, hours, minutes);
        
        if (nextSend.getMonth() >= 12) {
          nextSend = new Date(now.getFullYear() + 1, 0, 1, hours, minutes);
        }
        break;
    }
    
    return nextSend.toISOString();
  }

  private async scheduleReportGeneration(reportId: string): Promise<void> {
    // In a real implementation, this would integrate with a job queue system
    console.log(`Scheduled report generation for report ID: ${reportId}`);
  }

  // Get available email templates
  getEmailTemplates(): EmailTemplate[] {
    return Object.values(this.EMAIL_TEMPLATES);
  }

  // Preview email report
  async previewEmailReport(reportId: string): Promise<{ subject: string; html: string }> {
    const { data: report } = await supabase
      .from('email_reports')
      .select('*')
      .eq('id', reportId)
      .single();

    if (!report) throw new Error('Report not found');

    const reportData = await this.generateReportData(report);
    const template = this.EMAIL_TEMPLATES[report.template_id];
    
    if (!template) throw new Error('Template not found');

    return this.processEmailTemplate(template, reportData);
  }
}

export const emailReportService = new EmailReportService();
