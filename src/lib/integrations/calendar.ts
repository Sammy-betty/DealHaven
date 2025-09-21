import { google } from 'googleapis';
import { Client } from '@microsoft/microsoft-graph-client';
import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  location?: string;
  attendees?: string[];
  external_id?: string;
  provider: 'google' | 'outlook';
  tenant_id: string;
  agent_id: string;
  client_id?: string;
  property_id?: string;
}

export interface CalendarIntegration {
  id: string;
  tenant_id: string;
  agent_id: string;
  provider: 'google' | 'outlook';
  access_token: string;
  refresh_token: string;
  token_expires_at: string;
  calendar_id: string;
  is_active: boolean;
}

export interface CalendarSyncResult {
  synced_events: number;
  created_events: number;
  updated_events: number;
  deleted_events: number;
  errors: string[];
}

class CalendarService {
  // OAuth Authentication
  async getGoogleAuthUrl(tenantId: string, agentId: string): Promise<string> {
    const oauth2Client = new google.auth.OAuth2(
      integrationConfig.calendar.google.clientId,
      integrationConfig.calendar.google.clientSecret,
      integrationConfig.calendar.google.redirectUri
    );

    const scopes = [
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/calendar.readonly',
    ];

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      state: JSON.stringify({ tenant_id: tenantId, agent_id: agentId, provider: 'google' }),
      prompt: 'consent',
    });

    return authUrl;
  }

  async getOutlookAuthUrl(tenantId: string, agentId: string): Promise<string> {
    const scopes = ['https://graph.microsoft.com/calendars.readwrite'];
    const state = JSON.stringify({ tenant_id: tenantId, agent_id: agentId, provider: 'outlook' });
    
    const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
      `client_id=${integrationConfig.calendar.outlook.clientId}&` +
      `response_type=code&` +
      `redirect_uri=${encodeURIComponent(integrationConfig.calendar.outlook.redirectUri)}&` +
      `scope=${encodeURIComponent(scopes.join(' '))}&` +
      `state=${encodeURIComponent(state)}&` +
      `response_mode=query`;

    return authUrl;
  }

  async handleGoogleCallback(code: string, state: string): Promise<CalendarIntegration> {
    try {
      const { tenant_id, agent_id } = JSON.parse(state);

      const oauth2Client = new google.auth.OAuth2(
        integrationConfig.calendar.google.clientId,
        integrationConfig.calendar.google.clientSecret,
        integrationConfig.calendar.google.redirectUri
      );

      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      // Get calendar info
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      const calendarList = await calendar.calendarList.list();
      const primaryCalendar = calendarList.data.items?.find(cal => cal.primary);

      if (!primaryCalendar) {
        throw new Error('No primary calendar found');
      }

      // Store integration
      const { data, error } = await supabase
        .from('calendar_integrations')
        .insert({
          tenant_id,
          agent_id,
          provider: 'google',
          access_token: tokens.access_token!,
          refresh_token: tokens.refresh_token!,
          token_expires_at: new Date(tokens.expiry_date!).toISOString(),
          calendar_id: primaryCalendar.id!,
          is_active: true,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error handling Google calendar callback:', error);
      throw new Error('Failed to connect Google calendar');
    }
  }

  async handleOutlookCallback(code: string, state: string): Promise<CalendarIntegration> {
    try {
      const { tenant_id, agent_id } = JSON.parse(state);

      // Exchange code for tokens
      const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: integrationConfig.calendar.outlook.clientId,
          client_secret: integrationConfig.calendar.outlook.clientSecret,
          code,
          redirect_uri: integrationConfig.calendar.outlook.redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const tokens = await tokenResponse.json();

      if (!tokens.access_token) {
        throw new Error('Failed to get access token');
      }

      // Store integration
      const { data, error } = await supabase
        .from('calendar_integrations')
        .insert({
          tenant_id,
          agent_id,
          provider: 'outlook',
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
          calendar_id: 'primary',
          is_active: true,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error handling Outlook calendar callback:', error);
      throw new Error('Failed to connect Outlook calendar');
    }
  }

  // Event Management
  async createEvent(eventData: Omit<CalendarEvent, 'id' | 'external_id'>): Promise<CalendarEvent> {
    try {
      // Get integration for the agent
      const { data: integration, error } = await supabase
        .from('calendar_integrations')
        .select('*')
        .eq('tenant_id', eventData.tenant_id)
        .eq('agent_id', eventData.agent_id)
        .eq('is_active', true)
        .single();

      if (error || !integration) {
        throw new Error('No active calendar integration found');
      }

      let externalEvent;
      if (integration.provider === 'google') {
        externalEvent = await this.createGoogleEvent(integration, eventData);
      } else {
        externalEvent = await this.createOutlookEvent(integration, eventData);
      }

      // Store in our database
      const { data: createdEvent, error: dbError } = await supabase
        .from('calendar_events')
        .insert({
          ...eventData,
          external_id: externalEvent.id,
          provider: integration.provider,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (dbError) throw dbError;
      return createdEvent;
    } catch (error) {
      console.error('Error creating calendar event:', error);
      throw new Error('Failed to create calendar event');
    }
  }

  private async createGoogleEvent(integration: CalendarIntegration, eventData: Omit<CalendarEvent, 'id' | 'external_id' | 'provider'>): Promise<{ id: string }> {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({
      access_token: integration.access_token,
      refresh_token: integration.refresh_token,
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const event = {
      summary: eventData.title,
      description: eventData.description,
      location: eventData.location,
      start: {
        dateTime: eventData.start_time,
        timeZone: 'America/New_York', // Should be configurable per tenant
      },
      end: {
        dateTime: eventData.end_time,
        timeZone: 'America/New_York',
      },
      attendees: eventData.attendees?.map(email => ({ email })),
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 }, // 1 day before
          { method: 'popup', minutes: 30 }, // 30 minutes before
        ],
      },
    };

    const response = await calendar.events.insert({
      calendarId: integration.calendar_id,
      requestBody: event,
      sendUpdates: 'all',
    });

    return { id: response.data.id! };
  }

  private async createOutlookEvent(integration: CalendarIntegration, eventData: Omit<CalendarEvent, 'id' | 'external_id' | 'provider'>): Promise<{ id: string }> {
    const client = Client.init({
      authProvider: {
        getAccessToken: async () => integration.access_token,
      },
    });

    const event = {
      subject: eventData.title,
      body: {
        contentType: 'text',
        content: eventData.description || '',
      },
      start: {
        dateTime: eventData.start_time,
        timeZone: 'Eastern Standard Time',
      },
      end: {
        dateTime: eventData.end_time,
        timeZone: 'Eastern Standard Time',
      },
      location: {
        displayName: eventData.location || '',
      },
      attendees: eventData.attendees?.map(email => ({
        emailAddress: { address: email },
      })),
    };

    const response = await client.api('/me/events').post(event);
    return { id: response.id };
  }

  async updateEvent(eventId: string, updates: Partial<CalendarEvent>): Promise<CalendarEvent> {
    try {
      // Get existing event
      const { data: existingEvent, error } = await supabase
        .from('calendar_events')
        .select('*, calendar_integrations(*)')
        .eq('id', eventId)
        .single();

      if (error || !existingEvent) {
        throw new Error('Event not found');
      }

      const integration = existingEvent.calendar_integrations;

      // Update external calendar
      if (integration.provider === 'google') {
        await this.updateGoogleEvent(integration, existingEvent.external_id, updates);
      } else {
        await this.updateOutlookEvent(integration, existingEvent.external_id, updates);
      }

      // Update in our database
      const { data: updatedEvent, error: dbError } = await supabase
        .from('calendar_events')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', eventId)
        .select()
        .single();

      if (dbError) throw dbError;
      return updatedEvent;
    } catch (error) {
      console.error('Error updating calendar event:', error);
      throw new Error('Failed to update calendar event');
    }
  }

  private async updateGoogleEvent(integration: CalendarIntegration, externalId: string, updates: Partial<CalendarEvent>) {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({
      access_token: integration.access_token,
      refresh_token: integration.refresh_token,
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const event: any = {};
    if (updates.title) event.summary = updates.title;
    if (updates.description) event.description = updates.description;
    if (updates.location) event.location = updates.location;
    if (updates.start_time) event.start = { dateTime: updates.start_time, timeZone: 'America/New_York' };
    if (updates.end_time) event.end = { dateTime: updates.end_time, timeZone: 'America/New_York' };
    if (updates.attendees) event.attendees = updates.attendees.map(email => ({ email }));

    await calendar.events.update({
      calendarId: integration.calendar_id,
      eventId: externalId,
      requestBody: event,
      sendUpdates: 'all',
    });
  }

  private async updateOutlookEvent(integration: CalendarIntegration, externalId: string, updates: Partial<CalendarEvent>) {
    const client = Client.init({
      authProvider: {
        getAccessToken: async () => integration.access_token,
      },
    });

    const event: any = {};
    if (updates.title) event.subject = updates.title;
    if (updates.description) event.body = { contentType: 'text', content: updates.description };
    if (updates.location) event.location = { displayName: updates.location };
    if (updates.start_time) event.start = { dateTime: updates.start_time, timeZone: 'Eastern Standard Time' };
    if (updates.end_time) event.end = { dateTime: updates.end_time, timeZone: 'Eastern Standard Time' };
    if (updates.attendees) event.attendees = updates.attendees.map(email => ({ emailAddress: { address: email } }));

    await client.api(`/me/events/${externalId}`).patch(event);
  }

  async deleteEvent(eventId: string): Promise<void> {
    try {
      // Get existing event
      const { data: existingEvent, error } = await supabase
        .from('calendar_events')
        .select('*, calendar_integrations(*)')
        .eq('id', eventId)
        .single();

      if (error || !existingEvent) {
        throw new Error('Event not found');
      }

      const integration = existingEvent.calendar_integrations;

      // Delete from external calendar
      if (integration.provider === 'google') {
        await this.deleteGoogleEvent(integration, existingEvent.external_id);
      } else {
        await this.deleteOutlookEvent(integration, existingEvent.external_id);
      }

      // Delete from our database
      await supabase.from('calendar_events').delete().eq('id', eventId);
    } catch (error) {
      console.error('Error deleting calendar event:', error);
      throw new Error('Failed to delete calendar event');
    }
  }

  private async deleteGoogleEvent(integration: CalendarIntegration, externalId: string) {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({
      access_token: integration.access_token,
      refresh_token: integration.refresh_token,
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    await calendar.events.delete({
      calendarId: integration.calendar_id,
      eventId: externalId,
      sendUpdates: 'all',
    });
  }

  private async deleteOutlookEvent(integration: CalendarIntegration, externalId: string) {
    const client = Client.init({
      authProvider: {
        getAccessToken: async () => integration.access_token,
      },
    });

    await client.api(`/me/events/${externalId}`).delete();
  }

  // Bidirectional Sync
  async syncCalendar(tenantId: string, agentId: string): Promise<CalendarSyncResult> {
    try {
      const { data: integration, error } = await supabase
        .from('calendar_integrations')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('agent_id', agentId)
        .eq('is_active', true)
        .single();

      if (error || !integration) {
        throw new Error('No active calendar integration found');
      }

      let externalEvents;
      if (integration.provider === 'google') {
        externalEvents = await this.getGoogleEvents(integration);
      } else {
        externalEvents = await this.getOutlookEvents(integration);
      }

      const result: CalendarSyncResult = {
        synced_events: 0,
        created_events: 0,
        updated_events: 0,
        deleted_events: 0,
        errors: [],
      };

      // Sync each external event
      for (const externalEvent of externalEvents) {
        try {
          const { data: existingEvent } = await supabase
            .from('calendar_events')
            .select('*')
            .eq('external_id', externalEvent.id)
            .eq('tenant_id', tenantId)
            .single();

          if (existingEvent) {
            // Update existing event
            await supabase
              .from('calendar_events')
              .update({
                title: externalEvent.title,
                description: externalEvent.description,
                start_time: externalEvent.start_time,
                end_time: externalEvent.end_time,
                location: externalEvent.location,
                updated_at: new Date().toISOString(),
              })
              .eq('id', existingEvent.id);
            
            result.updated_events++;
          } else {
            // Create new event
            await supabase
              .from('calendar_events')
              .insert({
                ...externalEvent,
                tenant_id,
                agent_id,
                provider: integration.provider,
                created_at: new Date().toISOString(),
              });
            
            result.created_events++;
          }

          result.synced_events++;
        } catch (error) {
          result.errors.push(`Failed to sync event ${externalEvent.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      return result;
    } catch (error) {
      console.error('Error syncing calendar:', error);
      throw new Error('Failed to sync calendar');
    }
  }

  private async getGoogleEvents(integration: CalendarIntegration): Promise<any[]> {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({
      access_token: integration.access_token,
      refresh_token: integration.refresh_token,
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    
    const response = await calendar.events.list({
      calendarId: integration.calendar_id,
      timeMin: new Date().toISOString(),
      maxResults: 100,
      singleEvents: true,
      orderBy: 'startTime',
    });

    return response.data.items?.map(event => ({
      id: event.id,
      title: event.summary,
      description: event.description,
      start_time: event.start?.dateTime || event.start?.date,
      end_time: event.end?.dateTime || event.end?.date,
      location: event.location,
      attendees: event.attendees?.map(a => a.email).filter(Boolean),
    })) || [];
  }

  private async getOutlookEvents(integration: CalendarIntegration): Promise<any[]> {
    const client = Client.init({
      authProvider: {
        getAccessToken: async () => integration.access_token,
      },
    });

    const response = await client
      .api('/me/events')
      .filter(`start/dateTime ge '${new Date().toISOString()}'`)
      .top(100)
      .get();

    return response.value.map((event: any) => ({
      id: event.id,
      title: event.subject,
      description: event.body?.content,
      start_time: event.start?.dateTime,
      end_time: event.end?.dateTime,
      location: event.location?.displayName,
      attendees: event.attendees?.map((a: any) => a.emailAddress?.address).filter(Boolean),
    }));
  }

  // Token refresh
  async refreshTokens(integrationId: string): Promise<void> {
    try {
      const { data: integration, error } = await supabase
        .from('calendar_integrations')
        .select('*')
        .eq('id', integrationId)
        .single();

      if (error || !integration) {
        throw new Error('Integration not found');
      }

      if (integration.provider === 'google') {
        await this.refreshGoogleTokens(integration);
      } else {
        await this.refreshOutlookTokens(integration);
      }
    } catch (error) {
      console.error('Error refreshing tokens:', error);
      // Mark integration as inactive if refresh fails
      await supabase
        .from('calendar_integrations')
        .update({ is_active: false })
        .eq('id', integrationId);
    }
  }

  private async refreshGoogleTokens(integration: CalendarIntegration) {
    const oauth2Client = new google.auth.OAuth2(
      integrationConfig.calendar.google.clientId,
      integrationConfig.calendar.google.clientSecret
    );

    oauth2Client.setCredentials({
      refresh_token: integration.refresh_token,
    });

    const { credentials } = await oauth2Client.refreshAccessToken();

    await supabase
      .from('calendar_integrations')
      .update({
        access_token: credentials.access_token!,
        token_expires_at: new Date(credentials.expiry_date!).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', integration.id);
  }

  private async refreshOutlookTokens(integration: CalendarIntegration) {
    const response = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: integrationConfig.calendar.outlook.clientId,
        client_secret: integrationConfig.calendar.outlook.clientSecret,
        refresh_token: integration.refresh_token,
        grant_type: 'refresh_token',
      }),
    });

    const tokens = await response.json();

    await supabase
      .from('calendar_integrations')
      .update({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', integration.id);
  }
}

export const calendarService = new CalendarService();
