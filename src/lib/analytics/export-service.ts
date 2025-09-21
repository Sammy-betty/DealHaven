import { supabase } from '@/integrations/supabase/client';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';

export interface ExportRequest {
  id: string;
  tenant_id: string;
  export_type: 'csv' | 'excel' | 'pdf' | 'json';
  data_source: 'pipeline' | 'agents' | 'revenue' | 'leads' | 'properties' | 'custom_query';
  filters: Record<string, any>;
  columns: string[];
  date_range: { start: string; end: string };
  requested_by: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  download_url?: string;
  file_size?: number;
  expires_at?: string;
  created_at: string;
  completed_at?: string;
}

export interface ExportTemplate {
  id: string;
  name: string;
  description: string;
  data_source: string;
  columns: Array<{
    field: string;
    header: string;
    type: 'text' | 'number' | 'currency' | 'percentage' | 'date';
    format?: string;
  }>;
  filters: Record<string, any>;
  tenant_id?: string;
  is_public: boolean;
}

export interface CustomQuery {
  name: string;
  query: string;
  parameters: Record<string, any>;
  columns: string[];
}

class ExportService {
  // Predefined export templates
  private readonly EXPORT_TEMPLATES: Record<string, ExportTemplate> = {
    pipeline_summary: {
      id: 'pipeline_summary',
      name: 'Pipeline Summary Report',
      description: 'Complete overview of sales pipeline with key metrics',
      data_source: 'pipeline',
      columns: [
        { field: 'metric_date', header: 'Date', type: 'date' },
        { field: 'total_deals', header: 'Total Deals', type: 'number' },
        { field: 'new_leads', header: 'New Leads', type: 'number' },
        { field: 'qualified_deals', header: 'Qualified', type: 'number' },
        { field: 'under_contract', header: 'Under Contract', type: 'number' },
        { field: 'closed_won', header: 'Closed Won', type: 'number' },
        { field: 'closed_lost', header: 'Closed Lost', type: 'number' },
        { field: 'total_revenue', header: 'Revenue', type: 'currency' },
        { field: 'avg_deal_value', header: 'Avg Deal Value', type: 'currency' },
        { field: 'avg_days_to_close', header: 'Avg Days to Close', type: 'number' },
      ],
      filters: {},
      is_public: true,
    },

    agent_performance: {
      id: 'agent_performance',
      name: 'Agent Performance Report',
      description: 'Detailed agent performance metrics and rankings',
      data_source: 'agents',
      columns: [
        { field: 'agent_name', header: 'Agent Name', type: 'text' },
        { field: 'month_start', header: 'Month', type: 'date', format: 'MMMM YYYY' },
        { field: 'total_deals', header: 'Total Deals', type: 'number' },
        { field: 'deals_closed', header: 'Deals Closed', type: 'number' },
        { field: 'total_commission_value', header: 'Commission Earned', type: 'currency' },
        { field: 'avg_deal_size', header: 'Avg Deal Size', type: 'currency' },
        { field: 'close_rate', header: 'Close Rate', type: 'percentage' },
        { field: 'avg_days_to_close', header: 'Avg Days to Close', type: 'number' },
        { field: 'unique_clients_served', header: 'Clients Served', type: 'number' },
      ],
      filters: {},
      is_public: true,
    },

    revenue_breakdown: {
      id: 'revenue_breakdown',
      name: 'Revenue Breakdown Report',
      description: 'Monthly revenue breakdown by source and type',
      data_source: 'revenue',
      columns: [
        { field: 'month_start', header: 'Month', type: 'date', format: 'MMMM YYYY' },
        { field: 'total_transactions', header: 'Transactions', type: 'number' },
        { field: 'total_revenue', header: 'Total Revenue', type: 'currency' },
        { field: 'commission_revenue', header: 'Commission Revenue', type: 'currency' },
        { field: 'referral_revenue', header: 'Referral Revenue', type: 'currency' },
        { field: 'closing_fee_revenue', header: 'Closing Fees', type: 'currency' },
        { field: 'avg_transaction_value', header: 'Avg Transaction', type: 'currency' },
        { field: 'unique_deals', header: 'Unique Deals', type: 'number' },
        { field: 'unique_clients', header: 'Unique Clients', type: 'number' },
      ],
      filters: {},
      is_public: true,
    },

    lead_source_analysis: {
      id: 'lead_source_analysis',
      name: 'Lead Source Analysis',
      description: 'Performance analysis by lead source with conversion rates',
      data_source: 'leads',
      columns: [
        { field: 'metric_date', header: 'Date', type: 'date' },
        { field: 'source', header: 'Lead Source', type: 'text' },
        { field: 'lead_count', header: 'Leads Generated', type: 'number' },
        { field: 'qualified_leads', header: 'Qualified Leads', type: 'number' },
        { field: 'qualification_rate', header: 'Qualification Rate', type: 'percentage' },
        { field: 'converted_to_deals', header: 'Converted to Deals', type: 'number' },
        { field: 'deal_conversion_rate', header: 'Deal Conversion Rate', type: 'percentage' },
        { field: 'avg_deal_value', header: 'Avg Deal Value', type: 'currency' },
      ],
      filters: {},
      is_public: true,
    },

    property_performance: {
      id: 'property_performance',
      name: 'Property Performance Report',
      description: 'Property listing and sales performance metrics',
      data_source: 'properties',
      columns: [
        { field: 'week_start', header: 'Week Starting', type: 'date' },
        { field: 'property_type', header: 'Property Type', type: 'text' },
        { field: 'properties_listed', header: 'Listed', type: 'number' },
        { field: 'properties_sold', header: 'Sold', type: 'number' },
        { field: 'under_contract', header: 'Under Contract', type: 'number' },
        { field: 'avg_list_price', header: 'Avg List Price', type: 'currency' },
        { field: 'avg_sold_price', header: 'Avg Sold Price', type: 'currency' },
        { field: 'avg_days_on_market', header: 'Avg Days on Market', type: 'number' },
        { field: 'avg_sale_to_list_ratio', header: 'Sale-to-List Ratio', type: 'percentage' },
      ],
      filters: {},
      is_public: true,
    },
  };

