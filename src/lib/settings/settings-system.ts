// Comprehensive settings management system

import { supabase } from '@/integrations/supabase/client';

// Settings types
export interface UserProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  job_title?: string;
  department?: string;
  bio?: string;
  timezone: string;
  language: string;
  date_format: string;
  time_format: '12h' | '24h';
  created_at: string;
  updated_at: string;
}

export interface CompanyBranding {
  id: string;
  tenant_id: string;
  company_name: string;
  logo_url?: string;
  favicon_url?: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  font_family: string;
  font_size: 'small' | 'medium' | 'large';
  border_radius: 'none' | 'small' | 'medium' | 'large';
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  theme: 'light' | 'dark' | 'system';
  sidebar_collapsed: boolean;
  dense_mode: boolean;
  show_tutorials: boolean;
  auto_save: boolean;
  keyboard_shortcuts: boolean;
  sound_enabled: boolean;
  animation_enabled: boolean;
  accessibility_mode: boolean;
  created_at: string;
  updated_at: string;
}

export interface SecuritySettings {
  id: string;
  user_id: string;
  two_factor_enabled: boolean;
  two_factor_method: 'app' | 'sms' | 'email';
  backup_codes: string[];
  session_timeout: number;
  login_notifications: boolean;
  suspicious_activity_alerts: boolean;
  password_change_notifications: boolean;
  device_tracking: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationSettings {
  id: string;
  user_id: string;
  email_notifications: boolean;
  push_notifications: boolean;
  sms_notifications: boolean;
  in_app_notifications: boolean;
  marketing_emails: boolean;
  deal_updates: boolean;
  task_reminders: boolean;
  calendar_reminders: boolean;
  team_mentions: boolean;
  system_updates: boolean;
  weekly_digest: boolean;
  notification_schedule: {
    start_time: string;
    end_time: string;
    timezone: string;
    days: string[];
  };
  created_at: string;
  updated_at: string;
}

export interface SettingsExport {
  user_profile: UserProfile;
  company_branding: CompanyBranding;
  user_preferences: UserPreferences;
  notification_settings: NotificationSettings;
  exported_at: string;
  version: string;
}

// Available options
export const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Kolkata', label: 'Mumbai (IST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
  { value: 'zh', label: '中文' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'ar', label: 'العربية' },
];

export const FONT_FAMILIES = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Open Sans', label: 'Open Sans' },
  { value: 'Lato', label: 'Lato' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'Montserrat', label: 'Montserrat' },
  { value: 'Nunito', label: 'Nunito' },
  { value: 'Source Sans Pro', label: 'Source Sans Pro' },
];

export const COLOR_PRESETS = [
  {
    name: 'Blue Ocean',
    primary: '#3b82f6',
    secondary: '#1e40af',
    accent: '#06b6d4',
    background: '#ffffff',
    text: '#1f2937',
  },
  {
    name: 'Forest Green',
    primary: '#10b981',
    secondary: '#059669',
    accent: '#34d399',
    background: '#ffffff',
    text: '#1f2937',
  },
  {
    name: 'Sunset Orange',
    primary: '#f97316',
    secondary: '#ea580c',
    accent: '#fb923c',
    background: '#ffffff',
    text: '#1f2937',
  },
  {
    name: 'Purple Rain',
    primary: '#8b5cf6',
    secondary: '#7c3aed',
    accent: '#a78bfa',
    background: '#ffffff',
    text: '#1f2937',
  },
  {
    name: 'Rose Gold',
    primary: '#ec4899',
    secondary: '#db2777',
    accent: '#f472b6',
    background: '#ffffff',
    text: '#1f2937',
  },
  {
    name: 'Dark Mode',
    primary: '#3b82f6',
    secondary: '#1e40af',
    accent: '#06b6d4',
    background: '#1f2937',
    text: '#f9fafb',
  },
];

