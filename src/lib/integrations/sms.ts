import twilio from 'twilio';
import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

// Initialize Twilio
const twilioClient = twilio(
  integrationConfig.sms.twilio.accountSid,
  integrationConfig.sms.twilio.authToken
);

export interface SMSConsent {
  id: string;
  tenant_id: string;
  phone_number: string;
  client_id?: string;
  consented_at: string;
  consent_type: 'opt_in' | 'opt_out';
  source: 'website' | 'agent' | 'api' | 'import';
  ip_address?: string;
  user_agent?: string;
}

export interface SMSTemplate {
  id: string;
  name: string;
  content: string;
  variables: string[];
  category: 'notification' | 'reminder' | 'marketing' | 'system';
  tenant_id?: string;
}

export interface SMSSendRequest {
  to: string;
  message: string;
  template_id?: string;
  variables?: Record<string, any>;
  tenant_id: string;
  category?: string;
  scheduled_for?: Date;
}

export interface SMSSendResult {
  id: string;
  status: 'sent' | 'failed' | 'queued';
  error?: string;
}

export interface SMSRateLimit {
  phone_number: string;
  tenant_id: string;
  hour_count: number;
  day_count: number;
  month_count: number;
  last_reset_hour: string;
  last_reset_day: string;
  last_reset_month: string;
}

