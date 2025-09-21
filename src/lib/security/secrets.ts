import { supabase } from '@/integrations/supabase/client';

export interface SecretMetadata {
  id: string;
  name: string;
  description?: string;
  tenant_id?: string;
  rotation_interval_days?: number;
  last_rotated_at?: string;
  expires_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface SecretRotationResult {
  success: boolean;
  new_secret_id?: string;
  error?: string;
}

class SecretsManagementService {
  // Store secret securely using Supabase Vault
  async storeSecret(data: {
    name: string;
    value: string;
    description?: string;
    tenant_id?: string;
    rotation_interval_days?: number;
    expires_at?: string;
    created_by: string;
  }): Promise<string> {
    try {
      // Store the actual secret value in Supabase Vault
      const { data: vaultResult, error: vaultError } = await supabase.rpc('vault_store_secret', {
        secret_name: data.name,
        secret_value: data.value,
      });

      if (vaultError) throw vaultError;

      // Store metadata in our table
      const { data: metadata, error: metadataError } = await supabase
        .from('secrets_metadata')
        .insert({
          name: data.name,
          description: data.description,
          tenant_id: data.tenant_id,
          rotation_interval_days: data.rotation_interval_days,
          expires_at: data.expires_at,
          created_by: data.created_by,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (metadataError) throw metadataError;

      // Log secret creation
      await this.logSecurityEvent(data.created_by, data.tenant_id, 'secret_created', {
        secret_name: data.name,
        secret_id: metadata.id,
      });

      return metadata.id;
    } catch (error) {
      console.error('Error storing secret:', error);
      throw new Error('Failed to store secret');
    }
  }

  // Retrieve secret securely from Supabase Vault
  async retrieveSecret(secretName: string, userId: string, tenantId?: string): Promise<string | null> {
    try {
      // Check if user has permission to access this secret
      const hasPermission = await this.checkSecretPermission(secretName, userId, tenantId);
      if (!hasPermission) {
        await this.logSecurityEvent(userId, tenantId, 'secret_access_denied', {
          secret_name: secretName,
          reason: 'insufficient_permissions',
        });
        throw new Error('Access denied');
      }

      // Retrieve from Supabase Vault
      const { data, error } = await supabase.rpc('vault_retrieve_secret', {
        secret_name: secretName,
      });

      if (error) throw error;

      // Log secret access
      await this.logSecurityEvent(userId, tenantId, 'secret_accessed', {
        secret_name: secretName,
      });

      return data;
    } catch (error) {
      console.error('Error retrieving secret:', error);
      return null;
    }
  }

  // Update secret value
  async updateSecret(
    secretName: string,
    newValue: string,
    userId: string,
    tenantId?: string
  ): Promise<boolean> {
    try {
      const hasPermission = await this.checkSecretPermission(secretName, userId, tenantId, 'write');
      if (!hasPermission) {
        throw new Error('Access denied');
      }

      // Update in Supabase Vault
      const { error: vaultError } = await supabase.rpc('vault_update_secret', {
        secret_name: secretName,
        new_secret_value: newValue,
      });

      if (vaultError) throw vaultError;

      // Update metadata
      const { error: metadataError } = await supabase
        .from('secrets_metadata')
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq('name', secretName);

      if (metadataError) throw metadataError;

      // Log secret update
      await this.logSecurityEvent(userId, tenantId, 'secret_updated', {
        secret_name: secretName,
      });

      return true;
    } catch (error) {
      console.error('Error updating secret:', error);
      return false;
    }
  }

  // Delete secret
  async deleteSecret(secretName: string, userId: string, tenantId?: string): Promise<boolean> {
    try {
      const hasPermission = await this.checkSecretPermission(secretName, userId, tenantId, 'delete');
      if (!hasPermission) {
        throw new Error('Access denied');
      }

      // Delete from Supabase Vault
      const { error: vaultError } = await supabase.rpc('vault_delete_secret', {
        secret_name: secretName,
      });

      if (vaultError) throw vaultError;

      // Delete metadata
      const { error: metadataError } = await supabase
        .from('secrets_metadata')
        .delete()
        .eq('name', secretName);

      if (metadataError) throw metadataError;

      // Log secret deletion
      await this.logSecurityEvent(userId, tenantId, 'secret_deleted', {
        secret_name: secretName,
      });

      return true;
    } catch (error) {
      console.error('Error deleting secret:', error);
      return false;
    }
  }

  // List accessible secrets metadata (not values)
  async listSecrets(userId: string, tenantId?: string): Promise<SecretMetadata[]> {
    try {
      let query = supabase
        .from('secrets_metadata')
        .select('*');

      if (tenantId) {
        query = query.eq('tenant_id', tenantId);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Filter based on permissions
      const accessibleSecrets = [];
      for (const secret of data || []) {
        if (await this.checkSecretPermission(secret.name, userId, tenantId, 'read')) {
          accessibleSecrets.push(secret);
        }
      }

      return accessibleSecrets;
    } catch (error) {
      console.error('Error listing secrets:', error);
      return [];
    }
  }

  // Rotate secret automatically
  async rotateSecret(secretName: string, userId: string): Promise<SecretRotationResult> {
    try {
      const { data: metadata } = await supabase
        .from('secrets_metadata')
        .select('*')
        .eq('name', secretName)
        .single();

      if (!metadata) {
        return { success: false, error: 'Secret not found' };
      }

      const hasPermission = await this.checkSecretPermission(
        secretName,
        userId,
        metadata.tenant_id,
        'rotate'
      );

      if (!hasPermission) {
        return { success: false, error: 'Access denied' };
      }

      // Generate new secret value based on type
      const newValue = await this.generateSecretValue(secretName);

      // Update the secret
      const updateSuccess = await this.updateSecret(secretName, newValue, userId, metadata.tenant_id);

      if (updateSuccess) {
        // Update rotation timestamp
        await supabase
          .from('secrets_metadata')
          .update({
            last_rotated_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('name', secretName);

        // Log rotation
        await this.logSecurityEvent(userId, metadata.tenant_id, 'secret_rotated', {
          secret_name: secretName,
        });

        return { success: true, new_secret_id: metadata.id };
      }

      return { success: false, error: 'Failed to update secret' };
    } catch (error) {
      console.error('Error rotating secret:', error);
      return { success: false, error: 'Rotation failed' };
    }
  }

  // Check secrets that need rotation
  async checkSecretsForRotation(): Promise<SecretMetadata[]> {
    try {
      const { data, error } = await supabase
        .from('secrets_metadata')
        .select('*')
        .not('rotation_interval_days', 'is', null);

      if (error) throw error;

      const secretsNeedingRotation = [];
      const now = new Date();

      for (const secret of data || []) {
        if (!secret.last_rotated_at || !secret.rotation_interval_days) continue;

        const lastRotated = new Date(secret.last_rotated_at);
        const daysSinceRotation = (now.getTime() - lastRotated.getTime()) / (1000 * 60 * 60 * 24);

        if (daysSinceRotation >= secret.rotation_interval_days) {
          secretsNeedingRotation.push(secret);
        }
      }

      return secretsNeedingRotation;
    } catch (error) {
      console.error('Error checking secrets for rotation:', error);
      return [];
    }
  }

  // Environment-specific secret retrieval (server-side only)
  async getEnvSecret(key: string): Promise<string | null> {
    if (typeof window !== 'undefined') {
      throw new Error('Environment secrets should only be accessed server-side');
    }

    // Note: This should only be used server-side for security
    // Client-side should use import.meta.env.VITE_* variables
    if (typeof window !== 'undefined') {
      console.warn('Attempted to access server secret in browser context');
      return null;
    }
    
    // This will only work server-side
    return (globalThis as any).process?.env?.[key] || null;
  }

  // Integration-specific secret helpers
  async getIntegrationSecret(
    integration: string,
    key: string,
    tenantId: string,
    userId: string
  ): Promise<string | null> {
    const secretName = `${integration}_${key}_${tenantId}`;
    return this.retrieveSecret(secretName, userId, tenantId);
  }

  async storeIntegrationSecret(
    integration: string,
    key: string,
    value: string,
    tenantId: string,
    userId: string
  ): Promise<string> {
    const secretName = `${integration}_${key}_${tenantId}`;
    return this.storeSecret({
      name: secretName,
      value,
      description: `${integration} ${key} for tenant ${tenantId}`,
      tenant_id: tenantId,
      rotation_interval_days: this.getRotationInterval(integration, key),
      created_by: userId,
    });
  }

  // Permission checking
  private async checkSecretPermission(
    secretName: string,
    userId: string,
    tenantId?: string,
    action: 'read' | 'write' | 'delete' | 'rotate' = 'read'
  ): Promise<boolean> {
    try {
      // Check if user has role-based permission
      const { data: userRole } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .single();

      if (!userRole) return false;

      // Super admins can access all secrets
      if (userRole.role === 'super_admin') return true;

      // Tenant admins can access tenant secrets
      if (userRole.role === 'admin' && tenantId) {
        const { data: secret } = await supabase
          .from('secrets_metadata')
          .select('tenant_id')
          .eq('name', secretName)
          .single();

        return secret?.tenant_id === tenantId;
      }

      // Check specific secret permissions
      const { data: permission } = await supabase
        .from('secret_permissions')
        .select('actions')
        .eq('secret_name', secretName)
        .eq('user_id', userId)
        .single();

      return permission?.actions?.includes(action) || false;
    } catch (error) {
      console.error('Error checking secret permission:', error);
      return false;
    }
  }

  private async generateSecretValue(secretName: string): Promise<string> {
    // Generate appropriate secret based on name pattern
    if (secretName.includes('api_key')) {
      return 'sk_' + this.generateRandomString(48);
    } else if (secretName.includes('webhook_secret')) {
      return 'whsec_' + this.generateRandomString(32);
    } else if (secretName.includes('jwt_secret')) {
      return this.generateRandomString(64);
    } else {
      return this.generateRandomString(32);
    }
  }

  private generateRandomString(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private getRotationInterval(integration: string, key: string): number {
    const intervals: Record<string, number> = {
      stripe_webhook_secret: 90,
      twilio_auth_token: 90,
      google_client_secret: 180,
      docusign_secret: 90,
      jwt_secret: 30,
    };

    return intervals[`${integration}_${key}`] || 90;
  }

  private async logSecurityEvent(
    userId: string,
    tenantId: string | undefined,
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
          user_agent: typeof window !== 'undefined' ? navigator.userAgent : 'server',
          created_at: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging security event:', error);
    }
  }

  private async getClientIP(): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return null;
    }
  }
}

export const secretsManagementService = new SecretsManagementService();
