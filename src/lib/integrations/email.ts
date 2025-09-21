import { Resend } from 'resend';
import sgMail from '@sendgrid/mail';
import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

// Initialize providers
const resend = new Resend(integrationConfig.email.resend.apiKey);
sgMail.setApiKey(integrationConfig.email.sendgrid.apiKey);

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html_content: string;
  text_content?: string;
  variables: string[];
  category: 'notification' | 'marketing' | 'transactional' | 'system';
  tenant_id?: string;
}

export interface EmailSendRequest {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  template_id?: string;
  variables?: Record<string, any>;
  from_name?: string;
  from_email?: string;
  tenant_id: string;
  category?: string;
  tags?: string[];
}

export interface EmailSendResult {
  id: string;
  status: 'sent' | 'failed';
  provider: 'resend' | 'sendgrid';
  error?: string;
}

class EmailService {
  private getFromAddress(tenant_id?: string, from_name?: string): { name: string; email: string } {
    // In production, you'd fetch tenant-specific sender domains
    const name = from_name || 'DealHaven CRM';
    const email = integrationConfig.email.provider === 'resend' 
      ? `noreply@${integrationConfig.email.resend.fromDomain}`
      : integrationConfig.email.sendgrid.fromEmail;
    
    return { name, email };
  }

  async sendEmail(request: EmailSendRequest): Promise<EmailSendResult> {
    try {
      let result: EmailSendResult;

      if (integrationConfig.email.provider === 'resend') {
        result = await this.sendWithResend(request);
      } else {
        result = await this.sendWithSendGrid(request);
      }

      // Log email in database
      await this.logEmail(request, result);

      return result;
    } catch (error) {
      console.error('Error sending email:', error);
      const failedResult: EmailSendResult = {
        id: 'failed',
        status: 'failed',
        provider: integrationConfig.email.provider as any,
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      await this.logEmail(request, failedResult);
      return failedResult;
    }
  }

  private async sendWithResend(request: EmailSendRequest): Promise<EmailSendResult> {
    const from = this.getFromAddress(request.tenant_id, request.from_name);
    
    let html = request.html;
    let subject = request.subject;

    // Apply template if specified
    if (request.template_id) {
      const template = await this.getTemplate(request.template_id);
      if (template) {
        html = this.processTemplate(template.html_content, request.variables || {});
        subject = this.processTemplate(template.subject, request.variables || {});
      }
    }

    const response = await resend.emails.send({
      from: `${from.name} <${from.email}>`,
      to: Array.isArray(request.to) ? request.to : [request.to],
      subject,
      html,
      text: request.text,
      tags: request.tags ? request.tags.map(tag => ({ name: tag, value: 'true' })) : undefined,
    });

    return {
      id: response.data?.id || 'unknown',
      status: 'sent',
      provider: 'resend',
    };
  }

  private async sendWithSendGrid(request: EmailSendRequest): Promise<EmailSendResult> {
    const from = this.getFromAddress(request.tenant_id, request.from_name);
    
    let html = request.html;
    let subject = request.subject;

    // Apply template if specified
    if (request.template_id) {
      const template = await this.getTemplate(request.template_id);
      if (template) {
        html = this.processTemplate(template.html_content, request.variables || {});
        subject = this.processTemplate(template.subject, request.variables || {});
      }
    }

    const msg = {
      to: Array.isArray(request.to) ? request.to : [request.to],
      from: {
        email: from.email,
        name: from.name,
      },
      subject,
      html,
      text: request.text,
      categories: request.tags,
      customArgs: {
        tenant_id: request.tenant_id,
        category: request.category || 'general',
      },
    };

    const response = await sgMail.send(msg);
    
    return {
      id: response[0].headers['x-message-id'] || 'unknown',
      status: 'sent',
      provider: 'sendgrid',
    };
  }

  private async logEmail(request: EmailSendRequest, result: EmailSendResult) {
    try {
      await supabase.from('email_logs').insert({
        tenant_id: request.tenant_id,
        email_id: result.id,
        provider: result.provider,
        to_email: Array.isArray(request.to) ? request.to.join(',') : request.to,
        subject: request.subject,
        template_id: request.template_id,
        status: result.status,
        error_message: result.error,
        tags: request.tags,
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error logging email:', error);
    }
  }

  private processTemplate(template: string, variables: Record<string, any>): string {
    let processed = template;
    
    // Replace variables in format {{variable_name}}
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      processed = processed.replace(regex, String(value));
    });

    return processed;
  }

  async getTemplate(templateId: string): Promise<EmailTemplate | null> {
    try {
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .eq('id', templateId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching email template:', error);
      return null;
    }
  }

  async createTemplate(template: Omit<EmailTemplate, 'id'>): Promise<EmailTemplate> {
    try {
      const { data, error } = await supabase
        .from('email_templates')
        .insert({
          ...template,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating email template:', error);
      throw new Error('Failed to create email template');
    }
  }

  // Pre-built templates for common CRM scenarios
  async sendWelcomeEmail(data: {
    to: string;
    client_name: string;
    agent_name: string;
    tenant_id: string;
  }): Promise<EmailSendResult> {
    return this.sendEmail({
      to: data.to,
      subject: `Welcome to DealHaven, ${data.client_name}!`,
      template_id: 'welcome_client',
      variables: {
        client_name: data.client_name,
        agent_name: data.agent_name,
        support_email: 'support@dealhaven.com',
      },
      tenant_id: data.tenant_id,
      category: 'welcome',
      tags: ['welcome', 'client'],
    });
  }

  async sendDocumentSigningNotification(data: {
    to: string;
    client_name: string;
    document_name: string;
    signing_url: string;
    agent_name: string;
    tenant_id: string;
  }): Promise<EmailSendResult> {
    return this.sendEmail({
      to: data.to,
      subject: `Please sign: ${data.document_name}`,
      template_id: 'document_signing',
      variables: {
        client_name: data.client_name,
        document_name: data.document_name,
        signing_url: data.signing_url,
        agent_name: data.agent_name,
      },
      tenant_id: data.tenant_id,
      category: 'document',
      tags: ['document', 'signature'],
    });
  }

  async sendAppointmentReminder(data: {
    to: string;
    client_name: string;
    appointment_date: string;
    appointment_time: string;
    property_address: string;
    agent_name: string;
    agent_phone: string;
    tenant_id: string;
  }): Promise<EmailSendResult> {
    return this.sendEmail({
      to: data.to,
      subject: `Reminder: Property Showing Tomorrow`,
      template_id: 'appointment_reminder',
      variables: data,
      tenant_id: data.tenant_id,
      category: 'reminder',
      tags: ['appointment', 'reminder'],
    });
  }

  async sendInvoiceNotification(data: {
    to: string;
    client_name: string;
    invoice_number: string;
    amount: number;
    due_date: string;
    payment_url: string;
    tenant_id: string;
  }): Promise<EmailSendResult> {
    return this.sendEmail({
      to: data.to,
      subject: `Invoice ${data.invoice_number} - Payment Due`,
      template_id: 'invoice_notification',
      variables: {
        ...data,
        formatted_amount: new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
        }).format(data.amount),
      },
      tenant_id: data.tenant_id,
      category: 'billing',
      tags: ['invoice', 'payment'],
    });
  }

  async sendPropertyAlert(data: {
    to: string;
    client_name: string;
    property_address: string;
    property_price: number;
    property_url: string;
    agent_name: string;
    tenant_id: string;
  }): Promise<EmailSendResult> {
    return this.sendEmail({
      to: data.to,
      subject: `New Property Alert: ${data.property_address}`,
      template_id: 'property_alert',
      variables: {
        ...data,
        formatted_price: new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
        }).format(data.property_price),
      },
      tenant_id: data.tenant_id,
      category: 'alert',
      tags: ['property', 'alert'],
    });
  }

  // Bulk email sending for marketing campaigns
  async sendBulkEmail(data: {
    recipients: Array<{ email: string; variables?: Record<string, any> }>;
    template_id: string;
    tenant_id: string;
    campaign_name?: string;
  }): Promise<{ sent: number; failed: number; results: EmailSendResult[] }> {
    const results: EmailSendResult[] = [];
    let sent = 0;
    let failed = 0;

    for (const recipient of data.recipients) {
      try {
        const result = await this.sendEmail({
          to: recipient.email,
          subject: '', // Will be filled from template
          template_id: data.template_id,
          variables: recipient.variables,
          tenant_id: data.tenant_id,
          category: 'marketing',
          tags: ['bulk', data.campaign_name || 'campaign'],
        });

        results.push(result);
        
        if (result.status === 'sent') {
          sent++;
        } else {
          failed++;
        }

        // Rate limiting - wait between sends
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        failed++;
        results.push({
          id: 'failed',
          status: 'failed',
          provider: integrationConfig.email.provider as any,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return { sent, failed, results };
  }
}

export const emailService = new EmailService();