class SMSService {
  // Consent Management
  async recordConsent(data: {
    phone_number: string;
    tenant_id: string;
    client_id?: string;
    consent_type: 'opt_in' | 'opt_out';
    source: string;
    ip_address?: string;
    user_agent?: string;
  }): Promise<SMSConsent> {
    try {
      const { data: consent, error } = await supabase
        .from('sms_consent')
        .insert({
          ...data,
          consented_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Send confirmation SMS for opt-in
      if (data.consent_type === 'opt_in') {
        await this.sendConsentConfirmation(data.phone_number, data.tenant_id);
      }

      return consent;
    } catch (error) {
      console.error('Error recording SMS consent:', error);
      throw new Error('Failed to record SMS consent');
    }
  }

  async checkConsent(phoneNumber: string, tenantId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('sms_consent')
        .select('consent_type')
        .eq('phone_number', phoneNumber)
        .eq('tenant_id', tenantId)
        .order('consented_at', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) return false;
      return data.consent_type === 'opt_in';
    } catch (error) {
      console.error('Error checking SMS consent:', error);
      return false;
    }
  }

  private async sendConsentConfirmation(phoneNumber: string, tenantId: string) {
    try {
      await twilioClient.messages.create({
        body: 'Thank you for opting in to SMS notifications from DealHaven. Reply STOP to unsubscribe.',
        from: integrationConfig.sms.twilio.fromNumber,
        to: phoneNumber,
      });
    } catch (error) {
      console.error('Error sending consent confirmation:', error);
    }
  }

  // Rate Limiting
  async checkRateLimit(phoneNumber: string, tenantId: string): Promise<{ allowed: boolean; reason?: string }> {
    try {
      const { data, error } = await supabase
        .from('sms_rate_limits')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('tenant_id', tenantId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      const now = new Date();
      const currentHour = now.toISOString().slice(0, 13);
      const currentDay = now.toISOString().slice(0, 10);
      const currentMonth = now.toISOString().slice(0, 7);

      let rateLimit: SMSRateLimit;

      if (!data) {
        // Create new rate limit record
        const { data: newLimit, error: insertError } = await supabase
          .from('sms_rate_limits')
          .insert({
            phone_number: phoneNumber,
            tenant_id: tenantId,
            hour_count: 0,
            day_count: 0,
            month_count: 0,
            last_reset_hour: currentHour,
            last_reset_day: currentDay,
            last_reset_month: currentMonth,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        rateLimit = newLimit;
      } else {
        rateLimit = data;
      }

      // Reset counters if time periods have passed
      const updates: Partial<SMSRateLimit> = {};
      
      if (rateLimit.last_reset_hour !== currentHour) {
        updates.hour_count = 0;
        updates.last_reset_hour = currentHour;
      }
      
      if (rateLimit.last_reset_day !== currentDay) {
        updates.day_count = 0;
        updates.last_reset_day = currentDay;
      }
      
      if (rateLimit.last_reset_month !== currentMonth) {
        updates.month_count = 0;
        updates.last_reset_month = currentMonth;
      }

      if (Object.keys(updates).length > 0) {
        await supabase
          .from('sms_rate_limits')
          .update(updates)
          .eq('phone_number', phoneNumber)
          .eq('tenant_id', tenantId);
        
        Object.assign(rateLimit, updates);
      }

      // Check limits
      const config = integrationConfig.sms.rateLimiting;
      
      if ((rateLimit.hour_count || 0) >= config.maxPerHour) {
        return { allowed: false, reason: 'Hourly limit exceeded' };
      }
      
      if ((rateLimit.day_count || 0) >= config.maxPerDay) {
        return { allowed: false, reason: 'Daily limit exceeded' };
      }
      
      if ((rateLimit.month_count || 0) >= config.maxPerMonth) {
        return { allowed: false, reason: 'Monthly limit exceeded' };
      }

      return { allowed: true };
    } catch (error) {
      console.error('Error checking SMS rate limit:', error);
      return { allowed: false, reason: 'Rate limit check failed' };
    }
  }

  private async incrementRateLimit(phoneNumber: string, tenantId: string) {
    try {
      await supabase.rpc('increment_sms_rate_limit', {
        phone_number: phoneNumber,
        tenant_id: tenantId,
      });
    } catch (error) {
      console.error('Error incrementing rate limit:', error);
    }
  }

  // SMS Sending
  async sendSMS(request: SMSSendRequest): Promise<SMSSendResult> {
    try {
      // Check consent
      const hasConsent = await this.checkConsent(request.to, request.tenant_id);
      if (!hasConsent) {
        return {
          id: 'failed',
          status: 'failed',
          error: 'No SMS consent for this phone number',
        };
      }

      // Check rate limiting
      const rateLimitCheck = await this.checkRateLimit(request.to, request.tenant_id);
      if (!rateLimitCheck.allowed) {
        return {
          id: 'failed',
          status: 'failed',
          error: `Rate limit exceeded: ${rateLimitCheck.reason}`,
        };
      }

      let message = request.message;

      // Apply template if specified
      if (request.template_id) {
        const template = await this.getTemplate(request.template_id);
        if (template) {
          message = this.processTemplate(template.content, request.variables || {});
        }
      }

      // Send SMS via Twilio
      const twilioMessage = await twilioClient.messages.create({
        body: message,
        from: integrationConfig.sms.twilio.fromNumber,
        to: request.to,
        scheduleType: request.scheduled_for ? 'fixed' : undefined,
        sendAt: request.scheduled_for,
      });

      // Increment rate limit
      await this.incrementRateLimit(request.to, request.tenant_id);

      // Log SMS
      await this.logSMS(request, {
        id: twilioMessage.sid,
        status: 'sent',
      });

      return {
        id: twilioMessage.sid,
        status: 'sent',
      };
    } catch (error) {
      console.error('Error sending SMS:', error);
      
      const failedResult: SMSSendResult = {
        id: 'failed',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      await this.logSMS(request, failedResult);
      return failedResult;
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

  private async logSMS(request: SMSSendRequest, result: SMSSendResult) {
    try {
      await supabase.from('sms_logs').insert({
        tenant_id: request.tenant_id,
        message_id: result.id,
        to_phone: request.to,
        message: request.message,
        template_id: request.template_id,
        status: result.status,
        error_message: result.error,
        category: request.category,
        scheduled_for: request.scheduled_for?.toISOString(),
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error logging SMS:', error);
    }
  }

  async getTemplate(templateId: string): Promise<SMSTemplate | null> {
    try {
      const { data, error } = await supabase
        .from('sms_templates')
        .select('*')
        .eq('id', templateId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching SMS template:', error);
      return null;
    }
  }

  // Pre-built SMS notifications
  async sendAppointmentReminder(data: {
    to: string;
    client_name: string;
    appointment_date: string;
    appointment_time: string;
    agent_name: string;
    property_address: string;
    tenant_id: string;
  }): Promise<SMSSendResult> {
    return this.sendSMS({
      to: data.to,
      message: `Hi ${data.client_name}, reminder: Property showing ${data.appointment_date} at ${data.appointment_time} for ${data.property_address}. Contact ${data.agent_name} with questions.`,
      tenant_id: data.tenant_id,
      category: 'reminder',
    });
  }

  async sendDocumentNotification(data: {
    to: string;
    client_name: string;
    document_name: string;
    signing_url: string;
    tenant_id: string;
  }): Promise<SMSSendResult> {
    return this.sendSMS({
      to: data.to,
      message: `Hi ${data.client_name}, please sign ${data.document_name}: ${data.signing_url}`,
      tenant_id: data.tenant_id,
      category: 'document',
    });
  }

  async sendPropertyAlert(data: {
    to: string;
    client_name: string;
    property_address: string;
    price: number;
    property_url: string;
    tenant_id: string;
  }): Promise<SMSSendResult> {
    const formattedPrice = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(data.price);

    return this.sendSMS({
      to: data.to,
      message: `Hi ${data.client_name}, new property match: ${data.property_address} - ${formattedPrice}. View: ${data.property_url}`,
      tenant_id: data.tenant_id,
      category: 'alert',
    });
  }

  // Handle Twilio webhooks for delivery status, opt-outs, etc.
  async handleWebhook(body: any): Promise<{ success: boolean; message?: string }> {
    try {
      const { MessageSid, MessageStatus, To, Body } = body;

      // Handle delivery status updates
      if (MessageSid && MessageStatus) {
        await supabase
          .from('sms_logs')
          .update({
            status: MessageStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('message_id', MessageSid);
      }

      // Handle STOP/opt-out messages
      if (Body && ['STOP', 'UNSUBSCRIBE', 'QUIT', 'END', 'CANCEL'].includes(Body.toUpperCase())) {
        await this.recordConsent({
          phone_number: To,
          tenant_id: 'system', // You'd extract this from context
          consent_type: 'opt_out',
          source: 'sms_reply',
        });

        return { success: true, message: 'Opt-out processed' };
      }

      return { success: true };
    } catch (error) {
      console.error('Error handling SMS webhook:', error);
      return { success: false, message: 'Webhook processing failed' };
    }
  }
}

export const smsService = new SMSService();
