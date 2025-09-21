// Marketing automation integrations for HubSpot, Zapier, and other platforms

// Types moved here to avoid circular dependency
export interface LeadCaptureData {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  message?: string;
  source: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  page_url?: string;
  referrer?: string;
}

export interface DemoRequestData {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  employees?: string;
  industry?: string;
  use_case?: string;
  timeline?: string;
  budget?: string;
  preferred_time?: string;
  time_zone?: string;
  demo_type: 'live' | 'recorded' | 'trial';
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export interface NewsletterSubscriptionData {
  email: string;
  name?: string;
  preferences?: string[];
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export interface HubSpotConfig {
  apiKey: string;
  portalId: string;
  enabled: boolean;
}

export interface ZapierConfig {
  webhookUrl: string;
  enabled: boolean;
}

export interface MailchimpConfig {
  apiKey: string;
  listId: string;
  enabled: boolean;
}

export interface MarketingAutomationConfig {
  hubspot: HubSpotConfig;
  zapier: ZapierConfig;
  mailchimp: MailchimpConfig;
  googleAnalytics: {
    trackingId: string;
    enabled: boolean;
  };
  facebook: {
    pixelId: string;
    enabled: boolean;
  };
}

export interface IntegrationResult {
  success: boolean;
  integrations: {
    hubspot?: { success: boolean; contactId?: string; error?: string };
    zapier?: { success: boolean; error?: string };
    mailchimp?: { success: boolean; subscriberId?: string; error?: string };
    analytics?: { success: boolean; error?: string };
  };
}

// Marketing automation manager
export class MarketingAutomationManager {
  private config: MarketingAutomationConfig;

  constructor(config: MarketingAutomationConfig) {
    this.config = config;
  }

  // Process lead through all enabled integrations
  async processLead(leadData: LeadCaptureData | DemoRequestData, leadType: 'lead' | 'demo'): Promise<IntegrationResult> {
    const results: IntegrationResult = {
      success: true,
      integrations: {},
    };

    // Process HubSpot
    if (this.config.hubspot.enabled) {
      try {
        const hubspotResult = await this.sendToHubSpot(leadData, leadType);
        results.integrations.hubspot = hubspotResult;
      } catch (error) {
        results.integrations.hubspot = {
          success: false,
          error: error instanceof Error ? error.message : 'HubSpot integration failed',
        };
        results.success = false;
      }
    }

    // Process Zapier webhook
    if (this.config.zapier.enabled) {
      try {
        const zapierResult = await this.sendToZapier(leadData, leadType);
        results.integrations.zapier = zapierResult;
      } catch (error) {
        results.integrations.zapier = {
          success: false,
          error: error instanceof Error ? error.message : 'Zapier integration failed',
        };
      }
    }

    // Process Mailchimp (for newsletter signups)
    if (this.config.mailchimp.enabled && 'email' in leadData) {
      try {
        const mailchimpResult = await this.sendToMailchimp({
          email: leadData.email,
          name: leadData.name,
        });
        results.integrations.mailchimp = mailchimpResult;
      } catch (error) {
        results.integrations.mailchimp = {
          success: false,
          error: error instanceof Error ? error.message : 'Mailchimp integration failed',
        };
      }
    }

    // Track with analytics
    if (this.config.googleAnalytics.enabled || this.config.facebook.enabled) {
      try {
        const analyticsResult = await this.trackWithAnalytics(leadData, leadType);
        results.integrations.analytics = analyticsResult;
      } catch (error) {
        results.integrations.analytics = {
          success: false,
          error: error instanceof Error ? error.message : 'Analytics tracking failed',
        };
      }
    }

    return results;
  }

  // Process newsletter subscription
  async processNewsletterSubscription(data: NewsletterSubscriptionData): Promise<IntegrationResult> {
    const results: IntegrationResult = {
      success: true,
      integrations: {},
    };

    // Send to Mailchimp
    if (this.config.mailchimp.enabled) {
      try {
        const mailchimpResult = await this.sendToMailchimp(data);
        results.integrations.mailchimp = mailchimpResult;
      } catch (error) {
        results.integrations.mailchimp = {
          success: false,
          error: error instanceof Error ? error.message : 'Mailchimp integration failed',
        };
        results.success = false;
      }
    }

    // Send to HubSpot as contact
    if (this.config.hubspot.enabled) {
      try {
        const hubspotResult = await this.sendToHubSpot(data, 'newsletter');
        results.integrations.hubspot = hubspotResult;
      } catch (error) {
        results.integrations.hubspot = {
          success: false,
          error: error instanceof Error ? error.message : 'HubSpot integration failed',
        };
      }
    }

    return results;
  }

  // HubSpot integration
  private async sendToHubSpot(data: any, type: string): Promise<{ success: boolean; contactId?: string; error?: string }> {
    const { apiKey, portalId } = this.config.hubspot;

    // Prepare HubSpot contact properties
    const properties = this.mapToHubSpotProperties(data, type);

    const hubspotData = {
      properties,
    };

    try {
      const response = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(hubspotData),
      });

      if (!response.ok) {
        // Try to update existing contact if creation failed due to duplicate email
        if (response.status === 409) {
          return this.updateHubSpotContact(data.email, properties);
        }
        throw new Error(`HubSpot API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      return {
        success: true,
        contactId: result.id,
      };

    } catch (error) {
      console.error('HubSpot integration error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown HubSpot error',
      };
    }
  }

  // Update existing HubSpot contact
  private async updateHubSpotContact(email: string, properties: any): Promise<{ success: boolean; contactId?: string; error?: string }> {
    try {
      // First, find the contact by email
      const searchResponse = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/search`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.hubspot.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filterGroups: [{
            filters: [{
              propertyName: 'email',
              operator: 'EQ',
              value: email,
            }],
          }],
        }),
      });

