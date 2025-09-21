-- Comprehensive notification system database schema

-- Create notification channels enum
CREATE TYPE notification_channel AS ENUM ('in_app', 'email', 'push', 'sms');

-- Create notification priorities enum
CREATE TYPE notification_priority AS ENUM ('low', 'normal', 'high', 'urgent');

-- Create notification categories enum
CREATE TYPE notification_category AS ENUM (
  'deal_update', 
  'client_activity', 
  'task_reminder', 
  'system_alert', 
  'property_update', 
  'message', 
  'appointment'
);

-- Create delivery modes enum
CREATE TYPE delivery_mode AS ENUM ('real_time', 'digest', 'scheduled');

-- Create condition operators enum
CREATE TYPE condition_operator AS ENUM ('equals', 'contains', 'greater_than', 'less_than', 'in', 'not_in');

-- User notification preferences table
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_preferences JSONB NOT NULL DEFAULT '{}',
  global_settings JSONB NOT NULL DEFAULT '{
    "do_not_disturb": false,
    "vacation_mode": false,
    "max_notifications_per_hour": 10
  }',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification rules table
CREATE TABLE IF NOT EXISTS notification_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id), -- Assuming tenant is tied to user for now
  name TEXT NOT NULL,
  description TEXT,
  category notification_category NOT NULL,
  priority notification_priority NOT NULL DEFAULT 'normal',
  channels notification_channel[] NOT NULL DEFAULT ARRAY['in_app'],
  conditions JSONB DEFAULT '[]', -- Array of condition objects
  delivery_mode delivery_mode DEFAULT 'real_time',
  schedule JSONB, -- Schedule configuration
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification templates table
CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id),
  name TEXT NOT NULL,
  description TEXT,
  channel notification_channel NOT NULL,
  category notification_category NOT NULL,
  subject TEXT, -- For email/SMS
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  variables TEXT[] DEFAULT '{}', -- Available template variables
  is_active BOOLEAN DEFAULT true,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification instances table (actual notifications sent)
CREATE TABLE IF NOT EXISTS notification_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES auth.users(id),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_id UUID REFERENCES notification_rules(id),
  template_id UUID REFERENCES notification_templates(id),
  category notification_category NOT NULL,
  priority notification_priority NOT NULL DEFAULT 'normal',
  channel notification_channel NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  data JSONB, -- Additional notification data
  read BOOLEAN DEFAULT false,
  delivered BOOLEAN DEFAULT false,
  delivery_attempted_at TIMESTAMPTZ,
  delivery_failed_reason TEXT,
  clicked BOOLEAN DEFAULT false,
  clicked_at TIMESTAMPTZ,
  grouped_with UUID REFERENCES notification_instances(id), -- For grouping related notifications
  scheduled_for TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Newsletter subscriptions table (separate from main notifications)
CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  preferences TEXT[] DEFAULT '{}',
  source TEXT DEFAULT 'website',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed', 'bounced')),
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification delivery log table (for tracking delivery attempts)
CREATE TABLE IF NOT EXISTS notification_delivery_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id UUID NOT NULL REFERENCES notification_instances(id) ON DELETE CASCADE,
  channel notification_channel NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'bounced')),
  provider TEXT, -- e.g., 'sendgrid', 'twilio', 'firebase'
  provider_response JSONB,
  attempt_number INTEGER DEFAULT 1,
  attempted_at TIMESTAMPTZ DEFAULT NOW(),
  delivered_at TIMESTAMPTZ,
  error_message TEXT
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_user_id ON user_notification_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_rules_tenant_id ON notification_rules(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notification_rules_category ON notification_rules(category);
CREATE INDEX IF NOT EXISTS idx_notification_rules_active ON notification_rules(is_active);
CREATE INDEX IF NOT EXISTS idx_notification_templates_tenant_id ON notification_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notification_templates_channel_category ON notification_templates(channel, category);
CREATE INDEX IF NOT EXISTS idx_notification_instances_user_id ON notification_instances(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_instances_tenant_id ON notification_instances(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notification_instances_read ON notification_instances(read);
CREATE INDEX IF NOT EXISTS idx_notification_instances_created_at ON notification_instances(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_instances_channel ON notification_instances(channel);
CREATE INDEX IF NOT EXISTS idx_notification_instances_category ON notification_instances(category);
CREATE INDEX IF NOT EXISTS idx_notification_instances_scheduled ON notification_instances(scheduled_for) WHERE scheduled_for IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriptions_email ON newsletter_subscriptions(email);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriptions_status ON newsletter_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_log_notification_id ON notification_delivery_log(notification_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_log_status ON notification_delivery_log(status);

-- Row Level Security (RLS) policies

-- Enable RLS on all tables
ALTER TABLE user_notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_delivery_log ENABLE ROW LEVEL SECURITY;

-- User notification preferences policies
CREATE POLICY "Users can view own preferences" ON user_notification_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences" ON user_notification_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Notification rules policies (tenant-based)
CREATE POLICY "Users can view tenant rules" ON notification_rules
  FOR SELECT USING (auth.uid() = tenant_id OR is_org_member(tenant_id));

CREATE POLICY "Tenant admins can manage rules" ON notification_rules
  FOR ALL USING (
    auth.uid() = tenant_id OR 
    has_org_role(tenant_id, 'owner'::auto_org_role) OR 
    has_org_role(tenant_id, 'manager'::auto_org_role)
  );

-- Notification templates policies (tenant-based)
CREATE POLICY "Users can view tenant templates" ON notification_templates
  FOR SELECT USING (auth.uid() = tenant_id OR is_org_member(tenant_id));

CREATE POLICY "Tenant admins can manage templates" ON notification_templates
  FOR ALL USING (
    auth.uid() = tenant_id OR 
    has_org_role(tenant_id, 'owner'::auto_org_role) OR 
    has_org_role(tenant_id, 'manager'::auto_org_role)
  );

-- Notification instances policies
CREATE POLICY "Users can view own notifications" ON notification_instances
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON notification_instances
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON notification_instances
  FOR INSERT WITH CHECK (true); -- System-level inserts allowed

CREATE POLICY "Tenant admins can view tenant notifications" ON notification_instances
  FOR SELECT USING (
    auth.uid() = user_id OR 
    auth.uid() = tenant_id OR 
    has_org_role(tenant_id, 'owner'::auto_org_role) OR 
    has_org_role(tenant_id, 'manager'::auto_org_role)
  );

-- Newsletter subscriptions policies (public read for unsubscribe, system write)
CREATE POLICY "Anyone can view own subscription" ON newsletter_subscriptions
  FOR SELECT USING (true); -- Public read for unsubscribe links

CREATE POLICY "System can manage subscriptions" ON newsletter_subscriptions
  FOR ALL USING (true); -- System-level management

-- Notification delivery log policies
CREATE POLICY "System can manage delivery log" ON notification_delivery_log
  FOR ALL USING (true); -- System-level only

CREATE POLICY "Users can view delivery status" ON notification_delivery_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM notification_instances ni 
      WHERE ni.id = notification_delivery_log.notification_id 
      AND ni.user_id = auth.uid()
    )
  );

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_notification_preferences_updated_at 
  BEFORE UPDATE ON user_notification_preferences 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_rules_updated_at 
  BEFORE UPDATE ON notification_rules 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_templates_updated_at 
  BEFORE UPDATE ON notification_templates 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_instances_updated_at 
  BEFORE UPDATE ON notification_instances 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_newsletter_subscriptions_updated_at 
  BEFORE UPDATE ON newsletter_subscriptions 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Utility functions for notification management

-- Function to mark notifications as read
CREATE OR REPLACE FUNCTION mark_notifications_read(notification_ids UUID[])
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE notification_instances 
  SET read = true, updated_at = NOW()
  WHERE id = ANY(notification_ids) 
    AND user_id = auth.uid()
    AND read = false;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get notification statistics
CREATE OR REPLACE FUNCTION get_notification_stats(
  p_user_id UUID DEFAULT NULL,
  p_tenant_id UUID DEFAULT NULL,
  p_date_from TIMESTAMPTZ DEFAULT NULL,
  p_date_to TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  stats JSONB;
  total_sent INTEGER;
  total_delivered INTEGER;
  total_read INTEGER;
  total_clicked INTEGER;
BEGIN
  -- Base query conditions
  SELECT 
    COUNT(*) as sent,
    COUNT(*) FILTER (WHERE delivered = true) as delivered,
    COUNT(*) FILTER (WHERE read = true) as read,
    COUNT(*) FILTER (WHERE clicked = true) as clicked
  INTO total_sent, total_delivered, total_read, total_clicked
  FROM notification_instances
  WHERE 
    (p_user_id IS NULL OR user_id = p_user_id) AND
    (p_tenant_id IS NULL OR tenant_id = p_tenant_id) AND
    (p_date_from IS NULL OR created_at >= p_date_from) AND
    (p_date_to IS NULL OR created_at <= p_date_to);

  -- Build stats object
  stats := jsonb_build_object(
    'total_sent', total_sent,
    'total_delivered', total_delivered,
    'total_read', total_read,
    'total_clicked', total_clicked,
    'delivery_rate', CASE WHEN total_sent > 0 THEN (total_delivered::DECIMAL / total_sent * 100) ELSE 0 END,
    'read_rate', CASE WHEN total_delivered > 0 THEN (total_read::DECIMAL / total_delivered * 100) ELSE 0 END,
    'click_rate', CASE WHEN total_delivered > 0 THEN (total_clicked::DECIMAL / total_delivered * 100) ELSE 0 END
  );

  RETURN stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old notifications
CREATE OR REPLACE FUNCTION cleanup_old_notifications(days_to_keep INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM notification_instances 
  WHERE created_at < NOW() - INTERVAL '1 day' * days_to_keep
    AND read = true;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to process digest notifications
CREATE OR REPLACE FUNCTION process_digest_notifications()
RETURNS INTEGER AS $$
DECLARE
  processed_count INTEGER := 0;
BEGIN
  -- This would contain logic to group and send digest notifications
  -- Implementation would depend on specific business requirements
  
  RETURN processed_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert default notification templates
INSERT INTO notification_templates (tenant_id, name, description, channel, category, title, content, variables) VALUES
  -- Default templates for system use (using first user as tenant for now)
  ((SELECT id FROM auth.users LIMIT 1), 'Default Deal Update', 'Default template for deal updates', 'in_app', 'deal_update', 'Deal Update: {{deal_title}}', 'Your deal "{{deal_title}}" has been updated. New status: {{deal_status}}. Value: {{deal_value}}.', ARRAY['deal_title', 'deal_status', 'deal_value']),
  ((SELECT id FROM auth.users LIMIT 1), 'Default Task Reminder', 'Default template for task reminders', 'in_app', 'task_reminder', 'Task Reminder: {{task_title}}', 'Don''t forget about your task "{{task_title}}" due {{due_date}}.', ARRAY['task_title', 'due_date']),
  ((SELECT id FROM auth.users LIMIT 1), 'Default Email Deal Update', 'Default email template for deal updates', 'email', 'deal_update', 'Deal Update: {{deal_title}}', 'Hello {{user_name}},\n\nYour deal "{{deal_title}}" has been updated.\n\nNew Status: {{deal_status}}\nValue: {{deal_value}}\n\nBest regards,\nDealHaven Team', ARRAY['user_name', 'deal_title', 'deal_status', 'deal_value']),
  ((SELECT id FROM auth.users LIMIT 1), 'Default Appointment Reminder', 'Default template for appointment reminders', 'push', 'appointment', 'Appointment Reminder', 'You have an appointment with {{client_name}} at {{appointment_time}} for {{property_address}}.', ARRAY['client_name', 'appointment_time', 'property_address'])
ON CONFLICT DO NOTHING;

-- Insert default notification rules
INSERT INTO notification_rules (tenant_id, name, description, category, priority, channels, is_active) VALUES
  ((SELECT id FROM auth.users LIMIT 1), 'High Priority Deal Updates', 'Send immediate notifications for high-value deal updates', 'deal_update', 'high', ARRAY['in_app', 'email'], true),
  ((SELECT id FROM auth.users LIMIT 1), 'Task Reminders', 'Send reminders for upcoming tasks', 'task_reminder', 'normal', ARRAY['in_app', 'push'], true),
  ((SELECT id FROM auth.users LIMIT 1), 'System Alerts', 'Critical system notifications', 'system_alert', 'urgent', ARRAY['in_app', 'email', 'push'], true),
  ((SELECT id FROM auth.users LIMIT 1), 'Appointment Reminders', 'Reminders for scheduled appointments', 'appointment', 'high', ARRAY['in_app', 'email', 'push'], true)
ON CONFLICT DO NOTHING;