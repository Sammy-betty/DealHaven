// Environment configuration management

export type Environment = 'development' | 'staging' | 'production';

export interface EnvironmentConfig {
  environment: Environment;
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey?: string;
  };
  sentry: {
    dsn: string;
    environment: Environment;
    tracesSampleRate: number;
    replaysSessionSampleRate: number;
    replaysOnErrorSampleRate: number;
  };
  analytics: {
    googleAnalyticsId?: string;
    hotjarId?: string;
    posthogKey?: string;
  };
  api: {
    baseUrl: string;
    timeout: number;
    retries: number;
  };
  features: {
    enableDevTools: boolean;
    enableAnalytics: boolean;
    enableErrorReporting: boolean;
    enablePerformanceMonitoring: boolean;
    enableLogRocket: boolean;
  };
  security: {
    csrfProtection: boolean;
    rateLimiting: boolean;
    encryptLocalStorage: boolean;
  };
  performance: {
    enableServiceWorker: boolean;
    enableCodeSplitting: boolean;
    enableImageOptimization: boolean;
    enablePrefetching: boolean;
  };
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
    enableConsoleLogging: boolean;
    enableRemoteLogging: boolean;
    logflareToken?: string;
  };
}

// Development configuration
const developmentConfig: EnvironmentConfig = {
  environment: 'development',
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
    serviceRoleKey: import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY,
  },
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN || '',
    environment: 'development',
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  },
  analytics: {
    googleAnalyticsId: undefined,
    hotjarId: undefined,
    posthogKey: undefined,
  },
  api: {
    baseUrl: 'http://localhost:3000',
    timeout: 10000,
    retries: 1,
  },
  features: {
    enableDevTools: true,
    enableAnalytics: false,
    enableErrorReporting: false,
    enablePerformanceMonitoring: true,
    enableLogRocket: false,
  },
  security: {
    csrfProtection: false,
    rateLimiting: false,
    encryptLocalStorage: false,
  },
  performance: {
    enableServiceWorker: false,
    enableCodeSplitting: false,
    enableImageOptimization: false,
    enablePrefetching: false,
  },
  logging: {
    level: 'debug',
    enableConsoleLogging: true,
    enableRemoteLogging: false,
  },
};

// Staging configuration
const stagingConfig: EnvironmentConfig = {
  environment: 'staging',
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  },
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN || '',
    environment: 'staging',
    tracesSampleRate: 0.5,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  },
  analytics: {
    googleAnalyticsId: import.meta.env.VITE_GA_ID,
    hotjarId: import.meta.env.VITE_HOTJAR_ID,
    posthogKey: import.meta.env.VITE_POSTHOG_KEY,
  },
  api: {
    baseUrl: 'https://api-staging.dealhaven.com',
    timeout: 15000,
    retries: 2,
  },
  features: {
    enableDevTools: true,
    enableAnalytics: true,
    enableErrorReporting: true,
    enablePerformanceMonitoring: true,
    enableLogRocket: false,
  },
  security: {
    csrfProtection: true,
    rateLimiting: true,
    encryptLocalStorage: true,
  },
  performance: {
    enableServiceWorker: true,
    enableCodeSplitting: true,
    enableImageOptimization: true,
    enablePrefetching: true,
  },
  logging: {
    level: 'info',
    enableConsoleLogging: false,
    enableRemoteLogging: true,
    logflareToken: import.meta.env.VITE_LOGFLARE_TOKEN,
  },
};

// Production configuration
const productionConfig: EnvironmentConfig = {
  environment: 'production',
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  },
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN || '',
    environment: 'production',
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.01,
    replaysOnErrorSampleRate: 1.0,
  },
  analytics: {
    googleAnalyticsId: import.meta.env.VITE_GA_ID,
    hotjarId: import.meta.env.VITE_HOTJAR_ID,
    posthogKey: import.meta.env.VITE_POSTHOG_KEY,
  },
  api: {
    baseUrl: 'https://api.dealhaven.com',
    timeout: 20000,
    retries: 3,
  },
  features: {
    enableDevTools: false,
    enableAnalytics: true,
    enableErrorReporting: true,
    enablePerformanceMonitoring: true,
    enableLogRocket: true,
  },
  security: {
    csrfProtection: true,
    rateLimiting: true,
    encryptLocalStorage: true,
  },
  performance: {
    enableServiceWorker: true,
    enableCodeSplitting: true,
    enableImageOptimization: true,
    enablePrefetching: true,
  },
  logging: {
    level: 'warn',
    enableConsoleLogging: false,
    enableRemoteLogging: true,
    logflareToken: import.meta.env.VITE_LOGFLARE_TOKEN,
  },
};

