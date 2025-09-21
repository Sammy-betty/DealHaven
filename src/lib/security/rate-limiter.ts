// Rate limiting utilities for API endpoints and webhooks

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  keyGenerator?: (request: any) => string; // Function to generate rate limit key
  skipFailedRequests?: boolean; // Don't count failed requests towards limit
  skipSuccessfulRequests?: boolean; // Don't count successful requests towards limit
  message?: string; // Error message when rate limit exceeded
  standardHeaders?: boolean; // Send standard rate limit headers
  legacyHeaders?: boolean; // Send legacy rate limit headers
}

export interface RateLimitInfo {
  totalRequests: number;
  remainingRequests: number;
  resetTime: Date;
  retryAfter: number; // seconds
}

export interface RateLimitStore {
  get(key: string): Promise<RateLimitInfo | null>;
  set(key: string, info: RateLimitInfo, ttl: number): Promise<void>;
  increment(key: string): Promise<RateLimitInfo>;
  reset(key: string): Promise<void>;
}

// In-memory rate limit store (for development/single instance)
class MemoryRateLimitStore implements RateLimitStore {
  private store = new Map<string, { info: RateLimitInfo; expiry: number }>();

  async get(key: string): Promise<RateLimitInfo | null> {
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.expiry) {
      this.store.delete(key);
      return null;
    }
    return entry.info;
  }

  async set(key: string, info: RateLimitInfo, ttl: number): Promise<void> {
    this.store.set(key, {
      info,
      expiry: Date.now() + ttl
    });
  }

  async increment(key: string): Promise<RateLimitInfo> {
    const existing = await this.get(key);
    if (existing) {
      existing.totalRequests++;
      existing.remainingRequests = Math.max(0, existing.remainingRequests - 1);
      await this.set(key, existing, existing.resetTime.getTime() - Date.now());
      return existing;
    }

    // Create new entry
    const resetTime = new Date(Date.now() + 60000); // 1 minute default
    const info: RateLimitInfo = {
      totalRequests: 1,
      remainingRequests: 99, // 100 - 1
      resetTime,
      retryAfter: Math.ceil((resetTime.getTime() - Date.now()) / 1000)
    };

    await this.set(key, info, resetTime.getTime() - Date.now());
    return info;
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  // Cleanup expired entries periodically
  startCleanup() {
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store.entries()) {
        if (now > entry.expiry) {
          this.store.delete(key);
        }
      }
    }, 60000); // Cleanup every minute
  }
}

// Redis-based rate limit store (for production/distributed systems)
class RedisRateLimitStore implements RateLimitStore {
  private redis: any; // Redis client

  constructor(redisClient: any) {
    this.redis = redisClient;
  }

  async get(key: string): Promise<RateLimitInfo | null> {
    const data = await this.redis.get(`rate_limit:${key}`);
    return data ? JSON.parse(data) : null;
  }

  async set(key: string, info: RateLimitInfo, ttl: number): Promise<void> {
    await this.redis.setex(
      `rate_limit:${key}`,
      Math.ceil(ttl / 1000),
      JSON.stringify(info)
    );
  }

  async increment(key: string): Promise<RateLimitInfo> {
    const script = `
      local key = KEYS[1]
      local window = tonumber(ARGV[1])
      local limit = tonumber(ARGV[2])
      local now = tonumber(ARGV[3])
      
      local current = redis.call('GET', key)
      if current then
        current = cjson.decode(current)
        current.totalRequests = current.totalRequests + 1
        current.remainingRequests = math.max(0, current.remainingRequests - 1)
        local ttl = math.ceil((current.resetTime - now) / 1000)
        redis.call('SETEX', key, ttl, cjson.encode(current))
        return cjson.encode(current)
      else
        local resetTime = now + window
        local info = {
          totalRequests = 1,
          remainingRequests = limit - 1,
          resetTime = resetTime,
          retryAfter = math.ceil(window / 1000)
        }
        redis.call('SETEX', key, math.ceil(window / 1000), cjson.encode(info))
        return cjson.encode(info)
      end
    `;

    const result = await this.redis.eval(script, 1, `rate_limit:${key}`, 60000, 100, Date.now());
    return JSON.parse(result);
  }

  async reset(key: string): Promise<void> {
    await this.redis.del(`rate_limit:${key}`);
  }
}

export class RateLimiter {
  private config: RateLimitConfig;
  private store: RateLimitStore;

  constructor(config: RateLimitConfig, store?: RateLimitStore) {
    this.config = {
      windowMs: 60000, // 1 minute
      maxRequests: 100,
      message: 'Too many requests',
      standardHeaders: true,
      legacyHeaders: false,
      skipFailedRequests: false,
      skipSuccessfulRequests: false,
      keyGenerator: (req: any) => req.ip || 'anonymous',
      ...config
    };

    this.store = store || new MemoryRateLimitStore();
    
    // Start cleanup for memory store
    if (this.store instanceof MemoryRateLimitStore) {
      this.store.startCleanup();
    }
  }