      if (!searchResponse.ok) {
        throw new Error(`HubSpot search error: ${searchResponse.status}`);
      }

      const searchResult = await searchResponse.json();
      if (searchResult.results.length === 0) {
        throw new Error('Contact not found');
      }

      const contactId = searchResult.results[0].id;

      // Update the contact
      const updateResponse = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/${contactId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.config.hubspot.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ properties }),
      });

      if (!updateResponse.ok) {
        throw new Error(`HubSpot update error: ${updateResponse.status}`);
      }

      return {
        success: true,
        contactId,
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown update error',
      };
    }
  }

  // Map data to HubSpot properties
  private mapToHubSpotProperties(data: any, type: string): Record<string, string> {
    const properties: Record<string, string> = {
      email: data.email || '',
      firstname: data.name?.split(' ')[0] || '',
      lastname: data.name?.split(' ').slice(1).join(' ') || '',
      company: data.company || '',
      phone: data.phone || '',
      website: data.website || '',
      lead_source: data.source || 'website',
      lead_type: type,
    };

    // Add UTM parameters
    if (data.utm_source) properties.utm_source = data.utm_source;
    if (data.utm_medium) properties.utm_medium = data.utm_medium;
    if (data.utm_campaign) properties.utm_campaign = data.utm_campaign;
    if (data.utm_content) properties.utm_content = data.utm_content;

    // Add demo-specific properties
    if (type === 'demo' && 'company_size' in data) {
      properties.company_size = data.company_size || '';
      properties.industry = data.industry || '';
      properties.current_crm = data.current_crm || '';
      properties.preferred_demo_time = data.preferred_time || '';
    }

    // Remove empty properties
    Object.keys(properties).forEach(key => {
      if (!properties[key]) {
        delete properties[key];
      }
    });

    return properties;
  }

  // Zapier webhook integration
  private async sendToZapier(data: any, type: string): Promise<{ success: boolean; error?: string }> {
    const { webhookUrl } = this.config.zapier;

    const zapierData = {
      ...data,
      lead_type: type,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(zapierData),
      });

      if (!response.ok) {
        throw new Error(`Zapier webhook error: ${response.status} ${response.statusText}`);
      }

      return { success: true };

    } catch (error) {
      console.error('Zapier integration error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown Zapier error',
      };
    }
  }

  // Mailchimp integration
  private async sendToMailchimp(data: { email: string; name?: string }): Promise<{ success: boolean; subscriberId?: string; error?: string }> {
    const { apiKey, listId } = this.config.mailchimp;

    // Extract data center from API key
    const dataCenter = apiKey.split('-')[1];
    const url = `https://${dataCenter}.api.mailchimp.com/3.0/lists/${listId}/members`;

    const mailchimpData = {
      email_address: data.email,
      status: 'subscribed',
      merge_fields: {
        FNAME: data.name?.split(' ')[0] || '',
        LNAME: data.name?.split(' ').slice(1).join(' ') || '',
      },
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`anystring:${apiKey}`)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mailchimpData),
      });

      if (!response.ok) {
        // Handle already subscribed
        if (response.status === 400) {
          const errorData = await response.json();
          if (errorData.title === 'Member Exists') {
            return { success: true, subscriberId: errorData.detail };
          }
        }
        throw new Error(`Mailchimp API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      return {
        success: true,
        subscriberId: result.id,
      };

    } catch (error) {
      console.error('Mailchimp integration error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown Mailchimp error',
      };
    }
  }

  // Analytics tracking
  private async trackWithAnalytics(data: any, type: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Google Analytics 4 tracking
      if (this.config.googleAnalytics.enabled && typeof gtag !== 'undefined') {
        gtag('event', 'lead_generation', {
          event_category: 'Lead Generation',
          event_label: type,
          lead_source: data.source || 'website',
          custom_map: {
            lead_type: type,
            utm_source: data.utm_source,
            utm_campaign: data.utm_campaign,
          },
        });
      }

      // Facebook Pixel tracking
      if (this.config.facebook.enabled && typeof fbq !== 'undefined') {
        fbq('track', 'Lead', {
          content_name: type,
          content_category: 'Lead Generation',
          value: type === 'demo' ? 50 : 25, // Assign values to lead types
          currency: 'USD',
        });
      }

      return { success: true };

    } catch (error) {
      console.error('Analytics tracking error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Analytics tracking failed',
      };
    }
  }

  // Update configuration
  updateConfig(newConfig: Partial<MarketingAutomationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // Test integrations
  async testIntegrations(): Promise<Record<string, { success: boolean; error?: string }>> {
    const results: Record<string, { success: boolean; error?: string }> = {};

    // Test HubSpot
    if (this.config.hubspot.enabled) {
      try {
        const response = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts?limit=1`, {
          headers: {
            'Authorization': `Bearer ${this.config.hubspot.apiKey}`,
          },
        });
        results.hubspot = { success: response.ok };
        if (!response.ok) {
          results.hubspot.error = `Status: ${response.status}`;
        }
      } catch (error) {
        results.hubspot = {
          success: false,
          error: error instanceof Error ? error.message : 'Connection failed',
        };
      }
    }

    // Test Zapier
    if (this.config.zapier.enabled) {
      try {
        const response = await fetch(this.config.zapier.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ test: true }),
        });
        results.zapier = { success: response.ok };
        if (!response.ok) {
          results.zapier.error = `Status: ${response.status}`;
        }
      } catch (error) {
        results.zapier = {
          success: false,
          error: error instanceof Error ? error.message : 'Connection failed',
        };
      }
    }

    // Test Mailchimp
    if (this.config.mailchimp.enabled) {
      try {
        const dataCenter = this.config.mailchimp.apiKey.split('-')[1];
        const response = await fetch(`https://${dataCenter}.api.mailchimp.com/3.0/lists/${this.config.mailchimp.listId}`, {
          headers: {
            'Authorization': `Basic ${btoa(`anystring:${this.config.mailchimp.apiKey}`)}`,
          },
        });
        results.mailchimp = { success: response.ok };
        if (!response.ok) {
          results.mailchimp.error = `Status: ${response.status}`;
        }
      } catch (error) {
        results.mailchimp = {
          success: false,
          error: error instanceof Error ? error.message : 'Connection failed',
        };
      }
    }

    return results;
  }
}

