import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface CalendarEventRequest {
  action: 'create' | 'update' | 'delete';
  provider: 'google' | 'outlook';
  event: {
    id?: string;
    title: string;
    description?: string;
    start: string; // ISO date string
    end: string; // ISO date string
    attendees?: string[];
    location?: string;
  };
  accessToken: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, provider, event, accessToken }: CalendarEventRequest = await req.json();

    let apiUrl: string;
    let requestBody: any;
    let method: string;

    if (provider === 'google') {
      // Google Calendar API
      const calendarId = 'primary';
      
      switch (action) {
        case 'create':
          apiUrl = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;
          method = 'POST';
          requestBody = {
            summary: event.title,
            description: event.description,
            start: {
              dateTime: event.start,
              timeZone: 'America/New_York', // TODO: Make this configurable
            },
            end: {
              dateTime: event.end,
              timeZone: 'America/New_York',
            },
            attendees: event.attendees?.map(email => ({ email })),
            location: event.location,
          };
          break;
        case 'update':
          if (!event.id) throw new Error('Event ID required for update');
          apiUrl = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${event.id}`;
          method = 'PUT';
          requestBody = {
            summary: event.title,
            description: event.description,
            start: {
              dateTime: event.start,
              timeZone: 'America/New_York',
            },
            end: {
              dateTime: event.end,
              timeZone: 'America/New_York',
            },
            attendees: event.attendees?.map(email => ({ email })),
            location: event.location,
          };
          break;
        case 'delete':
          if (!event.id) throw new Error('Event ID required for delete');
          apiUrl = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${event.id}`;
          method = 'DELETE';
          break;
      }
    } else if (provider === 'outlook') {
      // Microsoft Graph API
      switch (action) {
        case 'create':
          apiUrl = 'https://graph.microsoft.com/v1.0/me/events';
          method = 'POST';
          requestBody = {
            subject: event.title,
            body: {
              contentType: 'HTML',
              content: event.description,
            },
            start: {
              dateTime: event.start,
              timeZone: 'Eastern Standard Time',
            },
            end: {
              dateTime: event.end,
              timeZone: 'Eastern Standard Time',
            },
            attendees: event.attendees?.map(email => ({
              emailAddress: { address: email, name: email },
            })),
            location: {
              displayName: event.location,
            },
          };
          break;
        case 'update':
          if (!event.id) throw new Error('Event ID required for update');
          apiUrl = `https://graph.microsoft.com/v1.0/me/events/${event.id}`;
          method = 'PATCH';
          requestBody = {
            subject: event.title,
            body: {
              contentType: 'HTML',
              content: event.description,
            },
            start: {
              dateTime: event.start,
              timeZone: 'Eastern Standard Time',
            },
            end: {
              dateTime: event.end,
              timeZone: 'Eastern Standard Time',
            },
            attendees: event.attendees?.map(email => ({
              emailAddress: { address: email, name: email },
            })),
            location: {
              displayName: event.location,
            },
          };
          break;
        case 'delete':
          if (!event.id) throw new Error('Event ID required for delete');
          apiUrl = `https://graph.microsoft.com/v1.0/me/events/${event.id}`;
          method = 'DELETE';
          break;
      }
    } else {
      throw new Error('Unsupported calendar provider');
    }

    // Make API request
    const response = await fetch(apiUrl, {
      method,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: requestBody ? JSON.stringify(requestBody) : undefined,
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Calendar API error: ${errorData}`);
    }

    const result = action === 'delete' ? { success: true } : await response.json();
    console.log(`Calendar ${action} successful:`, result);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in calendar-sync function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);