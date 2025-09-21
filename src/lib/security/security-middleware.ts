// Comprehensive security middleware for DealHaven Suite

import { RateLimiter, createRateLimiter, rateLimitConfigs } from './rate-limiter';
import { WebhookProtector, createWebhookMiddleware } from './webhook-protection';

export interface SecurityConfig {
  rateLimiting: {
    enabled: boolean;
    configs: Record<string, keyof typeof rateLimitConfigs>;
    customRules: Record<string, any>;
  };
  cors: {
    enabled: boolean;
    origins: string[];
    credentials: boolean;
    methods: string[];
    headers: string[];
  };
  headers: {
    enabled: boolean;
    hsts: boolean;
    noSniff: boolean;
    frameOptions: string;
    xssProtection: boolean;
    csp: string;
  };
  authentication: {
    required: boolean;
    exemptPaths: string[];
    tokenValidation: boolean;
  };
  logging: {
    enabled: boolean;
    logLevel: 'info' | 'warn' | 'error' | 'debug';
    sensitiveFields: string[];
  };
}

export const defaultSecurityConfig: SecurityConfig = {
  rateLimiting: {
    enabled: true,
    configs: {
      '/api/auth': 'auth',
      '/api/upload': 'upload',
      '/api/search': 'search',
      '/api': 'moderate',
      '/webhooks': 'webhook'
    },
    customRules: {}
  },
  cors: {
    enabled: true,
    origins: ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    headers: ['Content-Type', 'Authorization', 'X-Requested-With']
  },
  headers: {
    enabled: true,
    hsts: true,
    noSniff: true,
    frameOptions: 'DENY',
    xssProtection: true,
    csp: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https:; connect-src 'self' https: wss:;"
  },
  authentication: {
    required: true,
    exemptPaths: ['/api/health', '/api/auth/login', '/api/auth/signup', '/webhooks'],
    tokenValidation: true
  },
  logging: {
    enabled: true,
    logLevel: 'info',
    sensitiveFields: ['password', 'token', 'secret', 'ssn', 'credit_card']
  }
};

export class SecurityMiddleware {
  private config: SecurityConfig;
  private rateLimiters: Map<string, RateLimiter> = new Map();
  private webhookProtector: WebhookProtector;

  constructor(config: SecurityConfig = defaultSecurityConfig) {
    this.config = config;
    this.webhookProtector = new WebhookProtector();
    this.initializeRateLimiters();
  }

  private initializeRateLimiters() {
    if (!this.config.rateLimiting.enabled) return;

    Object.entries(this.config.rateLimiting.configs).forEach(([path, configName]) => {
      const limiter = createRateLimiter(configName);
      this.rateLimiters.set(path, limiter);
    });
  }

  // Main security middleware factory
  create() {
    return {
      cors: this.createCorsMiddleware(),
      security: this.createSecurityHeadersMiddleware(),
      rateLimit: this.createRateLimitMiddleware(),
      auth: this.createAuthMiddleware(),
      webhook: this.createWebhookMiddlewares(),
      logging: this.createLoggingMiddleware(),
      errorHandler: this.createErrorHandler()
    };
  }

  private createCorsMiddleware() {
    if (!this.config.cors.enabled) {
      return (req: any, res: any, next: any) => next();
    }

    return (req: any, res: any, next: any) => {
      const origin = req.headers.origin;
      
      // Handle preflight requests
      if (req.method === 'OPTIONS') {
        res.header('Access-Control-Allow-Origin', origin);
        res.header('Access-Control-Allow-Methods', this.config.cors.methods.join(', '));
        res.header('Access-Control-Allow-Headers', this.config.cors.headers.join(', '));
        res.header('Access-Control-Allow-Credentials', this.config.cors.credentials.toString());
        res.header('Access-Control-Max-Age', '86400'); // 24 hours
        return res.status(204).end();
      }

      // Check origin
      if (origin && this.config.cors.origins.includes(origin)) {
        res.header('Access-Control-Allow-Origin', origin);
      } else if (this.config.cors.origins.includes('*')) {
        res.header('Access-Control-Allow-Origin', '*');
      }

      if (this.config.cors.credentials) {
        res.header('Access-Control-Allow-Credentials', 'true');
      }

      next();
    };
  }

