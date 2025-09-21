import Stripe from 'stripe';
import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

// Initialize Stripe
const stripe = new Stripe(integrationConfig.stripe.secretKey, {
  apiVersion: integrationConfig.stripe.apiVersion,
});

export interface StripeCustomer {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  metadata: {
    tenant_id: string;
    client_id: string;
  };
}

export interface StripeInvoice {
  id: string;
  customer_id: string;
  amount_due: number;
  amount_paid: number;
  currency: string;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  due_date?: number;
  hosted_invoice_url?: string;
  invoice_pdf?: string;
}

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  client_secret: string;
}

class StripeService {
  // Customer Management
  async createCustomer(data: {
    email: string;
    name?: string;
    phone?: string;
    tenant_id: string;
    client_id: string;
  }): Promise<StripeCustomer> {
    try {
      const customer = await stripe.customers.create({
        email: data.email,
        name: data.name,
        phone: data.phone,
        metadata: {
          tenant_id: data.tenant_id,
          client_id: data.client_id,
        },
      });

      // Store in database
      await supabase.from('stripe_customers').insert({
        stripe_customer_id: customer.id,
        tenant_id: data.tenant_id,
        client_id: data.client_id,
        email: data.email,
        name: data.name,
        phone: data.phone,
        created_at: new Date().toISOString(),
      });

      return {
        id: customer.id,
        email: customer.email!,
        name: customer.name || undefined,
        phone: customer.phone || undefined,
        metadata: {
          tenant_id: data.tenant_id,
          client_id: data.client_id,
        },
      };
    } catch (error) {
      console.error('Error creating Stripe customer:', error);
      throw new Error('Failed to create customer');
    }
  }

  async getCustomer(customerId: string): Promise<StripeCustomer | null> {
    try {
      const customer = await stripe.customers.retrieve(customerId);
      if (customer.deleted) return null;

      return {
        id: customer.id,
        email: customer.email!,
        name: customer.name || undefined,
        phone: customer.phone || undefined,
        metadata: customer.metadata as any,
      };
    } catch (error) {
      console.error('Error retrieving Stripe customer:', error);
      return null;
    }
  }

  // Invoice Management
  async createInvoice(data: {
    customer_id: string;
    tenant_id: string;
    deal_id?: string;
    amount: number;
    currency: string;
    description: string;
    due_date?: Date;
  }): Promise<StripeInvoice> {
    try {
      // Create invoice item
      await stripe.invoiceItems.create({
        customer: data.customer_id,
        amount: Math.round(data.amount * 100), // Convert to cents
        currency: data.currency,
        description: data.description,
      });

      // Create invoice
      const invoice = await stripe.invoices.create({
        customer: data.customer_id,
        due_date: data.due_date ? Math.floor(data.due_date.getTime() / 1000) : undefined,
        metadata: {
          tenant_id: data.tenant_id,
          deal_id: data.deal_id || '',
        },
      });

      // Store in database
      await supabase.from('invoices').insert({
        stripe_invoice_id: invoice.id,
        tenant_id: data.tenant_id,
        deal_id: data.deal_id,
        customer_id: data.customer_id,
        amount: data.amount,
        currency: data.currency,
        status: 'draft',
        due_date: data.due_date?.toISOString(),
        created_at: new Date().toISOString(),
      });

      return {
        id: invoice.id,
        customer_id: data.customer_id,
        amount_due: invoice.amount_due / 100,
        amount_paid: invoice.amount_paid / 100,
        currency: invoice.currency,
        status: invoice.status as any,
        due_date: invoice.due_date || undefined,
        hosted_invoice_url: invoice.hosted_invoice_url || undefined,
        invoice_pdf: invoice.invoice_pdf || undefined,
      };
    } catch (error) {
      console.error('Error creating Stripe invoice:', error);
      throw new Error('Failed to create invoice');
    }
  }

