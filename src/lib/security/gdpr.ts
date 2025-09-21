import { supabase } from '@/integrations/supabase/client';
import { dataRetentionService } from './data-retention';

export interface ConsentRecord {
  id: string;
  tenant_id: string;
  subject_email: string;
  subject_name?: string;
  consent_type: 'marketing' | 'analytics' | 'functional' | 'essential';
  consent_given: boolean;
  consent_method: 'explicit' | 'implicit' | 'legitimate_interest';
  purpose_description: string;
  legal_basis: 'consent' | 'contract' | 'legal_obligation' | 'vital_interests' | 'public_task' | 'legitimate_interests';
  consent_date: string;
  withdrawn_date?: string;
  source: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  updated_at: string;
}

export interface DataSubjectRequest {
  id: string;
  tenant_id: string;
  request_type: 'access' | 'rectification' | 'erasure' | 'portability' | 'restriction' | 'objection';
  subject_email: string;
  subject_name?: string;
  request_details: string;
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  requested_at: string;
  completed_at?: string;
  response_data?: Record<string, any>;
  rejection_reason?: string;
  legal_deadline: string;
  internal_notes?: string;
  created_by?: string;
}

export interface PIIField {
  table_name: string;
  column_name: string;
  pii_type: 'email' | 'phone' | 'name' | 'address' | 'id_number' | 'financial' | 'health' | 'biometric' | 'other';
  is_sensitive: boolean;
  pseudonymization_method?: 'hash' | 'encrypt' | 'tokenize' | 'mask';
  retention_days?: number;
}

