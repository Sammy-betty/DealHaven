import { supabase } from '@/integrations/supabase/client';
import JSZip from 'jszip';

export interface RetentionPolicy {
  id: string;
  tenant_id: string;
  data_type: string;
  retention_days: number;
  archive_before_delete: boolean;
  legal_hold: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DataExportRequest {
  id: string;
  tenant_id: string;
  requested_by: string;
  export_type: 'full' | 'partial' | 'subject_request';
  data_types: string[];
  date_range_start?: string;
  date_range_end?: string;
  subject_email?: string; // for GDPR subject requests
  status: 'pending' | 'processing' | 'completed' | 'failed';
  download_url?: string;
  expires_at?: string;
  created_at: string;
  completed_at?: string;
}

export interface ArchiveRecord {
  id: string;
  tenant_id: string;
  table_name: string;
  record_id: string;
  archived_data: Record<string, any>;
  retention_policy_id: string;
  archived_at: string;
  restore_before?: string;
}

class DataRetentionService {
  private readonly DEFAULT_RETENTION_DAYS = 2555; // 7 years default

  // Retention Policy Management
  async createRetentionPolicy(policy: {
    tenant_id: string;
    data_type: string;
    retention_days: number;
    archive_before_delete?: boolean;
    legal_hold?: boolean;
    created_by: string;
  }): Promise<RetentionPolicy> {
    try {
      const { data, error } = await supabase
        .from('retention_policies')
        .insert({
          tenant_id: policy.tenant_id,
          data_type: policy.data_type,
          retention_days: policy.retention_days,
          archive_before_delete: policy.archive_before_delete ?? true,
          legal_hold: policy.legal_hold ?? false,
          created_by: policy.created_by,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      await this.logDataEvent(policy.created_by, policy.tenant_id, 'retention_policy_created', {
        policy_id: data.id,
        data_type: policy.data_type,
        retention_days: policy.retention_days,
      });

      return data;
    } catch (error) {
      console.error('Error creating retention policy:', error);
      throw new Error('Failed to create retention policy');
    }
  }

  async getRetentionPolicies(tenantId: string): Promise<RetentionPolicy[]> {
    try {
      const { data, error } = await supabase
        .from('retention_policies')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching retention policies:', error);
      return [];
    }
  }

  async updateRetentionPolicy(
    policyId: string,
    updates: Partial<RetentionPolicy>,
    userId: string
  ): Promise<boolean> {
    try {
      const { data: policy, error: fetchError } = await supabase
        .from('retention_policies')
        .select('tenant_id')
        .eq('id', policyId)
        .single();

      if (fetchError || !policy) throw new Error('Policy not found');

      const { error } = await supabase
        .from('retention_policies')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', policyId);

      if (error) throw error;

      await this.logDataEvent(userId, policy.tenant_id, 'retention_policy_updated', {
        policy_id: policyId,
        updates,
      });

      return true;
    } catch (error) {
      console.error('Error updating retention policy:', error);
      return false;
    }
  }

  // Data Cleanup and Archival
  async processRetentionCleanup(tenantId?: string): Promise<{
    archived: number;
    deleted: number;
    errors: string[];
  }> {
    try {
      let policies: RetentionPolicy[];
      
      if (tenantId) {
        policies = await this.getRetentionPolicies(tenantId);
      } else {
        const { data, error } = await supabase
          .from('retention_policies')
          .select('*');
        
        if (error) throw error;
        policies = data || [];
      }

      const result = {
        archived: 0,
        deleted: 0,
        errors: [] as string[],
      };

      for (const policy of policies) {
        if (policy.legal_hold) continue; // Skip records under legal hold

        try {
          const cutoffDate = new Date();
          cutoffDate.setDate(cutoffDate.getDate() - policy.retention_days);

          const records = await this.getExpiredRecords(policy.data_type, cutoffDate, policy.tenant_id);

          for (const record of records) {
            try {
              if (policy.archive_before_delete) {
                await this.archiveRecord(record, policy);
                result.archived++;
              }

              await this.deleteRecord(policy.data_type, record.id);
              result.deleted++;
            } catch (recordError) {
              result.errors.push(`Failed to process record ${record.id}: ${recordError}`);
            }
          }
        } catch (policyError) {
          result.errors.push(`Failed to process policy ${policy.id}: ${policyError}`);
        }
      }

      return result;
    } catch (error) {
      console.error('Error processing retention cleanup:', error);
      return { archived: 0, deleted: 0, errors: [`Cleanup failed: ${error}`] };
    }
  }

  private async getExpiredRecords(dataType: string, cutoffDate: Date, tenantId: string): Promise<any[]> {
    const tableMap: Record<string, string> = {
      'leads': 'leads',
      'properties': 'properties',
      'deals': 'deals',
      'documents': 'documents',
      'communications': 'communications',
      'audit_logs': 'audit_logs',
      'session_logs': 'user_sessions',
    };

    const tableName = tableMap[dataType];
    if (!tableName) return [];

    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .eq('tenant_id', tenantId)
      .lt('created_at', cutoffDate.toISOString())
      .limit(100); // Process in batches

    if (error) throw error;
    return data || [];
  }

  private async archiveRecord(record: any, policy: RetentionPolicy): Promise<void> {
    const { error } = await supabase
      .from('archived_records')
      .insert({
        tenant_id: policy.tenant_id,
        table_name: this.getTableName(policy.data_type),
        record_id: record.id,
        archived_data: record,
        retention_policy_id: policy.id,
        archived_at: new Date().toISOString(),
        restore_before: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days to restore
      });

    if (error) throw error;
  }

  private async deleteRecord(dataType: string, recordId: string): Promise<void> {
    const tableName = this.getTableName(dataType);
    
    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', recordId);

    if (error) throw error;
  }

  private getTableName(dataType: string): string {
    const tableMap: Record<string, string> = {
      'leads': 'leads',
      'properties': 'properties',
      'deals': 'deals',
      'documents': 'documents',
      'communications': 'communications',
      'audit_logs': 'audit_logs',
      'session_logs': 'user_sessions',
    };

    return tableMap[dataType] || dataType;
  }

  // Data Export
  async requestDataExport(request: {
    tenant_id: string;
    requested_by: string;
    export_type: 'full' | 'partial' | 'subject_request';
    data_types: string[];
    date_range_start?: string;
    date_range_end?: string;
    subject_email?: string;
  }): Promise<DataExportRequest> {
    try {
      const { data, error } = await supabase
        .from('data_export_requests')
        .insert({
          tenant_id: request.tenant_id,
          requested_by: request.requested_by,
          export_type: request.export_type,
          data_types: request.data_types,
          date_range_start: request.date_range_start,
          date_range_end: request.date_range_end,
          subject_email: request.subject_email,
          status: 'pending',
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Process export asynchronously
      this.processDataExport(data.id);

      await this.logDataEvent(request.requested_by, request.tenant_id, 'data_export_requested', {
        request_id: data.id,
        export_type: request.export_type,
        data_types: request.data_types,
      });

      return data;
    } catch (error) {
      console.error('Error requesting data export:', error);
      throw new Error('Failed to request data export');
    }
  }

  private async processDataExport(requestId: string): Promise<void> {
    try {
      // Mark as processing
      await supabase
        .from('data_export_requests')
        .update({ status: 'processing' })
        .eq('id', requestId);

      const { data: request } = await supabase
        .from('data_export_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (!request) throw new Error('Export request not found');

      const zip = new JSZip();
      
      // Export each requested data type
      for (const dataType of request.data_types) {
        const data = await this.exportDataType(
          dataType,
          request.tenant_id,
          request.subject_email,
          request.date_range_start,
          request.date_range_end
        );

        if (data.length > 0) {
          const csvContent = this.convertToCSV(data);
          zip.file(`${dataType}.csv`, csvContent);
        }
      }

      // Add metadata
      const metadata = {
        export_type: request.export_type,
        requested_by: request.requested_by,
        requested_at: request.created_at,
        tenant_id: request.tenant_id,
        data_types: request.data_types,
        subject_email: request.subject_email,
      };

      zip.file('export_metadata.json', JSON.stringify(metadata, null, 2));

      // Generate zip file
      const zipContent = await zip.generateAsync({ type: 'blob' });

      // Upload to storage
      const fileName = `export_${requestId}_${Date.now()}.zip`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('exports')
        .upload(fileName, zipContent);

      if (uploadError) throw uploadError;

      // Get signed URL (expires in 7 days)
      const { data: urlData, error: urlError } = await supabase.storage
        .from('exports')
        .createSignedUrl(fileName, 7 * 24 * 60 * 60);

      if (urlError) throw urlError;

      // Update request with download URL
      await supabase
        .from('data_export_requests')
        .update({
          status: 'completed',
          download_url: urlData.signedUrl,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          completed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      await this.logDataEvent(request.requested_by, request.tenant_id, 'data_export_completed', {
        request_id: requestId,
        file_name: fileName,
      });

    } catch (error) {
      console.error('Error processing data export:', error);
      
      await supabase
        .from('data_export_requests')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', requestId);
    }
  }

  private async exportDataType(
    dataType: string,
    tenantId: string,
    subjectEmail?: string,
    dateStart?: string,
    dateEnd?: string
  ): Promise<any[]> {
    const tableName = this.getTableName(dataType);
    
    let query = supabase
      .from(tableName)
      .select('*')
      .eq('tenant_id', tenantId);

    // Filter by subject email for GDPR requests
    if (subjectEmail) {
      query = query.or(`email.eq.${subjectEmail},client_email.eq.${subjectEmail}`);
    }

    // Apply date range
    if (dateStart) {
      query = query.gte('created_at', dateStart);
    }
    if (dateEnd) {
      query = query.lte('created_at', dateEnd);
    }

    const { data, error } = await query;
    
    if (error) throw error;
    return data || [];
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          if (value === null || value === undefined) return '';
          if (typeof value === 'string' && value.includes(',')) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ];

    return csvRows.join('\n');
  }

  // Data Restoration
  async restoreArchivedRecord(archiveId: string, userId: string): Promise<boolean> {
    try {
      const { data: archive, error: fetchError } = await supabase
        .from('archived_records')
        .select('*')
        .eq('id', archiveId)
        .single();

      if (fetchError || !archive) throw new Error('Archive record not found');

      // Check if restore is still allowed
      if (archive.restore_before && new Date() > new Date(archive.restore_before)) {
        throw new Error('Restore period has expired');
      }

      // Restore the record
      const { error: restoreError } = await supabase
        .from(archive.table_name)
        .insert(archive.archived_data);

      if (restoreError) throw restoreError;

      // Remove from archive
      await supabase
        .from('archived_records')
        .delete()
        .eq('id', archiveId);

      await this.logDataEvent(userId, archive.tenant_id, 'record_restored', {
        archive_id: archiveId,
        table_name: archive.table_name,
        record_id: archive.record_id,
      });

      return true;
    } catch (error) {
      console.error('Error restoring archived record:', error);
      return false;
    }
  }

  // Cleanup expired exports
  async cleanupExpiredExports(): Promise<number> {
    try {
      const { data: expiredRequests, error } = await supabase
        .from('data_export_requests')
        .select('id, download_url')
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
                .remove([fileName]);
            }
          }

          // Delete request record
          await supabase
            .from('data_export_requests')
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

  private async logDataEvent(
    userId: string,
    tenantId: string,
    event: string,
    metadata?: Record<string, any>
  ) {
    try {
      await supabase
        .from('data_audit_logs')
        .insert({
          user_id: userId,
          tenant_id: tenantId,
          event_type: event,
          event_metadata: metadata || {},
          ip_address: await this.getClientIP(),
          user_agent: typeof window !== 'undefined' ? navigator.userAgent : 'server',
          created_at: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging data event:', error);
    }
  }

  private async getClientIP(): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return null;
    }
  }
}

export const dataRetentionService = new DataRetentionService();
