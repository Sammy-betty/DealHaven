import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

export interface ESignatureEnvelope {
  id: string;
  status: 'created' | 'sent' | 'delivered' | 'signed' | 'completed' | 'declined' | 'voided';
  subject: string;
  message?: string;
  documents: ESignatureDocument[];
  recipients: ESignatureRecipient[];
  created_at: string;
  completed_at?: string;
  tenant_id: string;
  deal_id?: string;
  property_id?: string;
}

export interface ESignatureDocument {
  id: string;
  name: string;
  document_base64?: string;
  document_url?: string;
  pages?: number;
}

export interface ESignatureRecipient {
  id: string;
  email: string;
  name: string;
  role: 'signer' | 'cc' | 'agent';
  signing_order: number;
  status: 'created' | 'sent' | 'delivered' | 'signed' | 'declined';
  signed_at?: string;
  decline_reason?: string;
}

export interface ESignatureTemplate {
  id: string;
  name: string;
  description?: string;
  category: string;
  documents: ESignatureDocument[];
  roles: Array<{
    name: string;
    type: 'signer' | 'cc';
    signing_order: number;
  }>;
  tenant_id?: string;
}

export interface SigningUrlResponse {
  signing_url: string;
  expires_at: string;
}

class ESignatureService {
  private async getDocuSignAccessToken(): Promise<string> {
    try {
      // In production, implement proper JWT authentication for DocuSign
      // This is a simplified version
      const response = await fetch('https://account-d.docusign.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(
            `${integrationConfig.esignature.docusign.integrationKey}:${integrationConfig.esignature.docusign.secretKey}`
          ).toString('base64')}`,
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          scope: 'signature',
        }),
      });

      const tokens = await response.json();
      return tokens.access_token;
    } catch (error) {
      console.error('Error getting DocuSign access token:', error);
      throw new Error('Failed to authenticate with DocuSign');
    }
  }

  private async makeDocuSignRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const accessToken = await this.getDocuSignAccessToken();
    
    const response = await fetch(`${integrationConfig.esignature.docusign.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`DocuSign API error: ${response.status} - ${error}`);
    }