  private createSecurityHeadersMiddleware() {
    if (!this.config.headers.enabled) {
      return (req: any, res: any, next: any) => next();
    }

    return (req: any, res: any, next: any) => {
      // HSTS
      if (this.config.headers.hsts && req.secure) {
        res.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
      }

      // Content type sniffing protection
      if (this.config.headers.noSniff) {
        res.header('X-Content-Type-Options', 'nosniff');
      }

      // Frame options
      res.header('X-Frame-Options', this.config.headers.frameOptions);

      // XSS protection
      if (this.config.headers.xssProtection) {
        res.header('X-XSS-Protection', '1; mode=block');
      }

      // Content Security Policy
      if (this.config.headers.csp) {
        res.header('Content-Security-Policy', this.config.headers.csp);
      }

      // Additional security headers
      res.header('Referrer-Policy', 'strict-origin-when-cross-origin');
      res.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

      next();
    };
  }

  private createRateLimitMiddleware() {
    if (!this.config.rateLimiting.enabled) {
      return (req: any, res: any, next: any) => next();
    }

    return async (req: any, res: any, next: any) => {
      try {
        // Find matching rate limiter
        let limiter: RateLimiter | undefined;
        let matchedPath = '';

        for (const [path, rateLimiter] of this.rateLimiters.entries()) {
          if (req.path.startsWith(path)) {
            if (path.length > matchedPath.length) {
              limiter = rateLimiter;
              matchedPath = path;
            }
          }
        }

        if (!limiter) {
          return next();
        }

        const result = await limiter.checkRateLimit(req);
        
        // Add rate limit headers
        Object.entries(result.headers).forEach(([key, value]) => {
          res.header(key, value);
        });

        if (!result.allowed) {
          return res.status(429).json({
            error: 'Rate limit exceeded',
            retryAfter: result.info.retryAfter,
            resetTime: result.info.resetTime
          });
        }

        next();
      } catch (error) {
        console.error('Rate limiting error:', error);
        next(); // Continue on rate limiting errors
      }
    };
  }

