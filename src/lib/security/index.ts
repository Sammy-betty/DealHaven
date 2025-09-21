// Security and Compliance Suite - Index
export * from './2fa';
export * from './session';
export * from './secrets';
export * from './data-retention';
export * from './gdpr';
export * from './pii-minimization';
export * from './audit-logging';

// Security Configuration
export interface SecurityConfig {
  encryption: {
    algorithm: 'AES-256-GCM' | 'ChaCha20-Poly1305';
    keyRotationDays: number;
    atRestEncryption: boolean;
    inTransitTLS: boolean;
  };
  authentication: {
    require2FA: boolean;
    sessionTimeoutMinutes: number;
    maxConcurrentSessions: number;
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireLowercase: boolean;
      requireNumbers: boolean;
      requireSymbols: boolean;
      preventReuse: number;
    };
  };
  audit: {
    logAllDataAccess: boolean;
    logAllModifications: boolean;
    retentionYears: number;
    tamperProtection: boolean;
    realTimeAlerting: boolean;
  };
  compliance: {
    gdprCompliance: boolean;
    dataMinimization: boolean;
    consentManagement: boolean;
    rightToBeForgotten: boolean;
    dataPortability: boolean;
  };
  privacy: {
    piiEncryption: boolean;
    fieldLevelSecurity: boolean;
    dataPseudonymization: boolean;
    automaticRedaction: boolean;
  };
}

export const defaultSecurityConfig: SecurityConfig = {
  encryption: {
    algorithm: 'AES-256-GCM',
    keyRotationDays: 90,
    atRestEncryption: true,
    inTransitTLS: true,
  },
  authentication: {
    require2FA: true,
    sessionTimeoutMinutes: 480, // 8 hours
    maxConcurrentSessions: 5,
    passwordPolicy: {
      minLength: 12,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: true,
      preventReuse: 12,
    },
  },
  audit: {
    logAllDataAccess: true,
    logAllModifications: true,
    retentionYears: 7,
    tamperProtection: true,
    realTimeAlerting: true,
  },
  compliance: {
    gdprCompliance: true,
    dataMinimization: true,
    consentManagement: true,
    rightToBeForgotten: true,
    dataPortability: true,
  },
  privacy: {
    piiEncryption: true,
    fieldLevelSecurity: true,
    dataPseudonymization: true,
    automaticRedaction: true,
  },
};

// Security middleware for API routes
export class SecurityMiddleware {
  static async validateSession(request: any): Promise<boolean> {
    const { sessionManagementService } = await import('./session');
    const sessionToken = request.headers.authorization?.replace('Bearer ', '');
    
    if (!sessionToken) return false;
    
    const session = await sessionManagementService.validateSession(sessionToken);
    return !!session;
  }

  static async logApiAccess(request: any, response: any): Promise<void> {
    const { auditLoggingService } = await import('./audit-logging');
    
    await auditLoggingService.logDataAccess(
      request.user?.id || 'anonymous',
      request.user?.tenant_id || 'unknown',
      'api_endpoint',
      request.url,
      request.method.toLowerCase(),
      response.status >= 400 ? 'failure' : 'success',
      {
        endpoint: request.url,
        method: request.method,
        status_code: response.status,
        user_agent: request.headers['user-agent'],
        response_time: response.responseTime,
      }
    );
  }

  static async enforceFieldLevelSecurity(
    tableName: string,
    data: Record<string, any>,
    userId: string,
    tenantId: string,
    action: 'read' | 'write' = 'read'
  ): Promise<Record<string, any>> {
    const { piiMinimizationService } = await import('./pii-minimization');
    const filteredData: Record<string, any> = {};

    for (const [field, value] of Object.entries(data)) {
      const hasAccess = await piiMinimizationService.checkFieldAccess(
        tableName,
        field,
        userId,
        tenantId,
        action
      );

      if (hasAccess) {
        filteredData[field] = value;
      } else {
        // Return masked version for unauthorized access
        if (action === 'read' && typeof value === 'string') {
          filteredData[field] = '*'.repeat(Math.min(value.length, 8));
        }
      }
    }

    return filteredData;
  }
}

// Security utilities
export class SecurityUtils {
  static generateSecureId(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return result;
  }

  static isSecureContext(): boolean {
    if (typeof window === 'undefined') return true; // Server-side
    return window.location.protocol === 'https:' || window.location.hostname === 'localhost';
  }

  static sanitizeInput(input: string): string {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim();
  }

  static validateEmailFormat(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static validatePhoneFormat(phone: string): boolean {
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  }

  static maskSensitiveData(data: any, fields: string[] = ['email', 'phone', 'ssn']): any {
    if (typeof data !== 'object' || data === null) return data;
    
    const masked = { ...data };
    
    for (const field of fields) {
      if (masked[field] && typeof masked[field] === 'string') {
        if (field === 'email') {
          const [local, domain] = masked[field].split('@');
          masked[field] = `${local.substring(0, 2)}***@${domain}`;
        } else if (field === 'phone') {
          masked[field] = `***-***-${masked[field].slice(-4)}`;
        } else if (field === 'ssn') {
          masked[field] = `***-**-${masked[field].slice(-4)}`;
        } else {
          masked[field] = '***';
        }
      }
    }
    
    return masked;
  }

  static checkPasswordStrength(password: string): {
    score: number;
    feedback: string[];
    isStrong: boolean;
  } {
    const feedback: string[] = [];
    let score = 0;

    if (password.length >= 8) score += 1;
    else feedback.push('Use at least 8 characters');

    if (password.length >= 12) score += 1;
    else feedback.push('Consider using 12+ characters for better security');

    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Include lowercase letters');

    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Include uppercase letters');

    if (/\d/.test(password)) score += 1;
    else feedback.push('Include numbers');

    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;
    else feedback.push('Include special characters');

    if (!/(.)\1{2,}/.test(password)) score += 1;
    else feedback.push('Avoid repeating characters');

    const commonPasswords = ['password', '123456', 'qwerty', 'admin'];
    if (!commonPasswords.some(common => password.toLowerCase().includes(common))) {
      score += 1;
    } else {
      feedback.push('Avoid common passwords');
    }

    return {
      score,
      feedback,
      isStrong: score >= 6,
    };
  }
}

// Security hooks for React components
export const useSecurityContext = () => {
  // This would be implemented as a React hook
  return {
    hasPermission: (resource: string, action: string) => {
      // Implement permission checking logic
      return true;
    },
    isFieldVisible: (tableName: string, fieldName: string) => {
      // Implement field-level security
      return true;
    },
    logUserAction: (action: string, resource: string, metadata?: any) => {
      // Log user actions for audit trail
    },
  };
};

// Export new security utilities
export * from './rate-limiter';
export * from './webhook-protection';
export * from './security-middleware';

// Export services for easy access
export { twoFactorService } from './2fa';
export { sessionManagementService } from './session';
export { secretsManagementService } from './secrets';
export { dataRetentionService } from './data-retention';
export { gdprService } from './gdpr';
export { piiMinimizationService } from './pii-minimization';
export { auditLoggingService } from './audit-logging';