    return response.json();
  }

  // Envelope Management
  async createEnvelope(data: {
    subject: string;
    message?: string;
    documents: Array<{
      name: string;
      document_base64: string;
    }>;
    recipients: Array<{
      email: string;
      name: string;
      role: 'signer' | 'cc';
      signing_order: number;
    }>;
    tenant_id: string;
    deal_id?: string;
    property_id?: string;
  }): Promise<ESignatureEnvelope> {
    try {
      // Prepare DocuSign envelope
      const envelopeDefinition = {
        emailSubject: data.subject,
        emailMessage: data.message,
        status: 'created',
        documents: data.documents.map((doc, index) => ({
          documentId: (index + 1).toString(),
          name: doc.name,
          documentBase64: doc.document_base64,
        })),
        recipients: {
          signers: data.recipients
            .filter(r => r.role === 'signer')
            .map((recipient, index) => ({
              recipientId: (index + 1).toString(),
              email: recipient.email,
              name: recipient.name,
              routingOrder: recipient.signing_order.toString(),
              tabs: {
                signHereTabs: [{
                  documentId: '1',
                  pageNumber: '1',
                  xPosition: '100',
                  yPosition: '100',
                }],
                dateSignedTabs: [{
                  documentId: '1',
                  pageNumber: '1',
                  xPosition: '300',
                  yPosition: '100',
                }],
              },
            })),
          carbonCopies: data.recipients
            .filter(r => r.role === 'cc')
            .map((recipient, index) => ({
              recipientId: (data.recipients.filter(r => r.role === 'signer').length + index + 1).toString(),
              email: recipient.email,
              name: recipient.name,
              routingOrder: recipient.signing_order.toString(),
            })),
        },
      };

      // Create envelope in DocuSign
      const docusignResponse = await this.makeDocuSignRequest(
        `/v2.1/accounts/${integrationConfig.esignature.docusign.accountId}/envelopes`,
        {
          method: 'POST',
          body: JSON.stringify(envelopeDefinition),
        }
      );

      // Store in our database
      const { data: envelope, error } = await supabase
        .from('esignature_envelopes')
        .insert({
          external_id: docusignResponse.envelopeId,
          provider: 'docusign',
          status: 'created',
          subject: data.subject,
          message: data.message,
          tenant_id: data.tenant_id,
          deal_id: data.deal_id,
          property_id: data.property_id,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Store documents
      for (let i = 0; i < data.documents.length; i++) {
        await supabase.from('esignature_documents').insert({
          envelope_id: envelope.id,
          external_document_id: (i + 1).toString(),
          name: data.documents[i].name,
          pages: 1, // Would be calculated from actual document
          created_at: new Date().toISOString(),
        });
      }

      // Store recipients
      for (let i = 0; i < data.recipients.length; i++) {
        const recipient = data.recipients[i];
        await supabase.from('esignature_recipients').insert({
          envelope_id: envelope.id,
          external_recipient_id: (i + 1).toString(),
          email: recipient.email,
          name: recipient.name,
          role: recipient.role,
          signing_order: recipient.signing_order,
          status: 'created',
          created_at: new Date().toISOString(),
        });
      }

      return this.getEnvelope(envelope.id);
    } catch (error) {
      console.error('Error creating envelope:', error);
      throw new Error('Failed to create envelope');
    }
  }

  async sendEnvelope(envelopeId: string): Promise<ESignatureEnvelope> {
    try {
      // Get envelope from database
      const { data: envelope, error } = await supabase
        .from('esignature_envelopes')
        .select('*')
        .eq('id', envelopeId)
        .single();

      if (error || !envelope) {
        throw new Error('Envelope not found');
      }

      // Send envelope via DocuSign
      await this.makeDocuSignRequest(
        `/v2.1/accounts/${integrationConfig.esignature.docusign.accountId}/envelopes/${envelope.external_id}`,
        {
          method: 'PUT',
          body: JSON.stringify({ status: 'sent' }),
        }
      );

      // Update status in database
      await supabase
        .from('esignature_envelopes')
        .update({
          status: 'sent',
          updated_at: new Date().toISOString(),
        })
        .eq('id', envelopeId);

      // Update recipients status
      await supabase
        .from('esignature_recipients')
        .update({
          status: 'sent',
          updated_at: new Date().toISOString(),
        })
        .eq('envelope_id', envelopeId);

      return this.getEnvelope(envelopeId);
    } catch (error) {
      console.error('Error sending envelope:', error);
      throw new Error('Failed to send envelope');
    }
  }

  async getEnvelope(envelopeId: string): Promise<ESignatureEnvelope> {
    try {
      const { data: envelope, error } = await supabase
        .from('esignature_envelopes')
        .select(`
          *,
          esignature_documents(*),
          esignature_recipients(*)
        `)
        .eq('id', envelopeId)
        .single();

      if (error || !envelope) {
        throw new Error('Envelope not found');
      }

      return {
        id: envelope.id,
        status: envelope.status,
        subject: envelope.subject,
        message: envelope.message,
        documents: envelope.esignature_documents.map((doc: any) => ({
          id: doc.id,
          name: doc.name,
          pages: doc.pages,
        })),
        recipients: envelope.esignature_recipients.map((recipient: any) => ({
          id: recipient.id,
          email: recipient.email,
          name: recipient.name,
          role: recipient.role,
          signing_order: recipient.signing_order,
          status: recipient.status,
          signed_at: recipient.signed_at,
          decline_reason: recipient.decline_reason,
        })),
        created_at: envelope.created_at,
        completed_at: envelope.completed_at,
        tenant_id: envelope.tenant_id,
        deal_id: envelope.deal_id,
        property_id: envelope.property_id,
      };
    } catch (error) {
      console.error('Error getting envelope:', error);
      throw new Error('Failed to get envelope');
    }
  }

  async getSigningUrl(envelopeId: string, recipientEmail: string): Promise<SigningUrlResponse> {
    try {
      const { data: envelope, error } = await supabase
        .from('esignature_envelopes')
        .select('external_id')
        .eq('id', envelopeId)
        .single();

      if (error || !envelope) {
        throw new Error('Envelope not found');
      }

      const { data: recipient, error: recipientError } = await supabase
        .from('esignature_recipients')
        .select('external_recipient_id')
        .eq('envelope_id', envelopeId)
        .eq('email', recipientEmail)
        .single();

      if (recipientError || !recipient) {
        throw new Error('Recipient not found');
      }

      // Get signing URL from DocuSign
      const response = await this.makeDocuSignRequest(
        `/v2.1/accounts/${integrationConfig.esignature.docusign.accountId}/envelopes/${envelope.external_id}/views/recipient`,
        {
          method: 'POST',
          body: JSON.stringify({
            returnUrl: `${import.meta.env.VITE_APP_URL || window.location.origin}/documents/signed`,
            authenticationMethod: 'email',
            email: recipientEmail,
            userName: 'Signer',
            recipientId: recipient.external_recipient_id,
          }),
        }
      );

      return {
        signing_url: response.url,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
      };
    } catch (error) {
      console.error('Error getting signing URL:', error);
      throw new Error('Failed to get signing URL');
    }
  }

  // Webhook handling for DocuSign events
  async handleWebhook(body: any): Promise<{ success: boolean; message?: string }> {
    try {
      const { envelopeId, envelopeSummary } = body;
      
      if (!envelopeId) {
        return { success: false, message: 'No envelope ID provided' };
      }

      // Get envelope from our database
      const { data: envelope, error } = await supabase
        .from('esignature_envelopes')
        .select('*')
        .eq('external_id', envelopeId)
        .single();

      if (error || !envelope) {
        console.warn(`Envelope ${envelopeId} not found in database`);
        return { success: true, message: 'Envelope not found, ignoring' };
      }

      // Update envelope status
      if (envelopeSummary?.status) {
        await supabase
          .from('esignature_envelopes')
          .update({
            status: envelopeSummary.status.toLowerCase(),
            completed_at: envelopeSummary.status === 'completed' ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', envelope.id);

        // If completed, update related document status
        if (envelopeSummary.status === 'completed' && envelope.deal_id) {
          await supabase
            .from('documents')
            .update({
              status: 'signed',
              signed_date: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('deal_id', envelope.deal_id)
            .eq('type', 'contract');
        }
      }

      // Update recipient statuses
      if (envelopeSummary?.recipients) {
        for (const recipientSummary of envelopeSummary.recipients) {
          await supabase
            .from('esignature_recipients')
            .update({
              status: recipientSummary.status?.toLowerCase(),
              signed_at: recipientSummary.signedDateTime,
              decline_reason: recipientSummary.declineReason,
              updated_at: new Date().toISOString(),
            })
            .eq('envelope_id', envelope.id)
            .eq('external_recipient_id', recipientSummary.recipientId);
        }
      }

      return { success: true, message: 'Webhook processed successfully' };
    } catch (error) {
      console.error('Error handling DocuSign webhook:', error);
      return { success: false, message: 'Webhook processing failed' };
    }
  }

  // Template Management
  async createTemplate(data: {
    name: string;
    description?: string;
    category: string;
    documents: Array<{
      name: string;
      document_base64: string;
    }>;
    roles: Array<{
      name: string;
      type: 'signer' | 'cc';
      signing_order: number;
    }>;
    tenant_id?: string;
  }): Promise<ESignatureTemplate> {
    try {
      // Create template in DocuSign
      const templateDefinition = {
        name: data.name,
        description: data.description,
        shared: false,
        documents: data.documents.map((doc, index) => ({
          documentId: (index + 1).toString(),
          name: doc.name,
          documentBase64: doc.document_base64,
        })),
        recipients: {
          signers: data.roles
            .filter(r => r.type === 'signer')
            .map((role, index) => ({
              recipientId: (index + 1).toString(),
              roleName: role.name,
              routingOrder: role.signing_order.toString(),
              tabs: {
                signHereTabs: [{
                  documentId: '1',
                  pageNumber: '1',
                  xPosition: '100',
                  yPosition: '100',
                }],
              },
            })),
          carbonCopies: data.roles
            .filter(r => r.type === 'cc')
            .map((role, index) => ({
              recipientId: (data.roles.filter(r => r.type === 'signer').length + index + 1).toString(),
              roleName: role.name,
              routingOrder: role.signing_order.toString(),
            })),
        },
      };

      const docusignResponse = await this.makeDocuSignRequest(
        `/v2.1/accounts/${integrationConfig.esignature.docusign.accountId}/templates`,
        {
          method: 'POST',
          body: JSON.stringify(templateDefinition),
        }
      );

      // Store in our database
      const { data: template, error } = await supabase
        .from('esignature_templates')
        .insert({
          external_id: docusignResponse.templateId,
          provider: 'docusign',
          name: data.name,
          description: data.description,
          category: data.category,
          tenant_id: data.tenant_id,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      return {
        id: template.id,
        name: template.name,
        description: template.description,
        category: template.category,
        documents: data.documents.map((doc, index) => ({
          id: (index + 1).toString(),
          name: doc.name,
        })),
        roles: data.roles,
        tenant_id: template.tenant_id,
      };
    } catch (error) {
      console.error('Error creating template:', error);
      throw new Error('Failed to create template');
    }
  }

  async createEnvelopeFromTemplate(data: {
    template_id: string;
    subject: string;
    message?: string;
    recipients: Array<{
      role_name: string;
      email: string;
      name: string;
    }>;
    tenant_id: string;
    deal_id?: string;
    property_id?: string;
  }): Promise<ESignatureEnvelope> {
    try {
      // Get template from database
      const { data: template, error } = await supabase
        .from('esignature_templates')
        .select('external_id')
        .eq('id', data.template_id)
        .single();

      if (error || !template) {
        throw new Error('Template not found');
      }

      // Create envelope from template in DocuSign
      const envelopeDefinition = {
        emailSubject: data.subject,
        emailMessage: data.message,
        status: 'created',
        templateId: template.external_id,
        templateRoles: data.recipients.map(recipient => ({
          roleName: recipient.role_name,
          email: recipient.email,
          name: recipient.name,
        })),
      };

      const docusignResponse = await this.makeDocuSignRequest(
        `/v2.1/accounts/${integrationConfig.esignature.docusign.accountId}/envelopes`,
        {
          method: 'POST',
          body: JSON.stringify(envelopeDefinition),
        }
      );

      // Store in our database
      const { data: envelope, error: envelopeError } = await supabase
        .from('esignature_envelopes')
        .insert({
          external_id: docusignResponse.envelopeId,
          provider: 'docusign',
          status: 'created',
          subject: data.subject,
          message: data.message,
          template_id: data.template_id,
          tenant_id: data.tenant_id,
          deal_id: data.deal_id,
          property_id: data.property_id,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (envelopeError) throw envelopeError;

      return this.getEnvelope(envelope.id);
    } catch (error) {
      console.error('Error creating envelope from template:', error);
      throw new Error('Failed to create envelope from template');
    }
  }

  // Download completed documents
  async downloadDocument(envelopeId: string, documentId: string): Promise<Buffer> {
    try {
      const { data: envelope, error } = await supabase
        .from('esignature_envelopes')
        .select('external_id')
        .eq('id', envelopeId)
        .single();

      if (error || !envelope) {
        throw new Error('Envelope not found');
      }

      const response = await fetch(
        `${integrationConfig.esignature.docusign.baseUrl}/v2.1/accounts/${integrationConfig.esignature.docusign.accountId}/envelopes/${envelope.external_id}/documents/${documentId}`,
        {
          headers: {
            'Authorization': `Bearer ${await this.getDocuSignAccessToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to download document');
      }

      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      console.error('Error downloading document:', error);
      throw new Error('Failed to download document');
    }
  }
}

export const esignatureService = new ESignatureService();