// Get current environment
export function getCurrentEnvironment(): Environment {
  const env = import.meta.env.VITE_ENVIRONMENT || import.meta.env.NODE_ENV || 'development';
  
  switch (env) {
    case 'staging':
      return 'staging';
    case 'production':
      return 'production';
    default:
      return 'development';
  }
}

// Get configuration for current environment
export function getEnvironmentConfig(): EnvironmentConfig {
  const environment = getCurrentEnvironment();
  
  switch (environment) {
    case 'staging':
      return stagingConfig;
    case 'production':
      return productionConfig;
    default:
      return developmentConfig;
  }
}

// Feature flag utilities
export function isFeatureEnabled(feature: keyof EnvironmentConfig['features']): boolean {
  const config = getEnvironmentConfig();
  return config.features[feature];
}

// Environment checks
export function isDevelopment(): boolean {
  return getCurrentEnvironment() === 'development';
}

export function isStaging(): boolean {
  return getCurrentEnvironment() === 'staging';
}

export function isProduction(): boolean {
  return getCurrentEnvironment() === 'production';
}

// Validate environment configuration
export function validateEnvironmentConfig(): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const config = getEnvironmentConfig();
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields validation
  if (!config.supabase.url) {
    errors.push('Supabase URL is required');
  }

  if (!config.supabase.anonKey) {
    errors.push('Supabase anonymous key is required');
  }

  // Production-specific validations
  if (isProduction()) {
    if (!config.sentry.dsn) {
      warnings.push('Sentry DSN not configured for production');
    }

    if (!config.analytics.googleAnalyticsId) {
      warnings.push('Google Analytics not configured for production');
    }

    if (config.features.enableDevTools) {
      warnings.push('Dev tools should be disabled in production');
    }

    if (config.logging.enableConsoleLogging) {
      warnings.push('Console logging should be disabled in production');
    }
  }

  // Security validations
  if (!isProduction() && config.security.encryptLocalStorage) {
    warnings.push('Local storage encryption enabled in non-production environment');
  }

  // URL validation
  try {
    new URL(config.supabase.url);
  } catch {
    errors.push('Invalid Supabase URL format');
  }

  try {
    new URL(config.api.baseUrl);
  } catch {
    errors.push('Invalid API base URL format');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// Environment info for debugging
export function getEnvironmentInfo() {
  const config = getEnvironmentConfig();
  const validation = validateEnvironmentConfig();

  return {
    environment: config.environment,
    timestamp: new Date().toISOString(),
    version: import.meta.env.VITE_APP_VERSION || 'unknown',
    buildTime: import.meta.env.VITE_BUILD_TIME || 'unknown',
    commit: import.meta.env.VITE_COMMIT_SHA || 'unknown',
    validation,
    features: config.features,
    urls: {
      supabase: config.supabase.url,
      api: config.api.baseUrl,
    },
  };
}

// Configuration override for testing
let configOverride: Partial<EnvironmentConfig> | null = null;

export function overrideConfig(override: Partial<EnvironmentConfig>): void {
  configOverride = override;
}

export function resetConfigOverride(): void {
  configOverride = null;
}

// Get configuration with potential override
export function getConfig(): EnvironmentConfig {
  const baseConfig = getEnvironmentConfig();
  
  if (configOverride) {
    return {
      ...baseConfig,
      ...configOverride,
    };
  }
  
  return baseConfig;
}

// Environment-specific logging
export class EnvironmentLogger {
  private config = getConfig();

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.debug(`[${this.config.environment.toUpperCase()}]`, message, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.info(`[${this.config.environment.toUpperCase()}]`, message, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(`[${this.config.environment.toUpperCase()}]`, message, ...args);
    }
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(`[${this.config.environment.toUpperCase()}]`, message, ...args);
    }

    // Send to remote logging service
    if (this.config.logging.enableRemoteLogging) {
      this.sendToRemoteLogging('error', message, ...args);
    }
  }

  private shouldLog(level: 'debug' | 'info' | 'warn' | 'error'): boolean {
    if (!this.config.logging.enableConsoleLogging) {
      return false;
    }

    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.config.logging.level);
    const messageLevelIndex = levels.indexOf(level);

    return messageLevelIndex >= currentLevelIndex;
  }

  private async sendToRemoteLogging(level: string, message: string, ...args: any[]): Promise<void> {
    if (!this.config.logging.logflareToken) {
      return;
    }

    try {
      const payload = {
        level,
        message,
        args,
        timestamp: new Date().toISOString(),
        environment: this.config.environment,
        url: window.location.href,
        userAgent: navigator.userAgent,
      };

      await fetch('https://api.logflare.app/logs/json', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': this.config.logging.logflareToken,
        },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      // Silently fail remote logging to avoid infinite loops
      console.warn('Failed to send log to remote service:', error);
    }
  }
}

// Export singleton logger
export const logger = new EnvironmentLogger();
