// Environment configuration for client-side and server-side variables
// This file provides a centralized way to access environment variables
// while being compatible with Vite's import.meta.env

interface ClientEnv {
  // Public environment variables (prefixed with VITE_)
  GOOGLE_MAPS_API_KEY?: string;
  PUBLIC_URL?: string;
  VAPID_PUBLIC_KEY?: string;
  STRIPE_PUBLISHABLE_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  APP_URL?: string;
}

interface ServerEnv {
  // Server-only environment variables (not exposed to client)
  NODE_ENV: string;
  STRIPE_SECRET_KEY?: string;
  WEBHOOK_SECRET?: string;
  GITHUB_WEBHOOK_SECRET?: string;
  SUPABASE_WEBHOOK_SECRET?: string;
  API_WEBHOOK_SECRET?: string;
  ZAPIER_WEBHOOK_SECRET?: string;
  LOG_SIGNING_KEY?: string;
  PII_HASH_SALT?: string;
  ENCRYPTION_KEY?: string;
}

// Client-side environment variables (available in browser)
export const clientEnv: ClientEnv = {
  GOOGLE_MAPS_API_KEY: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
  PUBLIC_URL: import.meta.env.VITE_PUBLIC_URL,
  VAPID_PUBLIC_KEY: import.meta.env.VITE_VAPID_PUBLIC_KEY,
  STRIPE_PUBLISHABLE_KEY: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  APP_URL: import.meta.env.VITE_APP_URL,
};

// Server-side environment variables (not available in browser)
// Note: These will be undefined in the browser and should only be used server-side
export const serverEnv: ServerEnv = {
  NODE_ENV: import.meta.env.MODE || 'development',
  // These will be undefined in browser - only use server-side
  STRIPE_SECRET_KEY: undefined, // Server-only
  WEBHOOK_SECRET: undefined, // Server-only
  GITHUB_WEBHOOK_SECRET: undefined, // Server-only
  SUPABASE_WEBHOOK_SECRET: undefined, // Server-only
  API_WEBHOOK_SECRET: undefined, // Server-only
  ZAPIER_WEBHOOK_SECRET: undefined, // Server-only
  LOG_SIGNING_KEY: undefined, // Server-only
  PII_HASH_SALT: undefined, // Server-only
  ENCRYPTION_KEY: undefined, // Server-only
};

// Utility functions
export const isDevelopment = import.meta.env.DEV;
export const isProduction = import.meta.env.PROD;
export const getMode = () => import.meta.env.MODE;

// Safe environment variable getter with fallbacks
export function getClientEnv(key: keyof ClientEnv, fallback?: string): string | undefined {
  return clientEnv[key] || fallback;
}

// Warning: Only use this server-side!
export function getServerEnv(key: keyof ServerEnv, fallback?: string): string | undefined {
  if (typeof window !== 'undefined') {
    console.warn(`Attempted to access server environment variable '${key}' in browser context`);
    return fallback;
  }
  return serverEnv[key] || fallback;
}

// Type-safe environment checks
export const env = {
  // Client-safe environment variables
  get GOOGLE_MAPS_API_KEY() { return clientEnv.GOOGLE_MAPS_API_KEY; },
  get PUBLIC_URL() { return clientEnv.PUBLIC_URL || ''; },
  get VAPID_PUBLIC_KEY() { return clientEnv.VAPID_PUBLIC_KEY; },
  get STRIPE_PUBLISHABLE_KEY() { return clientEnv.STRIPE_PUBLISHABLE_KEY; },
  get SUPABASE_URL() { return clientEnv.SUPABASE_URL; },
  get SUPABASE_ANON_KEY() { return clientEnv.SUPABASE_ANON_KEY; },
  get APP_URL() { return clientEnv.APP_URL; },
  
  // Environment state
  get isDev() { return isDevelopment; },
  get isProd() { return isProduction; },
  get mode() { return getMode(); },
} as const;