  async checkRateLimit(request: any): Promise<{
    allowed: boolean;
    info: RateLimitInfo;
    headers: Record<string, string>;
  }> {
    const key = this.config.keyGenerator!(request);
    const info = await this.store.increment(key);
    
    const allowed = info.remainingRequests > 0;
    const headers: Record<string, string> = {};

    // Add standard headers
    if (this.config.standardHeaders) {
      headers['RateLimit-Limit'] = this.config.maxRequests.toString();
      headers['RateLimit-Remaining'] = info.remainingRequests.toString();
      headers['RateLimit-Reset'] = Math.ceil(info.resetTime.getTime() / 1000).toString();
    }

    // Add legacy headers
    if (this.config.legacyHeaders) {
      headers['X-RateLimit-Limit'] = this.config.maxRequests.toString();
      headers['X-RateLimit-Remaining'] = info.remainingRequests.toString();
      headers['X-RateLimit-Reset'] = Math.ceil(info.resetTime.getTime() / 1000).toString();
    }

    if (!allowed) {
      headers['Retry-After'] = info.retryAfter.toString();
    }

    return { allowed, info, headers };
  }

  async resetLimit(key: string): Promise<void> {
    await this.store.reset(key);
  }
}

// Webhook-specific rate limiter
export class WebhookRateLimiter extends RateLimiter {
  private webhookConfigs: Map<string, RateLimitConfig> = new Map();

  constructor(defaultConfig: RateLimitConfig, store?: RateLimitStore) {
    super(defaultConfig, store);
  }

  setWebhookConfig(webhookType: string, config: RateLimitConfig) {
    this.webhookConfigs.set(webhookType, config);
  }

  async checkWebhookRateLimit(
    webhookType: string, 
    request: any
  ): Promise<{ allowed: boolean; info: RateLimitInfo; headers: Record<string, string> }> {
    const config = this.webhookConfigs.get(webhookType) || this.config;
    const key = `webhook:${webhookType}:${config.keyGenerator!(request)}`;
    
    const tempLimiter = new RateLimiter(config, this.store);
    const modifiedRequest = { ...request, rateLimitKey: key };
    
    return tempLimiter.checkRateLimit(modifiedRequest);
  }
}

// Predefined rate limit configurations
export const rateLimitConfigs = {
  // API endpoints
  strict: {
    windowMs: 60000, // 1 minute
    maxRequests: 30,
    message: 'Rate limit exceeded. Please try again later.'
  },
  
  moderate: {
    windowMs: 60000, // 1 minute
    maxRequests: 100,
    message: 'Rate limit exceeded. Please try again later.'
  },
  
  lenient: {
    windowMs: 60000, // 1 minute
    maxRequests: 300,
    message: 'Rate limit exceeded. Please try again later.'
  },

  // Authentication endpoints
  auth: {
    windowMs: 900000, // 15 minutes
    maxRequests: 5,
    message: 'Too many authentication attempts. Please try again in 15 minutes.'
  },

  // File upload endpoints
  upload: {
    windowMs: 3600000, // 1 hour
    maxRequests: 50,
    message: 'Upload rate limit exceeded. Please try again later.'
  },

  // Webhooks
  webhook: {
    windowMs: 60000, // 1 minute
    maxRequests: 100,
    keyGenerator: (req: any) => req.headers['x-webhook-source'] || req.ip
  },

  // Search endpoints
  search: {
    windowMs: 60000, // 1 minute
    maxRequests: 200,
    message: 'Search rate limit exceeded. Please try again later.'
  }
};

// Utility functions
export function createRateLimiter(
  configName: keyof typeof rateLimitConfigs,
  customConfig?: Partial<RateLimitConfig>,
  store?: RateLimitStore
): RateLimiter {
  const baseConfig = rateLimitConfigs[configName];
  const finalConfig = { ...baseConfig, ...customConfig };
  return new RateLimiter(finalConfig, store);
}

export function createWebhookRateLimiter(
  defaultConfigName: keyof typeof rateLimitConfigs,
  store?: RateLimitStore
): WebhookRateLimiter {
  const baseConfig = rateLimitConfigs[defaultConfigName];
  return new WebhookRateLimiter(baseConfig, store);
}

// React hook for client-side rate limiting awareness
import { useState, useEffect, useCallback } from 'react';

interface ClientRateLimitState {
  isLimited: boolean;
  remainingRequests: number;
  resetTime: Date | null;
  retryAfter: number;
}

export const useRateLimit = (endpoint: string) => {
  const [state, setState] = useState<ClientRateLimitState>({
    isLimited: false,
    remainingRequests: 100,
    resetTime: null,
    retryAfter: 0
  });

  const updateFromHeaders = useCallback((headers: Headers) => {
    const limit = parseInt(headers.get('RateLimit-Limit') || '100');
    const remaining = parseInt(headers.get('RateLimit-Remaining') || '100');
    const reset = headers.get('RateLimit-Reset');
    const retryAfter = parseInt(headers.get('Retry-After') || '0');

    setState({
      isLimited: remaining === 0,
      remainingRequests: remaining,
      resetTime: reset ? new Date(parseInt(reset) * 1000) : null,
      retryAfter
    });
  }, []);

  const checkBeforeRequest = useCallback((): boolean => {
    return !state.isLimited || (state.resetTime && new Date() > state.resetTime);
  }, [state.isLimited, state.resetTime]);

  const handleResponse = useCallback((response: Response) => {
    updateFromHeaders(response.headers);
    return response;
  }, [updateFromHeaders]);

  const waitUntilReset = useCallback((): Promise<void> => {
    if (!state.isLimited || !state.resetTime) {
      return Promise.resolve();
    }

    const waitTime = state.resetTime.getTime() - Date.now();
    if (waitTime <= 0) {
      setState(prev => ({ ...prev, isLimited: false }));
      return Promise.resolve();
    }

    return new Promise(resolve => setTimeout(resolve, waitTime));
  }, [state.isLimited, state.resetTime]);

  return {
    ...state,
    checkBeforeRequest,
    handleResponse,
    waitUntilReset
  };
};
