import { authenticator } from 'otplib';
import qrcode from 'qrcode';
import { supabase } from '@/integrations/supabase/client';

export interface TwoFactorSetup {
  secret: string;
  qr_code_data_url: string;
  backup_codes: string[];
}

export interface TwoFactorVerification {
  verified: boolean;
  error?: string;
}

export interface UserTwoFactor {
  id: string;
  user_id: string;
  tenant_id: string;
  is_enabled: boolean;
  secret_encrypted: string;
  backup_codes_encrypted: string[];
  backup_codes_used: string[];
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

class TwoFactorService {
  // Setup 2FA for a user
  async setupTwoFactor(userId: string, tenantId: string, userEmail: string): Promise<TwoFactorSetup> {
    try {
      // Generate a secret
      const secret = authenticator.generateSecret();
      
      // Generate backup codes (10 codes, 8 characters each)
      const backupCodes = Array.from({ length: 10 }, () => 
        Math.random().toString(36).substring(2, 10).toUpperCase()
      );

      // Create service name for TOTP
      const serviceName = 'DealHaven Suite';
      const label = `${serviceName} (${userEmail})`;
      
      // Generate QR code
      const otpauth = authenticator.keyuri(userEmail, serviceName, secret);
      const qrCodeDataUrl = await qrcode.toDataURL(otpauth);

      // Store in database (encrypted)
      const { data, error } = await supabase
        .from('user_two_factor')
        .upsert({
          user_id: userId,
          tenant_id: tenantId,
          is_enabled: false,
          secret_encrypted: await this.encryptData(secret),
          backup_codes_encrypted: await Promise.all(
            backupCodes.map(code => this.encryptData(code))
          ),
          backup_codes_used: [],
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
        })
        .select()
        .single();

      if (error) throw error;

      return {
        secret,
        qr_code_data_url: qrCodeDataUrl,
        backup_codes: backupCodes,
      };
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      throw new Error('Failed to setup two-factor authentication');
    }
  }

  // Verify and enable 2FA
  async verifyAndEnable2FA(
    userId: string, 
    token: string, 
    isBackupCode: boolean = false
  ): Promise<TwoFactorVerification> {
    try {
      // Get user's 2FA record
      const { data: twoFactor, error } = await supabase
        .from('user_two_factor')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error || !twoFactor) {
        return { verified: false, error: '2FA not set up for this user' };
      }

      let isValid = false;

      if (isBackupCode) {
        // Verify backup code
        const backupCodes = await Promise.all(
          twoFactor.backup_codes_encrypted.map(code => this.decryptData(code))
        );
        
        if (backupCodes.includes(token.toUpperCase()) && 
            !twoFactor.backup_codes_used.includes(token.toUpperCase())) {
          isValid = true;
          
          // Mark backup code as used
          await supabase
            .from('user_two_factor')
            .update({
              backup_codes_used: [...twoFactor.backup_codes_used, token.toUpperCase()],
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId);
        }
      } else {
        // Verify TOTP token
        const secret = await this.decryptData(twoFactor.secret_encrypted);
        isValid = authenticator.verify({ token, secret });
      }

      if (isValid) {
        // Enable 2FA if not already enabled
        if (!twoFactor.is_enabled) {
          await supabase
            .from('user_two_factor')
            .update({
              is_enabled: true,
              verified_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId);
        }

        // Log successful 2FA verification
        await this.logSecurityEvent(userId, twoFactor.tenant_id, '2fa_verification_success', {
          method: isBackupCode ? 'backup_code' : 'totp',
        });

        return { verified: true };
      } else {
        // Log failed 2FA attempt
        await this.logSecurityEvent(userId, twoFactor.tenant_id, '2fa_verification_failed', {
          method: isBackupCode ? 'backup_code' : 'totp',
        });

        return { verified: false, error: 'Invalid verification code' };
      }
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      return { verified: false, error: 'Verification failed' };
    }
  }

  // Disable 2FA
  async disable2FA(userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('user_two_factor')
        .update({
          is_enabled: false,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) throw error;

      // Get tenant ID for logging
      const { data: user } = await supabase.auth.getUser();
      if (user.user) {
        await this.logSecurityEvent(userId, user.user.user_metadata?.tenant_id, '2fa_disabled');
      }

      return true;
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      return false;
    }
  }

  // Check if user has 2FA enabled
  async is2FAEnabled(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_two_factor')
        .select('is_enabled')
        .eq('user_id', userId)
        .single();

      if (error || !data) return false;
      return data.is_enabled;
    } catch (error) {
      console.error('Error checking 2FA status:', error);
      return false;
    }
  }

  // Generate new backup codes
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    try {
      const backupCodes = Array.from({ length: 10 }, () => 
        Math.random().toString(36).substring(2, 10).toUpperCase()
      );

      const { error } = await supabase
        .from('user_two_factor')
        .update({
          backup_codes_encrypted: await Promise.all(
            backupCodes.map(code => this.encryptData(code))
          ),
          backup_codes_used: [],
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (error) throw error;

      // Log backup code regeneration
      const { data: user } = await supabase.auth.getUser();
      if (user.user) {
        await this.logSecurityEvent(userId, user.user.user_metadata?.tenant_id, 'backup_codes_regenerated');
      }

      return backupCodes;
    } catch (error) {
      console.error('Error regenerating backup codes:', error);
      throw new Error('Failed to regenerate backup codes');
    }
  }

  // Encryption helpers (using Supabase vault in production)
  private async encryptData(data: string): Promise<string> {
    // In production, use Supabase vault for encryption
    // For now, using base64 encoding (NOT secure for production)
    return Buffer.from(data).toString('base64');
  }

  private async decryptData(encryptedData: string): Promise<string> {
    // In production, use Supabase vault for decryption
    return Buffer.from(encryptedData, 'base64').toString();
  }

  private async logSecurityEvent(
    userId: string, 
    tenantId: string, 
    event: string, 
    metadata?: Record<string, any>
  ) {
    try {
      await supabase
        .from('security_audit_logs')
        .insert({
          user_id: userId,
          tenant_id: tenantId,
          event_type: event,
          event_metadata: metadata || {},
          ip_address: await this.getClientIP(),
          user_agent: navigator.userAgent,
          created_at: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging security event:', error);
    }
  }

  private async getClientIP(): Promise<string | null> {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return null;
    }
  }
}

export const twoFactorService = new TwoFactorService();
