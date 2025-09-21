// Webhook security and protection utilities

import crypto from 'crypto';
import { WebhookRateLimiter, rateLimitConfigs } from './rate-limiter';

export interface WebhookConfig {
  secret: string;
  tolerance: number; // Timestamp tolerance in seconds
  algorithms: string[];
  requiredHeaders: string[];
  ipWhitelist?: string[];
  maxPayloadSize: number; // bytes
}

export interface WebhookVerificationResult {
  isValid: boolean;
  errors: string[];
  metadata: {
    timestamp: number;
    source?: string;
    signature?: string;
  };
}

export interface WebhookRequest {
  headers: Record<string, string>;
  body: string | Buffer;
  ip?: string;
  method: string;
  url: string;
}

export class WebhookProtector {
  private configs: Map<string, WebhookConfig> = new Map();
  private rateLimiter: WebhookRateLimiter;
  private defaultConfig: WebhookConfig = {
    secret: process.env.WEBHOOK_SECRET || 'default-secret-change-me',
    tolerance: 300, // 5 minutes
    algorithms: ['sha256', 'sha1'],
    requiredHeaders: ['x-signature', 'x-timestamp'],
    maxPayloadSize: 1024 * 1024, // 1MB
  };

  constructor(rateLimiter?: WebhookRateLimiter) {
    this.rateLimiter = rateLimiter || new WebhookRateLimiter(rateLimitConfigs.webhook);
    
    // Configure different webhook types
    this.setupWebhookConfigs();
  }

  private setupWebhookConfigs() {
    // Stripe webhooks
    this.configs.set('stripe', {
      ...this.defaultConfig,
      secret: process.env.STRIPE_WEBHOOK_SECRET || this.defaultConfig.secret,
      requiredHeaders: ['stripe-signature'],
      tolerance: 300
    });

    // GitHub webhooks
    this.configs.set('github', {
      ...this.defaultConfig,
      secret: process.env.GITHUB_WEBHOOK_SECRET || this.defaultConfig.secret,
      requiredHeaders: ['x-github-signature-256', 'x-github-event'],
      algorithms: ['sha256']
    });

    // Supabase webhooks
    this.configs.set('supabase', {
      ...this.defaultConfig,
      secret: process.env.SUPABASE_WEBHOOK_SECRET || this.defaultConfig.secret,
      requiredHeaders: ['x-supabase-signature', 'x-supabase-event-type'],
      tolerance: 600 // 10 minutes
    });

    // Custom API webhooks
    this.configs.set('api', {
      ...this.defaultConfig,
      secret: process.env.API_WEBHOOK_SECRET || this.defaultConfig.secret,
      requiredHeaders: ['x-api-signature', 'x-api-timestamp'],
      ipWhitelist: (process.env.API_WEBHOOK_IPS || '').split(',').filter(Boolean)
    });

    // Zapier webhooks
    this.configs.set('zapier', {
      ...this.defaultConfig,
      secret: process.env.ZAPIER_WEBHOOK_SECRET || this.defaultConfig.secret,
      requiredHeaders: ['x-zapier-signature'],
      tolerance: 900 // 15 minutes
    });
  }

  async verifyWebhook(
    type: string,
    request: WebhookRequest
  ): Promise<WebhookVerificationResult> {
    const config = this.configs.get(type) || this.defaultConfig;
    const errors: string[] = [];
    let timestamp = Date.now() / 1000;

    try {
      // 1. Check rate limiting
      const rateLimitResult = await this.rateLimiter.checkWebhookRateLimit(type, request);
      if (!rateLimitResult.allowed) {
        errors.push('Rate limit exceeded');
      }

      // 2. Validate method
      if (request.method !== 'POST') {
        errors.push(`Invalid method: ${request.method}`);
      }

      // 3. Check IP whitelist
      if (config.ipWhitelist && config.ipWhitelist.length > 0) {
        if (!request.ip || !config.ipWhitelist.includes(request.ip)) {
          errors.push('IP not whitelisted');
        }
      }

      // 4. Check payload size
      const bodySize = Buffer.isBuffer(request.body) 
        ? request.body.length 
        : Buffer.byteLength(request.body, 'utf8');
      
      if (bodySize > config.maxPayloadSize) {
        errors.push(`Payload too large: ${bodySize} bytes`);
      }

      // 5. Validate required headers
      for (const header of config.requiredHeaders) {
        if (!request.headers[header.toLowerCase()]) {
          errors.push(`Missing required header: ${header}`);
        }
      }

      // 6. Verify timestamp (if provided)
      const timestampHeader = request.headers['x-timestamp'] || request.headers['x-api-timestamp'];
      if (timestampHeader) {
        timestamp = parseInt(timestampHeader);
        const now = Date.now() / 1000;
        const diff = Math.abs(now - timestamp);
        
        if (diff > config.tolerance) {
          errors.push(`Timestamp too old or too new: ${diff}s difference`);
        }
      }

      // 7. Verify signature
      const signatureValid = this.verifySignature(type, request, config);
      if (!signatureValid.isValid) {
        errors.push(...signatureValid.errors);
      }

      // 8. Validate JSON payload (if applicable)
      if (request.headers['content-type']?.includes('application/json')) {
        try {
          JSON.parse(request.body.toString());
        } catch (error) {
          errors.push('Invalid JSON payload');
        }
      }

      return {
        isValid: errors.length === 0,
        errors,
        metadata: {
          timestamp,
          source: request.headers['user-agent'] || request.ip,
          signature: this.extractSignature(type, request)
        }
      };

    } catch (error) {
      errors.push(`Verification error: ${error instanceof Error ? error.message : String(error)}`);
      return {
        isValid: false,
        errors,
        metadata: { timestamp }
      };
    }
  }

