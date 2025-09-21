import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";
import {
  Shield,
  Key,
  Smartphone,
  Monitor,
  Tablet,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  Settings,
  LogOut,
  Bell,
  Save,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface SecuritySettingsProps {
  className?: string;
}

export function SecuritySettings({ className }: SecuritySettingsProps) {
  const { security, updateSecurity, revokeDevice, toggleTwoFactor, loading } = useSettings();
  const [isEnabling2FA, setIsEnabling2FA] = useState(false);
  const [revokingDevices, setRevokingDevices] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const handleToggle2FA = async () => {
    setIsEnabling2FA(true);
    try {
      await toggleTwoFactor();
      toast({
        title: security?.twoFactorEnabled ? "2FA Disabled" : "2FA Enabled",
        description: security?.twoFactorEnabled 
          ? "Two-factor authentication has been disabled." 
          : "Two-factor authentication has been enabled successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update 2FA settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsEnabling2FA(false);
    }
  };

  const handleRevokeDevice = async (deviceId: string) => {
    setRevokingDevices(prev => new Set(prev).add(deviceId));
    try {
      await revokeDevice(deviceId);
      toast({
        title: "Device Revoked",
        description: "The device has been successfully revoked.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to revoke device. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRevokingDevices(prev => {
        const newSet = new Set(prev);
        newSet.delete(deviceId);
        return newSet;
      });
    }
  };

  const handleSecurityUpdate = async (field: string, value: any) => {
    try {
      await updateSecurity({ [field]: value });
      toast({
        title: "Settings Updated",
        description: "Security settings have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update security settings. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case "mobile":
        return <Smartphone className="h-4 w-4" />;
      case "tablet":
        return <Tablet className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  const sessionTimeouts = [
    { value: 15, label: "15 minutes" },
    { value: 30, label: "30 minutes" },
    { value: 60, label: "1 hour" },
    { value: 120, label: "2 hours" },
    { value: 240, label: "4 hours" },
    { value: 480, label: "8 hours" },
    { value: 1440, label: "24 hours" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <div className="space-y-6">
        {/* Two-Factor Authentication */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Two-Factor Authentication (2FA)
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Add an extra layer of security to your account
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${
                  security?.twoFactorEnabled ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                }`}>
                  {security?.twoFactorEnabled ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <XCircle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="font-medium">
                    {security?.twoFactorEnabled ? "2FA Enabled" : "2FA Disabled"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {security?.twoFactorEnabled 
                      ? `Using ${security.twoFactorMethod || "authenticator"} app`
                      : "Enable 2FA to secure your account"
                    }
                  </div>
                </div>
              </div>
              
              <Button
                onClick={handleToggle2FA}
                disabled={isEnabling2FA}
                variant={security?.twoFactorEnabled ? "destructive" : "default"}
                className="flex items-center gap-2"
              >
                {isEnabling2FA ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : security?.twoFactorEnabled ? (
                  <XCircle className="h-4 w-4" />
                ) : (
                  <Key className="h-4 w-4" />
                )}
                {security?.twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
              </Button>
            </div>

            {security?.twoFactorEnabled && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Your account is protected with two-factor authentication. 
                  Keep your authenticator app accessible for secure login.
                </AlertDescription>
              </Alert>
            )}

            {!security?.twoFactorEnabled && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Enable 2FA to significantly improve your account security. 
                  We recommend using an authenticator app like Google Authenticator or Authy.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Security Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Security Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Session Timeout */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Session Timeout</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically log out after inactive period
                  </p>
                </div>
                <Select
                  value={security?.sessionTimeout?.toString()}
                  onValueChange={(value) => handleSecurityUpdate("sessionTimeout", parseInt(value))}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Select timeout" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessionTimeouts.map((timeout) => (
                      <SelectItem key={timeout.value} value={timeout.value.toString()}>
                        {timeout.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Login Notifications */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Login Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Get notified when someone logs into your account
                </p>
              </div>
              <Switch
                checked={security?.loginNotifications}
                onCheckedChange={(checked) => handleSecurityUpdate("loginNotifications", checked)}
              />
            </div>

            {/* Suspicious Activity Alerts */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Suspicious Activity Alerts</Label>
                <p className="text-sm text-muted-foreground">
                  Receive alerts for unusual account activity
                </p>
              </div>
              <Switch
                checked={security?.suspiciousActivityAlerts}
                onCheckedChange={(checked) => handleSecurityUpdate("suspiciousActivityAlerts", checked)}
              />
            </div>

            {/* Password Change Notifications */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Password Change Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Get notified when your password is changed
                </p>
              </div>
              <Switch
                checked={security?.passwordChangeNotifications}
                onCheckedChange={(checked) => handleSecurityUpdate("passwordChangeNotifications", checked)}
              />
            </div>

            {/* Device Tracking */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Device Tracking</Label>
                <p className="text-sm text-muted-foreground">
                  Track and manage devices that access your account
                </p>
              </div>
              <Switch
                checked={security?.deviceTracking}
                onCheckedChange={(checked) => handleSecurityUpdate("deviceTracking", checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Device Management */}
        {security?.deviceTracking && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="h-5 w-5" />
                Device Management
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Manage devices that have access to your account
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {security?.devices?.map((device) => (
                  <motion.div
                    key={device.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-muted rounded-lg">
                        {getDeviceIcon(device.type)}
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{device.name}</span>
                          {device.current && (
                            <Badge variant="secondary" className="text-xs">
                              Current Device
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center gap-4">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {device.location}
                          </span>
                          <span>{device.browser} • {device.os}</span>
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Last active {formatDistanceToNow(new Date(device.lastActive), { addSuffix: true })}
                        </div>
                      </div>
                    </div>

                    {!device.current && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRevokeDevice(device.id)}
                        disabled={revokingDevices.has(device.id)}
                        className="flex items-center gap-2 text-destructive hover:text-destructive"
                      >
                        {revokingDevices.has(device.id) ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <LogOut className="h-4 w-4" />
                        )}
                        Revoke
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>

              {(!security?.devices || security.devices.length === 0) && (
                <div className="text-center py-8 text-muted-foreground">
                  <Monitor className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No devices found</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Security Tips */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Security Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                <div className="text-sm">
                  <strong>Use a strong password</strong> with at least 12 characters including uppercase, lowercase, numbers, and symbols.
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                <div className="text-sm">
                  <strong>Enable 2FA</strong> for an additional layer of security on your account.
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                <div className="text-sm">
                  <strong>Review device access</strong> regularly and revoke access for devices you no longer use.
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                <div className="text-sm">
                  <strong>Keep your browser updated</strong> to ensure you have the latest security features.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