// Settings Manager class
export class SettingsManager {
  // User Profile methods
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }

  async updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Company Branding methods
  async getCompanyBranding(tenantId: string): Promise<CompanyBranding | null> {
    try {
      const { data, error } = await supabase
        .from('company_branding')
        .select('*')
        .eq('tenant_id', tenantId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching company branding:', error);
      return null;
    }
  }

  async updateCompanyBranding(tenantId: string, updates: Partial<CompanyBranding>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('company_branding')
        .upsert({
          tenant_id: tenantId,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      // Apply branding changes to CSS variables
      this.applyBrandingToDOM(updates);

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  private applyBrandingToDOM(branding: Partial<CompanyBranding>): void {
    const root = document.documentElement;
    
    if (branding.primary_color) {
      root.style.setProperty('--primary', branding.primary_color);
    }
    if (branding.secondary_color) {
      root.style.setProperty('--secondary', branding.secondary_color);
    }
    if (branding.accent_color) {
      root.style.setProperty('--accent', branding.accent_color);
    }
    if (branding.background_color) {
      root.style.setProperty('--background', branding.background_color);
    }
    if (branding.text_color) {
      root.style.setProperty('--foreground', branding.text_color);
    }
    if (branding.font_family) {
      root.style.setProperty('--font-sans', branding.font_family);
    }
  }

  // User Preferences methods
  async getUserPreferences(userId: string): Promise<UserPreferences | null> {
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      return null;
    }
  }

  async updateUserPreferences(userId: string, updates: Partial<UserPreferences>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      // Apply theme changes immediately
      if (updates.theme) {
        this.applyTheme(updates.theme);
      }

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  private applyTheme(theme: UserPreferences['theme']): void {
    const root = document.documentElement;
    
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  }

  // Security Settings methods
  async getSecuritySettings(userId: string): Promise<SecuritySettings | null> {
    try {
      const { data, error } = await supabase
        .from('security_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching security settings:', error);
      return null;
    }
  }

  async updateSecuritySettings(userId: string, updates: Partial<SecuritySettings>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('security_settings')
        .upsert({
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async enableTwoFactor(userId: string, method: SecuritySettings['two_factor_method']): Promise<{ success: boolean; secret?: string; qr_code?: string; backup_codes?: string[]; error?: string }> {
    try {
      // Generate backup codes
      const backupCodes = this.generateBackupCodes();
      
      // In a real implementation, you'd integrate with an authenticator service
      const secret = this.generateTOTPSecret();
      const qrCode = `otpauth://totp/DealHaven:${userId}?secret=${secret}&issuer=DealHaven`;

      await this.updateSecuritySettings(userId, {
        two_factor_enabled: true,
        two_factor_method: method,
        backup_codes: backupCodes,
      });

      return {
        success: true,
        secret,
        qr_code: qrCode,
        backup_codes: backupCodes,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async disableTwoFactor(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await this.updateSecuritySettings(userId, {
        two_factor_enabled: false,
        two_factor_method: 'app',
        backup_codes: [],
      });

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  private generateBackupCodes(): string[] {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      codes.push(Math.random().toString(36).substring(2, 10).toUpperCase());
    }
    return codes;
  }

  private generateTOTPSecret(): string {
    return Math.random().toString(36).substring(2, 18).toUpperCase();
  }

  // Notification Settings methods
  async getNotificationSettings(userId: string): Promise<NotificationSettings | null> {
    try {
      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching notification settings:', error);
      return null;
    }
  }

  async updateNotificationSettings(userId: string, updates: Partial<NotificationSettings>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('notification_settings')
        .upsert({
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Import/Export methods
  async exportSettings(userId: string, tenantId: string): Promise<SettingsExport | null> {
    try {
      const [userProfile, companyBranding, userPreferences, notificationSettings] = await Promise.all([
        this.getUserProfile(userId),
        this.getCompanyBranding(tenantId),
        this.getUserPreferences(userId),
        this.getNotificationSettings(userId),
      ]);

      if (!userProfile || !companyBranding || !userPreferences || !notificationSettings) {
        throw new Error('Failed to fetch all settings data');
      }

      return {
        user_profile: userProfile,
        company_branding: companyBranding,
        user_preferences: userPreferences,
        notification_settings: notificationSettings,
        exported_at: new Date().toISOString(),
        version: '1.0.0',
      };
    } catch (error) {
      console.error('Error exporting settings:', error);
      return null;
    }
  }

  async importSettings(userId: string, tenantId: string, settings: SettingsExport): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate import data
      if (!settings.user_profile || !settings.company_branding || !settings.user_preferences || !settings.notification_settings) {
        throw new Error('Invalid settings data');
      }

      // Import each section
      await Promise.all([
        this.updateUserProfile(userId, settings.user_profile),
        this.updateCompanyBranding(tenantId, settings.company_branding),
        this.updateUserPreferences(userId, settings.user_preferences),
        this.updateNotificationSettings(userId, settings.notification_settings),
      ]);

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async resetToDefaults(userId: string, tenantId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const defaultPreferences: Partial<UserPreferences> = {
        theme: 'system',
        sidebar_collapsed: false,
        dense_mode: false,
        show_tutorials: true,
        auto_save: true,
        keyboard_shortcuts: true,
        sound_enabled: true,
        animation_enabled: true,
        accessibility_mode: false,
      };

      const defaultBranding: Partial<CompanyBranding> = {
        primary_color: '#3b82f6',
        secondary_color: '#1e40af',
        accent_color: '#06b6d4',
        background_color: '#ffffff',
        text_color: '#1f2937',
        font_family: 'Inter',
        font_size: 'medium',
        border_radius: 'medium',
      };

      const defaultNotifications: Partial<NotificationSettings> = {
        email_notifications: true,
        push_notifications: true,
        sms_notifications: false,
        in_app_notifications: true,
        marketing_emails: false,
        deal_updates: true,
        task_reminders: true,
        calendar_reminders: true,
        team_mentions: true,
        system_updates: true,
        weekly_digest: true,
      };

      await Promise.all([
        this.updateUserPreferences(userId, defaultPreferences),
        this.updateCompanyBranding(tenantId, defaultBranding),
        this.updateNotificationSettings(userId, defaultNotifications),
      ]);

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // File upload method
  async uploadFile(file: File, bucket: string, folder: string): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${folder}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      return {
        success: true,
        url: data.publicUrl,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const settingsManager = new SettingsManager();