// Default configuration
const defaultConfig: MarketingAutomationConfig = {
  hubspot: {
    apiKey: import.meta.env.VITE_HUBSPOT_API_KEY || '',
    portalId: import.meta.env.VITE_HUBSPOT_PORTAL_ID || '',
    enabled: Boolean(import.meta.env.VITE_HUBSPOT_API_KEY),
  },
  zapier: {
    webhookUrl: import.meta.env.VITE_ZAPIER_WEBHOOK_URL || '',
    enabled: Boolean(import.meta.env.VITE_ZAPIER_WEBHOOK_URL),
  },
  mailchimp: {
    apiKey: import.meta.env.VITE_MAILCHIMP_API_KEY || '',
    listId: import.meta.env.VITE_MAILCHIMP_LIST_ID || '',
    enabled: Boolean(import.meta.env.VITE_MAILCHIMP_API_KEY),
  },
  googleAnalytics: {
    trackingId: import.meta.env.VITE_GA_TRACKING_ID || '',
    enabled: Boolean(import.meta.env.VITE_GA_TRACKING_ID),
  },
  facebook: {
    pixelId: import.meta.env.VITE_FACEBOOK_PIXEL_ID || '',
    enabled: Boolean(import.meta.env.VITE_FACEBOOK_PIXEL_ID),
  },
};

// Export singleton
export const marketingAutomationManager = new MarketingAutomationManager(defaultConfig);
