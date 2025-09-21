// Integration configuration and environment variables
// NOTE: This configuration file needs to be split into client-side and server-side configs
// Client-side config should use import.meta.env.VITE_* variables
// Server-side config should use process.env (server-side only)

export const clientConfig = {
  // Stripe Configuration (client-side safe)
  stripe: {
    publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...',
    apiVersion: '2023-10-16' as const,
  },
  
  // Other client-safe configs
  app: {
    url: import.meta.env.VITE_APP_URL || window.location.origin,
  },
};

// TODO: Move this to server-side only
export const integrationConfig = {
  // Stripe Configuration
  stripe: {
    publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...',
    secretKey: 'MOVE_TO_SERVER_SIDE', // process.env.STRIPE_SECRET_KEY
    webhookSecret: 'MOVE_TO_SERVER_SIDE', // process.env.STRIPE_WEBHOOK_SECRET
    apiVersion: '2023-10-16' as const,
  },

  // Email Configuration
  email: {
    provider: process.env.EMAIL_PROVIDER || 'resend', // 'resend' | 'sendgrid'
    resend: {
      apiKey: process.env.RESEND_API_KEY || 're_...',
      fromDomain: process.env.RESEND_FROM_DOMAIN || 'dealhaven.com',
    },
    sendgrid: {
      apiKey: process.env.SENDGRID_API_KEY || 'SG...',
      fromEmail: process.env.SENDGRID_FROM_EMAIL || 'noreply@dealhaven.com',
    },
  },

  // SMS Configuration
  sms: {
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID || 'AC...',
      authToken: process.env.TWILIO_AUTH_TOKEN || '...',
      fromNumber: process.env.TWILIO_FROM_NUMBER || '+1234567890',
    },
    rateLimiting: {
      maxPerHour: 100,
      maxPerDay: 500,
      maxPerMonth: 2000,
    },
  },

  // Calendar Configuration
  calendar: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '...',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '...',
      redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/google/callback',
    },
    outlook: {
      clientId: process.env.OUTLOOK_CLIENT_ID || '...',
      clientSecret: process.env.OUTLOOK_CLIENT_SECRET || '...',
      redirectUri: process.env.OUTLOOK_REDIRECT_URI || 'http://localhost:3000/auth/outlook/callback',
    },
  },

  // E-signature Configuration
  esignature: {
    provider: process.env.ESIGN_PROVIDER || 'docusign', // 'docusign' | 'hellosign'
    docusign: {
      integrationKey: process.env.DOCUSIGN_INTEGRATION_KEY || '...',
      secretKey: process.env.DOCUSIGN_SECRET_KEY || '...',
      accountId: process.env.DOCUSIGN_ACCOUNT_ID || '...',
      baseUrl: process.env.DOCUSIGN_BASE_URL || 'https://demo.docusign.net/restapi',
    },
    hellosign: {
      apiKey: process.env.HELLOSIGN_API_KEY || '...',
      clientId: process.env.HELLOSIGN_CLIENT_ID || '...',
    },
  },

  // Storage Configuration
  storage: {
    supabase: {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co',
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJ...',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJ...',
    },
    buckets: {
      documents: 'documents',
      images: 'images',
      avatars: 'avatars',
      temp: 'temp',
    },
  },

  // Maps Configuration
  maps: {
    provider: process.env.MAPS_PROVIDER || 'mapbox', // 'mapbox' | 'google'
    mapbox: {
      accessToken: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || 'pk.eyJ...',
      styleUrl: 'mapbox://styles/mapbox/streets-v12',
    },
    google: {
      apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIza...',
    },
  },

  // Webhook URLs
  webhooks: {
    stripe: '/api/webhooks/stripe',
    docusign: '/api/webhooks/docusign',
    calendar: '/api/webhooks/calendar',
  },

  // Feature Flags
  features: {
    paymentsEnabled: process.env.ENABLE_PAYMENTS === 'true',
    smsEnabled: process.env.ENABLE_SMS === 'true',
    calendarSyncEnabled: process.env.ENABLE_CALENDAR_SYNC === 'true',
    esignatureEnabled: process.env.ENABLE_ESIGNATURE === 'true',
    mapsEnabled: process.env.ENABLE_MAPS === 'true',
  },
} as const;

// Type definitions for integration status
export type IntegrationStatus = 'active' | 'inactive' | 'error' | 'pending';

export interface IntegrationHealth {
  service: string;
  status: IntegrationStatus;
  lastCheck: string;
  error?: string;
  metadata?: Record<string, any>;
}

// Utility functions
export const isIntegrationEnabled = (integration: keyof typeof integrationConfig.features): boolean => {
  return integrationConfig.features[integration];
};

export const getIntegrationConfig = <T extends keyof typeof integrationConfig>(
  integration: T
): typeof integrationConfig[T] => {
  return integrationConfig[integration];
};
