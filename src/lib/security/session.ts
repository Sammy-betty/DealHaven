import { supabase } from '@/integrations/supabase/client';
import UAParser from 'ua-parser-js';

export interface SessionPolicy {
  max_concurrent_sessions: number;
  session_timeout_minutes: number;
  idle_timeout_minutes: number;
  require_2fa: boolean;
  trusted_devices_enabled: boolean;
  force_logout_on_password_change: boolean;
}

export interface DeviceInfo {
  id: string;
  user_id: string;
  tenant_id: string;
  device_fingerprint: string;
  device_name: string;
  browser: string;
  os: string;
  ip_address: string;
  is_trusted: boolean;
  last_seen_at: string;
  created_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  tenant_id: string;
  device_id: string;
  session_token: string;
  expires_at: string;
  last_activity_at: string;
  ip_address: string;
  user_agent: string;
  is_active: boolean;
  created_at: string;
}

class SessionManagementService {
  private readonly DEFAULT_POLICIES: SessionPolicy = {
    max_concurrent_sessions: 5,
    session_timeout_minutes: 480, // 8 hours
    idle_timeout_minutes: 30,
    require_2fa: false,
    trusted_devices_enabled: true,
    force_logout_on_password_change: true,
  };

  // Device Management
  async registerDevice(userId: string, tenantId: string): Promise<DeviceInfo> {
    try {
      const deviceFingerprint = await this.generateDeviceFingerprint();
      const parser = new UAParser();
      const result = parser.getResult();

      // Check if device already exists
      const { data: existingDevice } = await supabase
        .from('user_devices')
        .select('*')
        .eq('user_id', userId)
        .eq('device_fingerprint', deviceFingerprint)
        .single();

      if (existingDevice) {
        // Update last seen
        const { data: updatedDevice, error } = await supabase
          .from('user_devices')
          .update({
            last_seen_at: new Date().toISOString(),
            ip_address: await this.getClientIP() || 'unknown',
          })
          .eq('id', existingDevice.id)
          .select()
          .single();

        if (error) throw error;
        return updatedDevice;
      }

      // Register new device
      const { data: device, error } = await supabase
        .from('user_devices')
        .insert({
          user_id: userId,
          tenant_id: tenantId,
          device_fingerprint: deviceFingerprint,
          device_name: this.generateDeviceName(result),
          browser: `${result.browser.name} ${result.browser.version}`,
          os: `${result.os.name} ${result.os.version}`,
          ip_address: await this.getClientIP() || 'unknown',
          is_trusted: false,
          last_seen_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Log device registration
      await this.logSecurityEvent(userId, tenantId, 'device_registered', {
        device_id: device.id,
        device_name: device.device_name,
      });

      return device;
    } catch (error) {
      console.error('Error registering device:', error);
      throw new Error('Failed to register device');
    }
  }

  async trustDevice(deviceId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('user_devices')
        .update({
          is_trusted: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', deviceId)
        .eq('user_id', userId);

      if (error) throw error;

      // Get tenant ID for logging
      const { data: device } = await supabase
        .from('user_devices')
        .select('tenant_id')
        .eq('id', deviceId)
        .single();

      if (device) {
        await this.logSecurityEvent(userId, device.tenant_id, 'device_trusted', {
          device_id: deviceId,
        });
      }

      return true;
    } catch (error) {
      console.error('Error trusting device:', error);
      return false;
    }
  }

  async revokeDevice(deviceId: string, userId: string): Promise<boolean> {
    try {
      // End all sessions on this device
      await supabase
        .from('user_sessions')
        .update({
          is_active: false,
          ended_at: new Date().toISOString(),
        })
        .eq('device_id', deviceId)
        .eq('user_id', userId);

      // Remove device
      const { error } = await supabase
        .from('user_devices')
        .delete()
        .eq('id', deviceId)
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error revoking device:', error);
      return false;
    }
  }

  // Session Management
  async createSession(userId: string, tenantId: string, deviceId: string): Promise<UserSession> {
    try {
      // Check session policies
      const policies = await this.getSessionPolicies(tenantId);
      
      // Check max concurrent sessions
      const { data: activeSessions } = await supabase
        .from('user_sessions')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (activeSessions && activeSessions.length >= policies.max_concurrent_sessions) {
        // End oldest session
        const { data: oldestSession } = await supabase
          .from('user_sessions')
          .select('id')
          .eq('user_id', userId)
          .eq('is_active', true)
          .order('created_at', { ascending: true })
          .limit(1)
          .single();

        if (oldestSession) {
          await this.endSession(oldestSession.id);
        }
      }

      const sessionToken = this.generateSessionToken();
      const expiresAt = new Date(
        Date.now() + policies.session_timeout_minutes * 60 * 1000
      ).toISOString();

      const { data: session, error } = await supabase
        .from('user_sessions')
        .insert({
          user_id: userId,
          tenant_id: tenantId,
          device_id: deviceId,
          session_token: sessionToken,
          expires_at: expiresAt,
          last_activity_at: new Date().toISOString(),
          ip_address: await this.getClientIP() || 'unknown',
          user_agent: navigator.userAgent,
          is_active: true,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Log session creation
      await this.logSecurityEvent(userId, tenantId, 'session_created', {
        session_id: session.id,
        device_id: deviceId,
      });

      return session;
    } catch (error) {
      console.error('Error creating session:', error);
      throw new Error('Failed to create session');
    }
  }

  async updateSessionActivity(sessionId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('user_sessions')
        .update({
          last_activity_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .eq('is_active', true);

      return !error;
    } catch (error) {
      console.error('Error updating session activity:', error);
      return false;
    }
  }

  async endSession(sessionId: string): Promise<boolean> {
    try {
      const { data: session } = await supabase
        .from('user_sessions')
        .select('user_id, tenant_id')
        .eq('id', sessionId)
        .single();

      const { error } = await supabase
        .from('user_sessions')
        .update({
          is_active: false,
          ended_at: new Date().toISOString(),
        })
        .eq('id', sessionId);

      if (error) throw error;

      // Log session end
      if (session) {
        await this.logSecurityEvent(session.user_id, session.tenant_id, 'session_ended', {
          session_id: sessionId,
        });
      }

      return true;
    } catch (error) {
      console.error('Error ending session:', error);
      return false;
    }
  }

  async endAllUserSessions(userId: string, exceptSessionId?: string): Promise<boolean> {
    try {
      let query = supabase
        .from('user_sessions')
        .update({
          is_active: false,
          ended_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('is_active', true);

      if (exceptSessionId) {
        query = query.neq('id', exceptSessionId);
      }

      const { error } = await query;
      return !error;
    } catch (error) {
      console.error('Error ending all user sessions:', error);
      return false;
    }
  }

  // Session Validation
  async validateSession(sessionToken: string): Promise<UserSession | null> {
    try {
      const { data: session, error } = await supabase
        .from('user_sessions')
        .select(`
          *,
          user_devices(*)
        `)
        .eq('session_token', sessionToken)
        .eq('is_active', true)
        .single();

      if (error || !session) return null;

      const now = new Date();
      const expiresAt = new Date(session.expires_at);
      const lastActivity = new Date(session.last_activity_at);

      // Check if session expired
      if (now > expiresAt) {
        await this.endSession(session.id);
        return null;
      }

      // Check idle timeout
      const policies = await this.getSessionPolicies(session.tenant_id);
      const idleTimeoutMs = policies.idle_timeout_minutes * 60 * 1000;
      
      if (now.getTime() - lastActivity.getTime() > idleTimeoutMs) {
        await this.endSession(session.id);
        await this.logSecurityEvent(session.user_id, session.tenant_id, 'session_idle_timeout', {
          session_id: session.id,
        });
        return null;
      }

      // Update activity
      await this.updateSessionActivity(session.id);

      return session;
    } catch (error) {
      console.error('Error validating session:', error);
      return null;
    }
  }

  // Session Policies
  async getSessionPolicies(tenantId: string): Promise<SessionPolicy> {
    try {
      const { data, error } = await supabase
        .from('tenant_session_policies')
        .select('*')
        .eq('tenant_id', tenantId)
        .single();

      if (error || !data) return this.DEFAULT_POLICIES;

      return {
        max_concurrent_sessions: data.max_concurrent_sessions || this.DEFAULT_POLICIES.max_concurrent_sessions,
        session_timeout_minutes: data.session_timeout_minutes || this.DEFAULT_POLICIES.session_timeout_minutes,
        idle_timeout_minutes: data.idle_timeout_minutes || this.DEFAULT_POLICIES.idle_timeout_minutes,
        require_2fa: data.require_2fa || this.DEFAULT_POLICIES.require_2fa,
        trusted_devices_enabled: data.trusted_devices_enabled ?? this.DEFAULT_POLICIES.trusted_devices_enabled,
        force_logout_on_password_change: data.force_logout_on_password_change ?? this.DEFAULT_POLICIES.force_logout_on_password_change,
      };
    } catch (error) {
      console.error('Error getting session policies:', error);
      return this.DEFAULT_POLICIES;
    }
  }

  async updateSessionPolicies(tenantId: string, policies: Partial<SessionPolicy>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('tenant_session_policies')
        .upsert({
          tenant_id: tenantId,
          ...policies,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'tenant_id',
        });

      return !error;
    } catch (error) {
      console.error('Error updating session policies:', error);
      return false;
    }
  }

  // Cleanup expired sessions
  async cleanupExpiredSessions(): Promise<number> {
    try {
      const { data: expiredSessions, error } = await supabase
        .from('user_sessions')
        .select('id')
        .eq('is_active', true)
        .lt('expires_at', new Date().toISOString());

      if (error || !expiredSessions) return 0;

      for (const session of expiredSessions) {
        await this.endSession(session.id);
      }

      return expiredSessions.length;
    } catch (error) {
      console.error('Error cleaning up expired sessions:', error);
      return 0;
    }
  }

  // Utility methods
  private async generateDeviceFingerprint(): Promise<string> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx!.textBaseline = 'top';
    ctx!.font = '14px Arial';
    ctx!.fillText('Device fingerprint', 2, 2);

    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      canvas.toDataURL(),
    ].join('|');

    // Simple hash function
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }

    return Math.abs(hash).toString(36);
  }

  private generateDeviceName(parser: UAParser.IResult): string {
    const browser = parser.browser.name || 'Unknown Browser';
    const os = parser.os.name || 'Unknown OS';
    return `${browser} on ${os}`;
  }

  private generateSessionToken(): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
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
}

export const sessionManagementService = new SessionManagementService();