  private verifySignature(
    type: string,
    request: WebhookRequest,
    config: WebhookConfig
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      switch (type) {
        case 'stripe':
          return this.verifyStripeSignature(request, config);
        case 'github':
          return this.verifyGitHubSignature(request, config);
        case 'supabase':
          return this.verifySupabaseSignature(request, config);
        default:
          return this.verifyGenericSignature(request, config);
      }
    } catch (error) {
      errors.push(`Signature verification failed: ${error instanceof Error ? error.message : String(error)}`);
      return { isValid: false, errors };
    }
  }

  private verifyStripeSignature(
    request: WebhookRequest,
    config: WebhookConfig
  ): { isValid: boolean; errors: string[] } {
    const signature = request.headers['stripe-signature'];
    if (!signature) {
      return { isValid: false, errors: ['Missing Stripe signature'] };
    }

    const elements = signature.split(',').reduce((acc: any, element) => {
      const [key, value] = element.split('=');
      if (key === 't') acc.timestamp = value;
      if (key === 'v1') acc.signatures = [...(acc.signatures || []), value];
      return acc;
    }, {});

    if (!elements.timestamp || !elements.signatures) {
      return { isValid: false, errors: ['Invalid Stripe signature format'] };
    }

    const payload = `${elements.timestamp}.${request.body}`;
    const expectedSignature = crypto
      .createHmac('sha256', config.secret)
      .update(payload, 'utf8')
      .digest('hex');

    const isValid = elements.signatures.some((sig: string) => 
      crypto.timingSafeEqual(Buffer.from(expectedSignature, 'hex'), Buffer.from(sig, 'hex'))
    );

    return {
      isValid,
      errors: isValid ? [] : ['Invalid Stripe signature']
    };
  }

  private verifyGitHubSignature(
    request: WebhookRequest,
    config: WebhookConfig
  ): { isValid: boolean; errors: string[] } {
    const signature = request.headers['x-github-signature-256'];
    if (!signature) {
      return { isValid: false, errors: ['Missing GitHub signature'] };
    }

    const expectedSignature = crypto
      .createHmac('sha256', config.secret)
      .update(request.body)
      .digest('hex');

    const providedSignature = signature.replace('sha256=', '');
    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(providedSignature, 'hex')
    );

    return {
      isValid,
      errors: isValid ? [] : ['Invalid GitHub signature']
    };
  }

  private verifySupabaseSignature(
    request: WebhookRequest,
    config: WebhookConfig
  ): { isValid: boolean; errors: string[] } {
    const signature = request.headers['x-supabase-signature'];
    if (!signature) {
      return { isValid: false, errors: ['Missing Supabase signature'] };
    }

    // Supabase uses JWT-style signatures
    try {
      const [header, payload, sig] = signature.split('.');
      const expectedSignature = crypto
        .createHmac('sha256', config.secret)
        .update(`${header}.${payload}`)
        .digest('base64url');

      const isValid = crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(sig)
      );

      return {
        isValid,
        errors: isValid ? [] : ['Invalid Supabase signature']
      };
    } catch (error) {
      return { isValid: false, errors: ['Invalid Supabase signature format'] };
    }
  }

  private verifyGenericSignature(
    request: WebhookRequest,
    config: WebhookConfig
  ): { isValid: boolean; errors: string[] } {
    const signature = request.headers['x-signature'] || request.headers['x-api-signature'];
    if (!signature) {
      return { isValid: false, errors: ['Missing signature'] };
    }

    // Try different algorithms
    for (const algorithm of config.algorithms) {
      try {
        const expectedSignature = crypto
          .createHmac(algorithm, config.secret)
          .update(request.body)
          .digest('hex');

        const providedSignature = signature.replace(`${algorithm}=`, '');
        
        if (crypto.timingSafeEqual(
          Buffer.from(expectedSignature, 'hex'),
          Buffer.from(providedSignature, 'hex')
        )) {
          return { isValid: true, errors: [] };
        }
      } catch (error) {
        // Continue to next algorithm
      }
    }

    return { isValid: false, errors: ['Invalid signature'] };
  }

  private extractSignature(type: string, request: WebhookRequest): string | undefined {
    switch (type) {
      case 'stripe':
        return request.headers['stripe-signature'];
      case 'github':
        return request.headers['x-github-signature-256'];
      case 'supabase':
        return request.headers['x-supabase-signature'];
      default:
        return request.headers['x-signature'] || request.headers['x-api-signature'];
    }
  }

  // Generate a signature for outgoing webhooks
  generateSignature(
    type: string,
    payload: string | Buffer,
    algorithm: string = 'sha256'
  ): string {
    const config = this.configs.get(type) || this.defaultConfig;
    
    const signature = crypto
      .createHmac(algorithm, config.secret)
      .update(payload)
      .digest('hex');

    return `${algorithm}=${signature}`;
  }

  // Webhook replay protection
  private replayCache = new Map<string, number>();

  checkReplayAttack(signature: string, timestamp: number): boolean {
    const key = crypto.createHash('sha256').update(signature).digest('hex');
    const cachedTimestamp = this.replayCache.get(key);
    
    if (cachedTimestamp && cachedTimestamp >= timestamp) {
      return true; // Replay detected
    }
    
    this.replayCache.set(key, timestamp);
    
    // Cleanup old entries periodically
    if (this.replayCache.size > 10000) {
      const cutoff = Date.now() / 1000 - 3600; // 1 hour ago
      for (const [k, v] of this.replayCache.entries()) {
        if (v < cutoff) {
          this.replayCache.delete(k);
        }
      }
    }
    
    return false;
  }

  // Log webhook events for monitoring
  logWebhookEvent(
    type: string,
    request: WebhookRequest,
    verification: WebhookVerificationResult,
    processingTime: number
  ): void {
    const logData = {
      timestamp: new Date().toISOString(),
      webhookType: type,
      source: request.headers['user-agent'] || 'unknown',
      ip: request.ip || 'unknown',
      isValid: verification.isValid,
      errors: verification.errors,
      processingTime: `${processingTime}ms`,
      payloadSize: Buffer.isBuffer(request.body) 
        ? request.body.length 
        : Buffer.byteLength(request.body, 'utf8')
    };

    if (import.meta.env.DEV) {
      console.log('Webhook Event:', JSON.stringify(logData, null, 2));
    }

    // In production, you might want to send this to a logging service
    if (import.meta.env.PROD) {
      // Send to logging service (DataDog, CloudWatch, etc.)
    }
  }

  // Health check for webhook endpoints
  getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    checks: Record<string, boolean>;
    rateLimits: Record<string, any>;
  } {
    const checks = {
      secretsConfigured: Array.from(this.configs.values()).every(config => 
        config.secret !== 'default-secret-change-me'
      ),
      rateLimiterActive: !!this.rateLimiter,
      cacheSize: this.replayCache.size < 10000
    };

    const healthyChecks = Object.values(checks).filter(Boolean).length;
    const totalChecks = Object.keys(checks).length;

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    if (healthyChecks === 0) status = 'unhealthy';
    else if (healthyChecks < totalChecks) status = 'degraded';

    return {
      status,
      checks,
      rateLimits: {} // Rate limit status would be populated here
    };
  }
}

// Singleton instance
export const webhookProtector = new WebhookProtector();

// Express middleware for webhook protection
export const createWebhookMiddleware = (type: string, protector: WebhookProtector = webhookProtector) => {
  return async (req: any, res: any, next: any) => {
    const startTime = performance.now();
    
    try {
      const webhookRequest: WebhookRequest = {
        headers: req.headers,
        body: req.body || req.rawBody || '',
        ip: req.ip || req.connection.remoteAddress,
        method: req.method,
        url: req.url
      };

      const verification = await protector.verifyWebhook(type, webhookRequest);
      const processingTime = performance.now() - startTime;

      // Log the event
      protector.logWebhookEvent(type, webhookRequest, verification, processingTime);

      if (!verification.isValid) {
        return res.status(400).json({
          error: 'Webhook verification failed',
          details: verification.errors
        });
      }

      // Add verification data to request for downstream handlers
      req.webhookVerification = verification;
      next();

    } catch (error) {
      const processingTime = performance.now() - startTime;
      console.error('Webhook middleware error:', error);
      
      res.status(500).json({
        error: 'Webhook processing error'
      });
    }
  };
};
