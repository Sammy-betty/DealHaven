-- Create settings and user preference tables

-- User profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  job_title TEXT,
  department TEXT,
  bio TEXT,
  timezone TEXT DEFAULT 'UTC',
  language TEXT DEFAULT 'en',
  date_format TEXT DEFAULT 'MM/dd/yyyy',
  time_format TEXT DEFAULT '12h' CHECK (time_format IN ('12h', '24h')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Company branding table
CREATE TABLE IF NOT EXISTS company_branding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID UNIQUE NOT NULL,
  company_name TEXT NOT NULL,
  logo_url TEXT,
  favicon_url TEXT,
  primary_color TEXT DEFAULT '#3b82f6',
  secondary_color TEXT DEFAULT '#1e40af',
  accent_color TEXT DEFAULT '#06b6d4',
  background_color TEXT DEFAULT '#ffffff',
  text_color TEXT DEFAULT '#1f2937',
  font_family TEXT DEFAULT 'Inter',
  font_size TEXT DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
  border_radius TEXT DEFAULT 'medium' CHECK (border_radius IN ('none', 'small', 'medium', 'large')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User preferences table
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  sidebar_collapsed BOOLEAN DEFAULT false,
  dense_mode BOOLEAN DEFAULT false,
  show_tutorials BOOLEAN DEFAULT true,
  auto_save BOOLEAN DEFAULT true,
  keyboard_shortcuts BOOLEAN DEFAULT true,
  sound_enabled BOOLEAN DEFAULT true,
  animation_enabled BOOLEAN DEFAULT true,
  accessibility_mode BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Security settings table
CREATE TABLE IF NOT EXISTS security_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  two_factor_enabled BOOLEAN DEFAULT false,
  two_factor_method TEXT DEFAULT 'app' CHECK (two_factor_method IN ('app', 'sms', 'email')),
  backup_codes TEXT[] DEFAULT '{}',
  session_timeout INTEGER DEFAULT 60, -- minutes
  login_notifications BOOLEAN DEFAULT true,
  suspicious_activity_alerts BOOLEAN DEFAULT true,
  password_change_notifications BOOLEAN DEFAULT true,
  device_tracking BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification settings table
CREATE TABLE IF NOT EXISTS notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  email_notifications BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT true,
  sms_notifications BOOLEAN DEFAULT false,
  in_app_notifications BOOLEAN DEFAULT true,
  marketing_emails BOOLEAN DEFAULT false,
  deal_updates BOOLEAN DEFAULT true,
  task_reminders BOOLEAN DEFAULT true,
  calendar_reminders BOOLEAN DEFAULT true,
  team_mentions BOOLEAN DEFAULT true,
  system_updates BOOLEAN DEFAULT true,
  weekly_digest BOOLEAN DEFAULT true,
  notification_schedule JSONB DEFAULT '{
    "start_time": "09:00",
    "end_time": "17:00",
    "timezone": "UTC",
    "days": ["monday", "tuesday", "wednesday", "thursday", "friday"]
  }'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User sessions table (for device tracking)
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_token TEXT UNIQUE NOT NULL,
  device_name TEXT,
  device_type TEXT,
  browser TEXT,
  os TEXT,
  ip_address TEXT,
  location TEXT,
  is_active BOOLEAN DEFAULT true,
  last_activity TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- Settings audit log table
CREATE TABLE IF NOT EXISTS settings_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  setting_category TEXT NOT NULL, -- 'profile', 'branding', 'security', 'notifications', 'preferences'
  setting_key TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_company_branding_tenant_id ON company_branding(tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_security_settings_user_id ON security_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_settings_user_id ON notification_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON user_sessions(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_settings_audit_log_user_id ON settings_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_audit_log_created_at ON settings_audit_log(created_at);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_user_profiles_updated_at 
  BEFORE UPDATE ON user_profiles 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_branding_updated_at 
  BEFORE UPDATE ON company_branding 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at 
  BEFORE UPDATE ON user_preferences 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_settings_updated_at 
  BEFORE UPDATE ON security_settings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_settings_updated_at 
  BEFORE UPDATE ON notification_settings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to log settings changes
CREATE OR REPLACE FUNCTION log_settings_change()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO settings_audit_log (
    user_id,
    setting_category,
    setting_key,
    old_value,
    new_value,
    ip_address,
    user_agent
  ) VALUES (
    COALESCE(NEW.user_id, NEW.tenant_id),
    TG_TABLE_NAME,
    'full_record',
    to_jsonb(OLD),
    to_jsonb(NEW),
    current_setting('app.current_ip', true),
    current_setting('app.current_user_agent', true)
  );
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for audit logging
CREATE TRIGGER log_user_profiles_changes
  AFTER UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION log_settings_change();

CREATE TRIGGER log_company_branding_changes
  AFTER UPDATE ON company_branding
  FOR EACH ROW EXECUTE FUNCTION log_settings_change();

CREATE TRIGGER log_user_preferences_changes
  AFTER UPDATE ON user_preferences
  FOR EACH ROW EXECUTE FUNCTION log_settings_change();

CREATE TRIGGER log_security_settings_changes
  AFTER UPDATE ON security_settings
  FOR EACH ROW EXECUTE FUNCTION log_settings_change();

CREATE TRIGGER log_notification_settings_changes
  AFTER UPDATE ON notification_settings
  FOR EACH ROW EXECUTE FUNCTION log_settings_change();

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  UPDATE user_sessions 
  SET is_active = false 
  WHERE expires_at < NOW() AND is_active = true;
  
  DELETE FROM user_sessions 
  WHERE expires_at < NOW() - INTERVAL '30 days';
END;
$$ language 'plpgsql';

-- Function to track user login
CREATE OR REPLACE FUNCTION track_user_login(
  p_user_id UUID,
  p_device_name TEXT DEFAULT NULL,
  p_device_type TEXT DEFAULT NULL,
  p_browser TEXT DEFAULT NULL,
  p_os TEXT DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL,
  p_location TEXT DEFAULT NULL,
  p_session_timeout INTEGER DEFAULT 60
)
RETURNS UUID AS $$
DECLARE
  session_id UUID;
  session_token TEXT;
BEGIN
  -- Generate session token
  session_token := encode(gen_random_bytes(32), 'base64');
  
  -- Insert new session
  INSERT INTO user_sessions (
    user_id,
    session_token,
    device_name,
    device_type,
    browser,
    os,
    ip_address,
    location,
    expires_at
  ) VALUES (
    p_user_id,
    session_token,
    p_device_name,
    p_device_type,
    p_browser,
    p_os,
    p_ip_address,
    p_location,
    NOW() + INTERVAL '1 minute' * p_session_timeout
  ) RETURNING id INTO session_id;
  
  RETURN session_id;
END;
$$ language 'plpgsql';

-- Enable Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_branding ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings_audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles
CREATE POLICY "Users can view and edit their own profile" ON user_profiles
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for company_branding
CREATE POLICY "Users can view and edit their tenant's branding" ON company_branding
  FOR ALL USING (tenant_id = auth.uid() OR tenant_id IN (
    SELECT tenant_id FROM user_profiles WHERE user_id = auth.uid()
  ));

-- RLS Policies for user_preferences
CREATE POLICY "Users can view and edit their own preferences" ON user_preferences
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for security_settings
CREATE POLICY "Users can view and edit their own security settings" ON security_settings
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for notification_settings
CREATE POLICY "Users can view and edit their own notification settings" ON notification_settings
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for user_sessions
CREATE POLICY "Users can view their own sessions" ON user_sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update their own sessions" ON user_sessions
  FOR UPDATE USING (user_id = auth.uid());

-- RLS Policies for settings_audit_log
CREATE POLICY "Users can view their own audit logs" ON settings_audit_log
  FOR SELECT USING (user_id = auth.uid());

-- Create storage bucket for branding assets
INSERT INTO storage.buckets (id, name, public) VALUES ('branding', 'branding', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for branding bucket
CREATE POLICY "Users can upload branding assets" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'branding' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view branding assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'branding');

CREATE POLICY "Users can update their own branding assets" ON storage.objects
  FOR UPDATE USING (bucket_id = 'branding' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own branding assets" ON storage.objects
  FOR DELETE USING (bucket_id = 'branding' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Insert default company branding for system
INSERT INTO company_branding (
  tenant_id,
  company_name,
  primary_color,
  secondary_color,
  accent_color,
  background_color,
  text_color,
  font_family,
  font_size,
  border_radius
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  'DealHaven CRM',
  '#3b82f6',
  '#1e40af',
  '#06b6d4',
  '#ffffff',
  '#1f2937',
  'Inter',
  'medium',
  'medium'
) ON CONFLICT (tenant_id) DO NOTHING;

COMMENT ON TABLE user_profiles IS 'User profile information and personal settings';
COMMENT ON TABLE company_branding IS 'Company branding and visual customization settings';
COMMENT ON TABLE user_preferences IS 'User interface and application preferences';
COMMENT ON TABLE security_settings IS 'User security settings including 2FA and session management';
COMMENT ON TABLE notification_settings IS 'User notification preferences and scheduling';
COMMENT ON TABLE user_sessions IS 'Active user sessions for device tracking and security';
COMMENT ON TABLE settings_audit_log IS 'Audit trail for all settings changes';