  // Create export request
  async requestExport(request: {
    tenant_id: string;
    export_type: 'csv' | 'excel' | 'pdf' | 'json';
    data_source: string;
    template_id?: string;
    custom_query?: CustomQuery;
    filters?: Record<string, any>;
    columns?: string[];
    date_range: { start: string; end: string };
    requested_by: string;
  }): Promise<ExportRequest> {
    try {
      const template = request.template_id ? this.EXPORT_TEMPLATES[request.template_id] : null;
      
      const exportRequest: Partial<ExportRequest> = {
        tenant_id: request.tenant_id,
        export_type: request.export_type,
        data_source: request.data_source,
        filters: request.filters || template?.filters || {},
        columns: request.columns || template?.columns.map(c => c.field) || ['*'],
        date_range: request.date_range,
        requested_by: request.requested_by,
        status: 'pending',
        created_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('export_requests')
        .insert(exportRequest)
        .select()
        .single();

      if (error) throw error;

      // Process export asynchronously
      this.processExport(data.id, request.custom_query);

      return data;
    } catch (error) {
      console.error('Error creating export request:', error);
      throw new Error('Failed to create export request');
    }
  }

  // Process export request
  private async processExport(requestId: string, customQuery?: CustomQuery): Promise<void> {
    try {
      // Mark as processing
      await supabase
        .from('export_requests')
        .update({ status: 'processing' })
        .eq('id', requestId);

      const { data: request } = await supabase
        .from('export_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (!request) throw new Error('Export request not found');

      // Get data based on source
      let data: any[];
      if (customQuery) {
        data = await this.executeCustomQuery(customQuery, request.tenant_id);
      } else {
        data = await this.getExportData(request);
      }

      // Generate file based on type
      let fileBuffer: Buffer;
      let fileName: string;
      let mimeType: string;

      switch (request.export_type) {
        case 'csv':
          fileBuffer = this.generateCSV(data, request);
          fileName = `${request.data_source}_export_${Date.now()}.csv`;
          mimeType = 'text/csv';
          break;
        
        case 'excel':
          fileBuffer = await this.generateExcel(data, request);
          fileName = `${request.data_source}_export_${Date.now()}.xlsx`;
          mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        
        case 'json':
          fileBuffer = Buffer.from(JSON.stringify(data, null, 2));
          fileName = `${request.data_source}_export_${Date.now()}.json`;
          mimeType = 'application/json';
          break;
        
        default:
          throw new Error('Unsupported export type');
      }

      // Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('exports')
        .upload(`${request.tenant_id}/${fileName}`, fileBuffer, {
          contentType: mimeType,
          metadata: {
            export_request_id: requestId,
            tenant_id: request.tenant_id,
          },
        });

      if (uploadError) throw uploadError;

      // Generate signed URL (expires in 7 days)
      const { data: urlData, error: urlError } = await supabase.storage
        .from('exports')
        .createSignedUrl(`${request.tenant_id}/${fileName}`, 7 * 24 * 60 * 60);

      if (urlError) throw urlError;

      // Update request with download URL
      await supabase
        .from('export_requests')
        .update({
          status: 'completed',
          download_url: urlData.signedUrl,
          file_size: fileBuffer.length,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          completed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      // Log export completion
      await supabase
        .from('audit_logs')
        .insert({
          tenant_id: request.tenant_id,
          user_id: request.requested_by,
          event_type: 'data_export_completed',
          event_category: 'data_access',
          resource_type: 'export',
          resource_id: requestId,
          action: 'export_data',
          result: 'success',
          event_metadata: {
            data_source: request.data_source,
            export_type: request.export_type,
            file_size: fileBuffer.length,
            record_count: data.length,
          },
          ip_address: null,
          user_agent: 'system',
          timestamp: new Date().toISOString(),
        });

    } catch (error) {
      console.error('Error processing export:', error);
      
      await supabase
        .from('export_requests')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', requestId);
    }
  }

  // Get export data based on source
  private async getExportData(request: ExportRequest): Promise<any[]> {
    const { materializedViewService } = await import('./materialized-views');
    
    switch (request.data_source) {
      case 'pipeline':
        return materializedViewService.getKPIData(
          request.tenant_id, 'pipeline', request.date_range, 'daily'
        );
      
      case 'agents':
        return materializedViewService.getKPIData(
          request.tenant_id, 'agent_performance', request.date_range, 'monthly'
        );
      
      case 'revenue':
        return materializedViewService.getKPIData(
          request.tenant_id, 'revenue', request.date_range, 'monthly'
        );
      
      case 'leads':
        return materializedViewService.getKPIData(
          request.tenant_id, 'lead_sources', request.date_range, 'daily'
        );
      
      case 'properties':
        return materializedViewService.getKPIData(
          request.tenant_id, 'properties', request.date_range, 'weekly'
        );
      
      default:
        // Fallback to direct table query
        return this.queryDirectTable(request);
    }
  }

  // Execute custom SQL query
  private async executeCustomQuery(customQuery: CustomQuery, tenantId: string): Promise<any[]> {
    try {
      // Add tenant_id filter to custom queries for security
      const secureQuery = customQuery.query.includes('WHERE') 
        ? `${customQuery.query} AND tenant_id = '${tenantId}'`
        : `${customQuery.query} WHERE tenant_id = '${tenantId}'`;

      const { data, error } = await supabase.rpc('execute_sql', {
        sql: secureQuery,
        params: customQuery.parameters,
      });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error executing custom query:', error);
      return [];
    }
  }

  // Query direct table with filters
  private async queryDirectTable(request: ExportRequest): Promise<any[]> {
    let query = supabase
      .from(request.data_source)
      .select(request.columns.join(','))
      .eq('tenant_id', request.tenant_id);

    // Apply date range
    if (request.date_range.start) {
      query = query.gte('created_at', request.date_range.start);
    }
    if (request.date_range.end) {
      query = query.lte('created_at', request.date_range.end);
    }

    // Apply additional filters
    for (const [key, value] of Object.entries(request.filters)) {
      if (value !== undefined && value !== null) {
        query = query.eq(key, value);
      }
    }

    const { data, error } = await query.order('created_at', { ascending: false }).limit(10000);
    
    if (error) throw error;
    return data || [];
  }

  // Generate CSV
  private generateCSV(data: any[], request: ExportRequest): Buffer {
    if (data.length === 0) {
      return Buffer.from('No data available for the selected criteria');
    }

    const template = this.getTemplate(request.data_source);
    const headers = template ? template.columns.map(c => c.header) : Object.keys(data[0]);
    const fields = template ? template.columns.map(c => c.field) : Object.keys(data[0]);

    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        fields.map(field => {
          const value = row[field];
          const column = template?.columns.find(c => c.field === field);
          
          let formattedValue = this.formatValue(value, column?.type, column?.format);
          
          // Escape commas and quotes
          if (typeof formattedValue === 'string' && formattedValue.includes(',')) {
            formattedValue = `"${formattedValue.replace(/"/g, '""')}"`;
          }
          
          return formattedValue;
        }).join(',')
      )
    ];

    return Buffer.from(csvRows.join('\n'));
  }

  // Generate Excel
  private async generateExcel(data: any[], request: ExportRequest): Promise<Buffer> {
    const template = this.getTemplate(request.data_source);
    const workbook = XLSX.utils.book_new();

    // Main data sheet
    const headers = template ? template.columns.map(c => c.header) : Object.keys(data[0] || {});
    const fields = template ? template.columns.map(c => c.field) : Object.keys(data[0] || {});
    
    const formattedData = data.map(row => {
      const formattedRow: any = {};
      
      fields.forEach((field, index) => {
        const header = headers[index];
        const value = row[field];
        const column = template?.columns.find(c => c.field === field);
        
        formattedRow[header] = this.formatValue(value, column?.type, column?.format);
      });
      
      return formattedRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    
    // Auto-size columns
    const colWidths = headers.map(header => ({ wch: Math.max(header.length, 15) }));
    worksheet['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');

    // Add metadata sheet
    const metadata = [
      ['Export Details', ''],
      ['Generated At', new Date().toISOString()],
      ['Data Source', request.data_source],
      ['Date Range', `${request.date_range.start} to ${request.date_range.end}`],
      ['Total Records', data.length],
      ['Requested By', request.requested_by],
      ['Tenant ID', request.tenant_id],
    ];

    const metadataSheet = XLSX.utils.aoa_to_sheet(metadata);
    XLSX.utils.book_append_sheet(workbook, metadataSheet, 'Metadata');

    return Buffer.from(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
  }

  // Bulk export multiple reports
  async createBulkExport(requests: Array<{
    template_id: string;
    export_type: 'csv' | 'excel';
    date_range: { start: string; end: string };
  }>, tenantId: string, requestedBy: string): Promise<string> {
    try {
      const zip = new JSZip();
      
      for (const request of requests) {
        const template = this.EXPORT_TEMPLATES[request.template_id];
        if (!template) continue;

        const data = await this.getExportDataByTemplate(template, tenantId, request.date_range);
        
        if (request.export_type === 'csv') {
          const csvBuffer = this.generateCSV(data, {
            ...request,
            data_source: template.data_source,
            columns: template.columns.map(c => c.field),
          } as ExportRequest);
          
          zip.file(`${template.name.replace(/[^a-zA-Z0-9]/g, '_')}.csv`, csvBuffer);
        } else {
          const excelBuffer = await this.generateExcel(data, {
            ...request,
            data_source: template.data_source,
            columns: template.columns.map(c => c.field),
          } as ExportRequest);
          
          zip.file(`${template.name.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`, excelBuffer);
        }
      }

      // Generate zip file
      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      const fileName = `bulk_export_${Date.now()}.zip`;

      // Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('exports')
        .upload(`${tenantId}/${fileName}`, zipBuffer, {
          contentType: 'application/zip',
        });

      if (uploadError) throw uploadError;

      // Get signed URL
      const { data: urlData, error: urlError } = await supabase.storage
        .from('exports')
        .createSignedUrl(`${tenantId}/${fileName}`, 7 * 24 * 60 * 60);

      if (urlError) throw urlError;

      return urlData.signedUrl;
    } catch (error) {
      console.error('Error creating bulk export:', error);
      throw new Error('Failed to create bulk export');
    }
  }

  // Get available export templates
  getExportTemplates(tenantId?: string): ExportTemplate[] {
    return Object.values(this.EXPORT_TEMPLATES).filter(template => 
      template.is_public || template.tenant_id === tenantId
    );
  }

  // Create custom export template
  async createCustomTemplate(template: Omit<ExportTemplate, 'id'>, tenantId: string): Promise<ExportTemplate> {
    const customTemplate: ExportTemplate = {
      ...template,
      id: `custom_${Date.now()}`,
      tenant_id: tenantId,
      is_public: false,
    };

    const { error } = await supabase
      .from('export_templates')
      .insert(customTemplate);

    if (error) throw error;

    return customTemplate;
  }

  // Utility methods
  private getTemplate(dataSource: string): ExportTemplate | null {
    return Object.values(this.EXPORT_TEMPLATES).find(t => t.data_source === dataSource) || null;
  }

  private async getExportDataByTemplate(template: ExportTemplate, tenantId: string, dateRange: { start: string; end: string }): Promise<any[]> {
    const { materializedViewService } = await import('./materialized-views');
    
    switch (template.data_source) {
      case 'pipeline':
        return materializedViewService.getKPIData(tenantId, 'pipeline', dateRange, 'daily');
      case 'agents':
        return materializedViewService.getKPIData(tenantId, 'agent_performance', dateRange, 'monthly');
      case 'revenue':
        return materializedViewService.getKPIData(tenantId, 'revenue', dateRange, 'monthly');
      case 'leads':
        return materializedViewService.getKPIData(tenantId, 'lead_sources', dateRange, 'daily');
      case 'properties':
        return materializedViewService.getKPIData(tenantId, 'properties', dateRange, 'weekly');
      default:
        return [];
    }
  }

  private formatValue(value: any, type?: string, format?: string): string {
    if (value === null || value === undefined) return '';

    switch (type) {
      case 'currency':
        return new Intl.NumberFormat('en-US', { 
          style: 'currency', 
          currency: 'USD' 
        }).format(Number(value) || 0);
      
      case 'percentage':
        return `${Number(value || 0).toFixed(1)}%`;
      
      case 'number':
        return Number(value || 0).toLocaleString();
      
      case 'date':
        if (!value) return '';
        const date = new Date(value);
        return format === 'MMMM YYYY' 
          ? date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
          : date.toLocaleDateString();
      
      default:
        return String(value);
    }
  }

  // Clean up expired exports
  async cleanupExpiredExports(): Promise<number> {
    try {
      const { data: expiredRequests, error } = await supabase
        .from('export_requests')
        .select('id, download_url, tenant_id')
        .eq('status', 'completed')
        .lt('expires_at', new Date().toISOString());

      if (error) throw error;

      let cleaned = 0;
      for (const request of expiredRequests || []) {
        try {
          // Delete from storage
          if (request.download_url) {
            const fileName = request.download_url.split('/').pop()?.split('?')[0];
            if (fileName) {
              await supabase.storage
                .from('exports')
                .remove([`${request.tenant_id}/${fileName}`]);
            }
          }

          // Delete request record
          await supabase
            .from('export_requests')
            .delete()
            .eq('id', request.id);

          cleaned++;
        } catch (cleanupError) {
          console.error(`Failed to cleanup export ${request.id}:`, cleanupError);
        }
      }

      return cleaned;
    } catch (error) {
      console.error('Error cleaning up expired exports:', error);
      return 0;
    }
  }
}

export const exportService = new ExportService();