class GDPRComplianceService {
  // Consent Management
  async recordConsent(consent: {
    tenant_id: string;
    subject_email: string;
    subject_name?: string;
    consent_type: 'marketing' | 'analytics' | 'functional' | 'essential';
    consent_given: boolean;
    consent_method: 'explicit' | 'implicit' | 'legitimate_interest';
    purpose_description: string;
    legal_basis: string;
    source: string;
    ip_address?: string;
    user_agent?: string;
  }): Promise<ConsentRecord> {
    try {
      const { data, error } = await supabase
        .from('consent_records')
        .insert({
          ...consent,
          consent_date: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      await this.logGDPREvent('consent_recorded', {
        consent_id: data.id,
        subject_email: consent.subject_email,
        consent_type: consent.consent_type,
        consent_given: consent.consent_given,
      }, consent.tenant_id);

      return data;
    } catch (error) {
      console.error('Error recording consent:', error);
      throw new Error('Failed to record consent');
    }
  }

  async withdrawConsent(
    consentId: string,
    tenantId: string,
    withdrawalMethod: string = 'user_request'
  ): Promise<boolean> {
    try {
      const { data: consent, error: fetchError } = await supabase
        .from('consent_records')
        .select('*')
        .eq('id', consentId)
        .eq('tenant_id', tenantId)
        .single();

      if (fetchError || !consent) throw new Error('Consent record not found');

      const { error } = await supabase
        .from('consent_records')
        .update({
          consent_given: false,
          withdrawn_date: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', consentId);

      if (error) throw error;

      await this.logGDPREvent('consent_withdrawn', {
        consent_id: consentId,
        subject_email: consent.subject_email,
        consent_type: consent.consent_type,
        withdrawal_method: withdrawalMethod,
      }, tenantId);

      // If marketing consent withdrawn, stop all marketing communications
      if (consent.consent_type === 'marketing') {
        await this.stopMarketingCommunications(consent.subject_email, tenantId);
      }

      return true;
    } catch (error) {
      console.error('Error withdrawing consent:', error);
      return false;
    }
  }

  async getConsentStatus(
    subjectEmail: string,
    tenantId: string
  ): Promise<Record<string, ConsentRecord[]>> {
    try {
      const { data, error } = await supabase
        .from('consent_records')
        .select('*')
        .eq('subject_email', subjectEmail)
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by consent type, keeping latest for each
      const consentByType: Record<string, ConsentRecord[]> = {};
      for (const consent of data || []) {
        if (!consentByType[consent.consent_type]) {
          consentByType[consent.consent_type] = [];
        }
        consentByType[consent.consent_type].push(consent);
      }

      return consentByType;
    } catch (error) {
      console.error('Error getting consent status:', error);
      return {};
    }
  }

  // Data Subject Rights
  async submitDataSubjectRequest(request: {
    tenant_id: string;
    request_type: 'access' | 'rectification' | 'erasure' | 'portability' | 'restriction' | 'objection';
    subject_email: string;
    subject_name?: string;
    request_details: string;
    created_by?: string;
  }): Promise<DataSubjectRequest> {
    try {
      // Calculate legal deadline (30 days from request)
      const legalDeadline = new Date();
      legalDeadline.setDate(legalDeadline.getDate() + 30);

      const { data, error } = await supabase
        .from('data_subject_requests')
        .insert({
          ...request,
          status: 'pending',
          requested_at: new Date().toISOString(),
          legal_deadline: legalDeadline.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Automatically process certain request types
      if (request.request_type === 'access' || request.request_type === 'portability') {
        this.processDataSubjectRequest(data.id);
      }

      await this.logGDPREvent('data_subject_request_submitted', {
        request_id: data.id,
        request_type: request.request_type,
        subject_email: request.subject_email,
      }, request.tenant_id);

      return data;
    } catch (error) {
      console.error('Error submitting data subject request:', error);
      throw new Error('Failed to submit data subject request');
    }
  }

  private async processDataSubjectRequest(requestId: string): Promise<void> {
    try {
      const { data: request, error } = await supabase
        .from('data_subject_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (error || !request) throw new Error('Request not found');

      // Mark as processing
      await supabase
        .from('data_subject_requests')
        .update({ status: 'processing' })
        .eq('id', requestId);

      let responseData: Record<string, any> = {};

      switch (request.request_type) {
        case 'access':
          responseData = await this.processAccessRequest(request);
          break;
        case 'portability':
          responseData = await this.processPortabilityRequest(request);
          break;
        case 'erasure':
          responseData = await this.processErasureRequest(request);
          break;
        case 'rectification':
          // Manual process - requires human intervention
          return;
        case 'restriction':
          responseData = await this.processRestrictionRequest(request);
          break;
        case 'objection':
          responseData = await this.processObjectionRequest(request);
          break;
      }

      // Complete the request
      await supabase
        .from('data_subject_requests')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          response_data: responseData,
        })
        .eq('id', requestId);

      await this.logGDPREvent('data_subject_request_completed', {
        request_id: requestId,
        request_type: request.request_type,
        subject_email: request.subject_email,
      }, request.tenant_id);

    } catch (error) {
      console.error('Error processing data subject request:', error);
      
      await supabase
        .from('data_subject_requests')
        .update({
          status: 'rejected',
          completed_at: new Date().toISOString(),
          rejection_reason: error instanceof Error ? error.message : 'Processing failed',
        })
        .eq('id', requestId);
    }
  }

  private async processAccessRequest(request: DataSubjectRequest): Promise<Record<string, any>> {
    // Export all data for the subject
    const exportRequest = await dataRetentionService.requestDataExport({
      tenant_id: request.tenant_id,
      requested_by: 'system',
      export_type: 'subject_request',
      data_types: ['leads', 'properties', 'deals', 'documents', 'communications'],
      subject_email: request.subject_email,
    });

    return {
      export_request_id: exportRequest.id,
      message: 'Your data export will be available within 24 hours',
    };
  }

  private async processPortabilityRequest(request: DataSubjectRequest): Promise<Record<string, any>> {
    // Same as access request but in structured, machine-readable format
    return this.processAccessRequest(request);
  }

  private async processErasureRequest(request: DataSubjectRequest): Promise<Record<string, any>> {
    const tables = [
      'leads', 'clients', 'communications', 'sms_consent', 
      'email_logs', 'sms_logs', 'consent_records'
    ];

    let deletedRecords = 0;
    const errors: string[] = [];

    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .delete()
          .or(`email.eq.${request.subject_email},client_email.eq.${request.subject_email},subject_email.eq.${request.subject_email}`)
          .eq('tenant_id', request.tenant_id);

        if (error) throw error;
        deletedRecords += (data as any[])?.length || 0;
      } catch (error) {
        errors.push(`Failed to delete from ${table}: ${error}`);
      }
    }

    // Pseudonymize instead of delete for records required for legal/contractual purposes
    await this.pseudonymizeRequiredRecords(request.subject_email, request.tenant_id);

    return {
      deleted_records: deletedRecords,
      errors,
      message: 'Personal data has been erased. Some records may have been pseudonymized due to legal requirements.',
    };
  }

  private async processRestrictionRequest(request: DataSubjectRequest): Promise<Record<string, any>> {
    // Mark records as restricted (implement based on your business logic)
    const { error } = await supabase
      .from('data_processing_restrictions')
      .insert({
        tenant_id: request.tenant_id,
        subject_email: request.subject_email,
        restriction_type: 'processing',
        restricted_at: new Date().toISOString(),
        reason: request.request_details,
      });

    if (error) throw error;

    return {
      message: 'Processing restriction has been applied to your data',
    };
  }

  private async processObjectionRequest(request: DataSubjectRequest): Promise<Record<string, any>> {
    // Stop all marketing and non-essential processing
    await this.stopMarketingCommunications(request.subject_email, request.tenant_id);
    
    // Record objection
    const { error } = await supabase
      .from('processing_objections')
      .insert({
        tenant_id: request.tenant_id,
        subject_email: request.subject_email,
        objection_reason: request.request_details,
        objected_at: new Date().toISOString(),
      });

    if (error) throw error;

    return {
      message: 'Your objection has been recorded. Marketing communications have been stopped.',
    };
  }

  private async stopMarketingCommunications(email: string, tenantId: string): Promise<void> {
    // Withdraw marketing consent
    await supabase
      .from('consent_records')
      .update({
        consent_given: false,
        withdrawn_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('subject_email', email)
      .eq('tenant_id', tenantId)
      .eq('consent_type', 'marketing');

    // Add to suppression list
    await supabase
      .from('marketing_suppression')
      .insert({
        tenant_id: tenantId,
        email: email,
        reason: 'gdpr_objection',
        suppressed_at: new Date().toISOString(),
      });
  }

  private async pseudonymizeRequiredRecords(email: string, tenantId: string): Promise<void> {
    const pseudoEmail = this.generatePseudonymizedEmail(email);
    const pseudoName = 'GDPR_DELETED_USER';

    const tables = ['deals', 'documents', 'payments'];

    for (const table of tables) {
      try {
        await supabase
          .from(table)
          .update({
            client_email: pseudoEmail,
            client_name: pseudoName,
            updated_at: new Date().toISOString(),
          })
          .eq('client_email', email)
          .eq('tenant_id', tenantId);
      } catch (error) {
        console.error(`Failed to pseudonymize ${table}:`, error);
      }
    }
  }

  private generatePseudonymizedEmail(originalEmail: string): string {
    // Create a deterministic hash of the email
    let hash = 0;
    for (let i = 0; i < originalEmail.length; i++) {
      const char = originalEmail.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `deleted_user_${Math.abs(hash)}@gdpr-deleted.local`;
  }

  // Breach Notification
  async reportDataBreach(breach: {
    tenant_id: string;
    breach_type: 'confidentiality' | 'integrity' | 'availability';
    description: string;
    affected_records_count: number;
    affected_data_types: string[];
    risk_level: 'low' | 'medium' | 'high';
    containment_measures: string;
    reported_by: string;
    discovered_at: string;
  }): Promise<string> {
    try {
      const { data, error } = await supabase
        .from('data_breaches')
        .insert({
          ...breach,
          status: 'reported',
          reported_at: new Date().toISOString(),
          notification_deadline: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(), // 72 hours
        })
        .select()
        .single();

      if (error) throw error;

      await this.logGDPREvent('data_breach_reported', {
        breach_id: data.id,
        breach_type: breach.breach_type,
        risk_level: breach.risk_level,
        affected_records: breach.affected_records_count,
      }, breach.tenant_id);

      // Auto-notify authorities for high-risk breaches
      if (breach.risk_level === 'high') {
        await this.notifyAuthorities(data.id);
      }

      return data.id;
    } catch (error) {
      console.error('Error reporting data breach:', error);
      throw new Error('Failed to report data breach');
    }
  }

  private async notifyAuthorities(breachId: string): Promise<void> {
    // Implementation would integrate with relevant DPA notification systems
    // For now, just log the requirement
    await this.logGDPREvent('authority_notification_required', {
      breach_id: breachId,
      message: 'High-risk breach requires DPA notification within 72 hours',
    });
  }

  // Privacy Impact Assessment
  async createPrivacyImpactAssessment(assessment: {
    tenant_id: string;
    project_name: string;
    description: string;
    data_types: string[];
    processing_purposes: string[];
    legal_basis: string[];
    risk_assessment: Record<string, any>;
    mitigation_measures: string[];
    created_by: string;
  }): Promise<string> {
    try {
      const { data, error } = await supabase
        .from('privacy_impact_assessments')
        .insert({
          ...assessment,
          status: 'draft',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      await this.logGDPREvent('pia_created', {
        pia_id: data.id,
        project_name: assessment.project_name,
      }, assessment.tenant_id);

      return data.id;
    } catch (error) {
      console.error('Error creating PIA:', error);
      throw new Error('Failed to create privacy impact assessment');
    }
  }

  // Compliance Monitoring
  async checkComplianceStatus(tenantId: string): Promise<{
    consent_coverage: number;
    overdue_requests: number;
    retention_violations: number;
    breach_incidents: number;
    recommendations: string[];
  }> {
    try {
      // Check consent coverage
      const { data: totalRecords } = await supabase
        .from('leads')
        .select('id')
        .eq('tenant_id', tenantId);

      const { data: consentRecords } = await supabase
        .from('consent_records')
        .select('subject_email')
        .eq('tenant_id', tenantId)
        .eq('consent_given', true);

      const consentCoverage = totalRecords && consentRecords 
        ? (consentRecords.length / totalRecords.length) * 100 
        : 0;

      // Check overdue requests
      const { data: overdueRequests } = await supabase
        .from('data_subject_requests')
        .select('id')
        .eq('tenant_id', tenantId)
        .in('status', ['pending', 'processing'])
        .lt('legal_deadline', new Date().toISOString());

      // Check retention violations (simplified)
      const { data: retentionViolations } = await supabase
        .from('leads')
        .select('id')
        .eq('tenant_id', tenantId)
        .lt('created_at', new Date(Date.now() - 7 * 365 * 24 * 60 * 60 * 1000).toISOString()); // 7 years

      // Check recent breaches
      const { data: recentBreaches } = await supabase
        .from('data_breaches')
        .select('id')
        .eq('tenant_id', tenantId)
        .gte('discovered_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const recommendations = [];
      
      if (consentCoverage < 80) {
        recommendations.push('Improve consent collection processes');
      }
      
      if ((overdueRequests?.length || 0) > 0) {
        recommendations.push('Process overdue data subject requests');
      }
      
      if ((retentionViolations?.length || 0) > 0) {
        recommendations.push('Review and update data retention policies');
      }

      return {
        consent_coverage: Math.round(consentCoverage),
        overdue_requests: overdueRequests?.length || 0,
        retention_violations: retentionViolations?.length || 0,
        breach_incidents: recentBreaches?.length || 0,
        recommendations,
      };
    } catch (error) {
      console.error('Error checking compliance status:', error);
      return {
        consent_coverage: 0,
        overdue_requests: 0,
        retention_violations: 0,
        breach_incidents: 0,
        recommendations: ['Error checking compliance status'],
      };
    }
  }

  private async logGDPREvent(
    event: string,
    metadata?: Record<string, any>,
    tenantId?: string
  ) {
    try {
      await supabase
        .from('gdpr_audit_logs')
        .insert({
          tenant_id: tenantId,
          event_type: event,
          event_metadata: metadata || {},
          created_at: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging GDPR event:', error);
    }
  }
}

export const gdprService = new GDPRComplianceService();