  private createAuthMiddleware() {
    if (!this.config.authentication.required) {
      return (req: any, res: any, next: any) => next();
    }

    return async (req: any, res: any, next: any) => {
      // Check if path is exempt
      const isExempt = this.config.authentication.exemptPaths.some(exemptPath => 
        req.path.startsWith(exemptPath)
      );

      if (isExempt) {
        return next();
      }

      // Check for authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({
          error: 'Authentication required',
          message: 'Missing authorization header'
        });
      }

      try {
        // Extract token
        const token = authHeader.startsWith('Bearer ') 
          ? authHeader.slice(7)
          : authHeader;

        if (!token) {
          return res.status(401).json({
            error: 'Authentication required',
            message: 'Invalid authorization header format'
          });
        }

        // Validate token (implement your token validation logic)
        if (this.config.authentication.tokenValidation) {
          const isValidToken = await this.validateToken(token);
          if (!isValidToken) {
            return res.status(401).json({
              error: 'Authentication failed',
              message: 'Invalid or expired token'
            });
          }
        }

        // Add user info to request
        req.token = token;
        req.user = await this.getUserFromToken(token);

        next();
      } catch (error) {
        console.error('Authentication error:', error);
        return res.status(401).json({
          error: 'Authentication failed',
          message: 'Token validation error'
        });
      }
    };
  }

  private createWebhookMiddlewares() {
    const webhookTypes = ['stripe', 'github', 'supabase', 'api', 'zapier'];
    const middlewares: Record<string, any> = {};

    webhookTypes.forEach(type => {
      middlewares[type] = createWebhookMiddleware(type, this.webhookProtector);
    });

    return middlewares;
  }

  private createLoggingMiddleware() {
    if (!this.config.logging.enabled) {
      return (req: any, res: any, next: any) => next();
    }

    return (req: any, res: any, next: any) => {
      const startTime = Date.now();
      const originalSend = res.send;

      res.send = function(body: any) {
        const duration = Date.now() - startTime;
        
        // Log request
        const logData = {
          timestamp: new Date().toISOString(),
          method: req.method,
          url: req.url,
          ip: req.ip || req.connection?.remoteAddress,
          userAgent: req.headers['user-agent'],
          status: res.statusCode,
          duration: `${duration}ms`,
          size: body ? Buffer.byteLength(body) : 0
        };

        // Remove sensitive data
        const sanitizedLog = this.sanitizeLogData(logData, req.body);

        console.log(JSON.stringify(sanitizedLog));

        originalSend.call(this, body);
      }.bind(res);

      next();
    };
  }

  private createErrorHandler() {
    return (error: any, req: any, res: any, next: any) => {
      console.error('Security middleware error:', error);

      // Don't leak error details in production
      const isDevelopment = import.meta.env.DEV;
      
      const errorResponse = {
        error: 'Internal server error',
        ...(isDevelopment && { details: error.message, stack: error.stack })
      };

      res.status(500).json(errorResponse);
    };
  }

  private sanitizeLogData(logData: any, body?: any): any {
    const sanitized = { ...logData };
    
    if (body) {
      sanitized.body = this.removeSensitiveFields(body);
    }

    return sanitized;
  }

  private removeSensitiveFields(obj: any): any {
    if (!obj || typeof obj !== 'object') return obj;

    const sanitized = { ...obj };
    
    this.config.logging.sensitiveFields.forEach(field => {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    });

    // Recursively sanitize nested objects
    Object.keys(sanitized).forEach(key => {
      if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.removeSensitiveFields(sanitized[key]);
      }
    });

    return sanitized;
  }

  private async validateToken(token: string): Promise<boolean> {
    // Implement your token validation logic here
    // This could involve JWT verification, database lookup, etc.
    try {
      // Placeholder implementation
      if (token === 'invalid') return false;
      
      // In a real implementation, you might:
      // 1. Verify JWT signature
      // 2. Check token expiration
      // 3. Validate against database
      // 4. Check token blacklist
      
      return true;
    } catch (error) {
      return false;
    }
  }

  private async getUserFromToken(token: string): Promise<any> {
    // Extract user information from token
    // This could involve JWT decoding, database lookup, etc.
    try {
      // Placeholder implementation
      return {
        id: 'user-123',
        email: 'user@example.com',
        role: 'user'
      };
    } catch (error) {
      return null;
    }
  }

  // Health check for security middleware
  getSecurityStatus() {
    return {
      timestamp: new Date().toISOString(),
      rateLimiting: {
        enabled: this.config.rateLimiting.enabled,
        rules: Object.keys(this.rateLimiters).length
      },
      cors: {
        enabled: this.config.cors.enabled,
        origins: this.config.cors.origins.length
      },
      authentication: {
        enabled: this.config.authentication.required,
        exemptions: this.config.authentication.exemptPaths.length
      },
      logging: {
        enabled: this.config.logging.enabled,
        level: this.config.logging.logLevel
      },
      webhookProtection: this.webhookProtector.getHealthStatus()
    };
  }

  // Update security configuration
  updateConfig(newConfig: Partial<SecurityConfig>) {
    this.config = { ...this.config, ...newConfig };
    
    // Reinitialize rate limiters if config changed
    if (newConfig.rateLimiting) {
      this.rateLimiters.clear();
      this.initializeRateLimiters();
    }
  }
}

// Export singleton instance
export const securityMiddleware = new SecurityMiddleware();

// Express.js integration helper
export const applySecurityMiddleware = (app: any, config?: SecurityConfig) => {
  const security = config ? new SecurityMiddleware(config) : securityMiddleware;
  const middlewares = security.create();

  // Apply middlewares in correct order
  app.use(middlewares.logging);
  app.use(middlewares.cors);
  app.use(middlewares.security);
  app.use(middlewares.rateLimit);
  
  // Webhook-specific routes
  Object.entries(middlewares.webhook).forEach(([type, middleware]) => {
    app.use(`/webhooks/${type}`, middleware);
  });

  app.use(middlewares.auth);
  app.use(middlewares.errorHandler);

  return security;
};
