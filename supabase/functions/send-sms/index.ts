import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SMSRequest {
  to: string;
  message: string;
  template?: 'showing_reminder' | 'deal_update' | 'payment_reminder';
  templateData?: Record<string, any>;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to, message, template, templateData }: SMSRequest = await req.json();
    
    const twilioAccountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioAuthToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioPhoneNumber = Deno.env.get("TWILIO_PHONE_NUMBER");

    if (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber) {
      throw new Error("Twilio credentials not configured");
    }

    let smsContent = message;
    
    // Handle templates
    if (template && templateData) {
      switch (template) {
        case 'showing_reminder':
          smsContent = `Reminder: Property showing at ${templateData.propertyAddress} on ${templateData.showingDate} at ${templateData.showingTime}. Agent: ${templateData.agentName}`;
          break;
        case 'deal_update':
          smsContent = `Deal Update: Your offer for ${templateData.propertyAddress} is now ${templateData.status}. ${templateData.notes || ''}`;
          break;
        case 'payment_reminder':
          smsContent = `Payment Reminder: Invoice ${templateData.invoiceNumber} for $${templateData.amount} is due on ${templateData.dueDate}.`;
          break;
      }
    }

    // Create Twilio API request
    const body = new URLSearchParams({
      To: to,
      From: twilioPhoneNumber,
      Body: smsContent,
    });

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          "Authorization": `Basic ${btoa(`${twilioAccountSid}:${twilioAuthToken}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Twilio API error: ${errorData}`);
    }

    const smsResponse = await response.json();
    console.log("SMS sent successfully:", smsResponse);

    return new Response(JSON.stringify(smsResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-sms function:", error);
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