import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  template?: 'welcome' | 'invoice' | 'showing_reminder' | 'deal_update';
  templateData?: Record<string, any>;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to, subject, html, text, from, template, templateData }: EmailRequest = await req.json();

    let emailContent = html || text || '';
    
    // Handle templates
    if (template && templateData) {
      switch (template) {
        case 'welcome':
          emailContent = `
            <h1>Welcome to DealHaven CRM, ${templateData.name}!</h1>
            <p>Your account has been created successfully.</p>
            <p>You can now access your dashboard and start managing your real estate business.</p>
            <p>Best regards,<br>The DealHaven Team</p>
          `;
          break;
        case 'invoice':
          emailContent = `
            <h1>Invoice ${templateData.invoiceNumber}</h1>
            <p>Dear ${templateData.clientName},</p>
            <p>Please find your invoice for the amount of $${templateData.amount}.</p>
            <p>Due date: ${templateData.dueDate}</p>
            <p>Description: ${templateData.description}</p>
            <p>Thank you for your business!</p>
          `;
          break;
        case 'showing_reminder':
          emailContent = `
            <h1>Property Showing Reminder</h1>
            <p>Dear ${templateData.clientName},</p>
            <p>This is a reminder of your property showing scheduled for:</p>
            <p><strong>Date:</strong> ${templateData.showingDate}</p>
            <p><strong>Time:</strong> ${templateData.showingTime}</p>
            <p><strong>Property:</strong> ${templateData.propertyAddress}</p>
            <p><strong>Agent:</strong> ${templateData.agentName}</p>
            <p>We look forward to seeing you!</p>
          `;
          break;
        case 'deal_update':
          emailContent = `
            <h1>Deal Status Update</h1>
            <p>Dear ${templateData.clientName},</p>
            <p>Your deal for ${templateData.propertyAddress} has been updated:</p>
            <p><strong>Status:</strong> ${templateData.status}</p>
            <p><strong>Notes:</strong> ${templateData.notes}</p>
            <p>Your agent will contact you if any action is required.</p>
          `;
          break;
      }
    }

    const emailResponse = await resend.emails.send({
      from: from || "DealHaven CRM <onboarding@resend.dev>",
      to: Array.isArray(to) ? to : [to],
      subject,
      html: emailContent,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-email function:", error);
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