  async finalizeInvoice(invoiceId: string): Promise<StripeInvoice> {
    try {
      const invoice = await stripe.invoices.finalizeInvoice(invoiceId);

      // Update database
      await supabase
        .from('invoices')
        .update({
          status: 'open',
          hosted_invoice_url: invoice.hosted_invoice_url,
          invoice_pdf: invoice.invoice_pdf,
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_invoice_id', invoiceId);

      return {
        id: invoice.id,
        customer_id: invoice.customer!,
        amount_due: invoice.amount_due / 100,
        amount_paid: invoice.amount_paid / 100,
        currency: invoice.currency,
        status: invoice.status as any,
        due_date: invoice.due_date || undefined,
        hosted_invoice_url: invoice.hosted_invoice_url || undefined,
        invoice_pdf: invoice.invoice_pdf || undefined,
      };
    } catch (error) {
      console.error('Error finalizing Stripe invoice:', error);
      throw new Error('Failed to finalize invoice');
    }
  }

  // Payment Intent for one-time payments
  async createPaymentIntent(data: {
    amount: number;
    currency: string;
    customer_id?: string;
    metadata?: Record<string, string>;
  }): Promise<PaymentIntent> {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(data.amount * 100), // Convert to cents
        currency: data.currency,
        customer: data.customer_id,
        metadata: data.metadata || {},
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return {
        id: paymentIntent.id,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        client_secret: paymentIntent.client_secret!,
      };
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error('Failed to create payment intent');
    }
  }

  // Webhook handling
  async handleWebhook(
    body: string,
    signature: string
  ): Promise<{ success: boolean; event?: Stripe.Event }> {
    try {
      const event = stripe.webhooks.constructEvent(
        body,
        signature,
        integrationConfig.stripe.webhookSecret
      );

      switch (event.type) {
        case 'invoice.paid':
          await this.handleInvoicePaid(event.data.object as Stripe.Invoice);
          break;
        case 'invoice.payment_failed':
          await this.handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
          break;
        case 'payment_intent.succeeded':
          await this.handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
          break;
        case 'customer.created':
          await this.handleCustomerCreated(event.data.object as Stripe.Customer);
          break;
        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      return { success: true, event };
    } catch (error) {
      console.error('Error handling Stripe webhook:', error);
      return { success: false };
    }
  }

  private async handleInvoicePaid(invoice: Stripe.Invoice) {
    await supabase
      .from('invoices')
      .update({
        status: 'paid',
        amount_paid: invoice.amount_paid / 100,
        paid_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('stripe_invoice_id', invoice.id);

    // Create payment record
    await supabase.from('payments').insert({
      tenant_id: invoice.metadata.tenant_id,
      invoice_id: invoice.id,
      amount: invoice.amount_paid / 100,
      currency: invoice.currency,
      status: 'completed',
      processor: 'stripe',
      external_ref: invoice.charge as string,
      paid_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
  }

  private async handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
    await supabase
      .from('invoices')
      .update({
        status: 'payment_failed',
        updated_at: new Date().toISOString(),
      })
      .eq('stripe_invoice_id', invoice.id);
  }

  private async handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
    // Handle one-time payment success
    await supabase.from('payments').insert({
      tenant_id: paymentIntent.metadata.tenant_id,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
      status: 'completed',
      processor: 'stripe',
      external_ref: paymentIntent.id,
      paid_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
  }

  private async handleCustomerCreated(customer: Stripe.Customer) {
    // Additional processing when customer is created via webhook
    console.log(`New Stripe customer created: ${customer.id}`);
  }

  // Subscription management (for recurring billing)
  async createSubscription(data: {
    customer_id: string;
    price_id: string;
    tenant_id: string;
  }) {
    try {
      const subscription = await stripe.subscriptions.create({
        customer: data.customer_id,
        items: [{ price: data.price_id }],
        metadata: {
          tenant_id: data.tenant_id,
        },
      });

      return subscription;
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw new Error('Failed to create subscription');
    }
  }

  // Commission payments to agents
  async createCommissionPayout(data: {
    agent_id: string;
    amount: number;
    currency: string;
    deal_id: string;
    tenant_id: string;
  }) {
    try {
      // In a real implementation, you'd use Stripe Connect for marketplace payments
      // This is a simplified version
      const transfer = await stripe.transfers.create({
        amount: Math.round(data.amount * 100),
        currency: data.currency,
        destination: 'acct_agent_account', // Agent's connected account
        metadata: {
          agent_id: data.agent_id,
          deal_id: data.deal_id,
          tenant_id: data.tenant_id,
        },
      });

      // Update commission record
      await supabase
        .from('commissions')
        .update({
          status: 'paid',
          paid_at: new Date().toISOString(),
          external_ref: transfer.id,
        })
        .eq('agent_id', data.agent_id)
        .eq('deal_id', data.deal_id);

      return transfer;
    } catch (error) {
      console.error('Error creating commission payout:', error);
      throw new Error('Failed to create commission payout');
    }
  }
}

export const stripeService = new StripeService();
export { stripe };
