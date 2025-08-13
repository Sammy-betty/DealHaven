import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.54.0';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature",
};

interface WebhookPayload {
  provider: string;
  eventType: string;
  data: any;
  signature?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const provider = url.searchParams.get('provider') || 'unknown';
    
    let payload: any;
    let signature: string | null = null;

    // Handle different webhook providers
    switch (provider) {
      case 'stripe':
        const stripeEndpointSecret = Deno.env.get('STRIPE_ENDPOINT_SECRET');
        signature = req.headers.get('stripe-signature');
        
        if (!signature || !stripeEndpointSecret) {
          throw new Error('Missing Stripe signature or endpoint secret');
        }
        
        // Verify Stripe webhook signature
        const body = await req.text();
        payload = JSON.parse(body);
        
        // Log webhook for debugging
        console.log('Stripe webhook received:', payload.type);
        
        // Handle Stripe events
        await handleStripeWebhook(payload);
        break;
        
      case 'docusign':
        payload = await req.json();
        console.log('DocuSign webhook received:', payload.event);
        await handleDocuSignWebhook(payload);
        break;
        
      case 'twilio':
        const formData = await req.formData();
        payload = Object.fromEntries(formData.entries());
        console.log('Twilio webhook received:', payload.MessageStatus);
        await handleTwilioWebhook(payload);
        break;
        
      default:
        payload = await req.json();
        console.log(`${provider} webhook received:`, payload);
    }

    // Log webhook to database
    await supabase
      .from('webhook_logs')
      .insert({
        provider,
        event_type: payload.type || payload.event || payload.MessageStatus || 'unknown',
        payload,
        signature,
        processed_at: new Date().toISOString(),
      });

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in webhook-handler function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

async function handleStripeWebhook(event: any) {
  switch (event.type) {
    case 'payment_intent.succeeded':
      // Update payment status in database
      const paymentIntent = event.data.object;
      
      await supabase
        .from('payments')
        .update({
          status: 'completed',
          payment_method: paymentIntent.payment_method,
          processed_at: new Date().toISOString(),
        })
        .eq('stripe_payment_intent_id', paymentIntent.id);
      
      console.log('Payment completed:', paymentIntent.id);
      break;
      
    case 'payment_intent.payment_failed':
      // Update payment status as failed
      const failedPayment = event.data.object;
      
      await supabase
        .from('payments')
        .update({
          status: 'failed',
          failure_reason: failedPayment.last_payment_error?.message,
          processed_at: new Date().toISOString(),
        })
        .eq('stripe_payment_intent_id', failedPayment.id);
      
      console.log('Payment failed:', failedPayment.id);
      break;
      
    default:
      console.log('Unhandled Stripe event type:', event.type);
  }
}

async function handleDocuSignWebhook(event: any) {
  switch (event.event) {
    case 'envelope-completed':
      // Update document status when envelope is completed
      const envelopeId = event.data.envelopeId;
      
      await supabase
        .from('documents')
        .update({
          status: 'signed',
          signed_at: new Date().toISOString(),
        })
        .eq('docusign_envelope_id', envelopeId);
      
      console.log('Document signed:', envelopeId);
      break;
      
    case 'envelope-declined':
      // Update document status when envelope is declined
      const declinedEnvelopeId = event.data.envelopeId;
      
      await supabase
        .from('documents')
        .update({
          status: 'declined',
          declined_at: new Date().toISOString(),
        })
        .eq('docusign_envelope_id', declinedEnvelopeId);
      
      console.log('Document declined:', declinedEnvelopeId);
      break;
      
    default:
      console.log('Unhandled DocuSign event:', event.event);
  }
}

async function handleTwilioWebhook(data: any) {
  const messageStatus = data.MessageStatus;
  const messageSid = data.MessageSid;
  
  // Update SMS status in database
  await supabase
    .from('sms_logs')
    .update({
      status: messageStatus.toLowerCase(),
      updated_at: new Date().toISOString(),
    })
    .eq('twilio_message_sid', messageSid);
  
  console.log('SMS status updated:', messageSid, messageStatus);
}

serve(handler);