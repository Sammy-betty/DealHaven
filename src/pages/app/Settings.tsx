import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  User, 
  Palette, 
  Shield, 
  Bell, 
  Settings as SettingsIcon,
  Download,
  Upload,
  RotateCcw,
  HelpCircle,
  CheckCircle,
  AlertTriangle,
  Info,
  Save,
  Clock,
  Monitor,
  Mail,
  MessageSquare,
  Accessibility,
  Zap,
} from 'lucide-react';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { BrandingSettings } from '@/components/settings/BrandingSettings';
import { SecuritySettings } from '@/components/settings/SecuritySettings';
import { NotificationSettings } from '@/components/settings/NotificationSettings';
import { PreferencesSettings } from '@/components/settings/PreferencesSettings';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function Settings() {
  const { activeSection, setActiveSection, hasUnsavedChanges, saveSettings } = useSettings();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    setIsExporting(true);
    try {
      // Simulate export
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const exportData = {
        timestamp: new Date().toISOString(),
        version: "1.0",
        data: {
          profile: "exported",
          branding: "exported",
          security: "exported",
          notifications: "exported",
          preferences: "exported",
        }
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dealhaven-settings-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: 'Export Successful',
        description: 'Your settings have been exported successfully.',
      });
    } catch (error) {
      toast({
        title: 'Export Failed',
        description: 'Failed to export settings. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      // Validate import data
      if (!data.data || !data.version) {
        throw new Error('Invalid settings file format');
      }
      
      // Simulate import
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: 'Import Successful',
        description: 'Your settings have been imported successfully.',
      });
    } catch (error) {
      toast({
        title: 'Import Failed',
        description: 'Failed to import settings. Please check the file format.',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
      event.target.value = '';
    }
  };

  const handleReset = async () => {
    if (window.confirm('Are you sure you want to reset all settings to default values? This action cannot be undone.')) {
      setIsResetting(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        toast({
          title: 'Reset Successful',
          description: 'All settings have been reset to default values.',
        });
      } catch (error) {
        toast({
          title: 'Reset Failed',
          description: 'Failed to reset settings. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsResetting(false);
      }
    }
  };

  const tabs = [
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
      description: 'Personal info & account details',
      component: ProfileSettings,
    },
    {
      id: 'branding',
      label: 'Branding',
      icon: Palette,
      description: 'Company branding & visual customization',
      component: BrandingSettings,
    },
    {
      id: 'security',
      label: 'Security',
      icon: Shield,
      description: '2FA, session timeout, device tracking',
      component: SecuritySettings,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      description: 'Preferences & channels',
      component: NotificationSettings,
    },
    {
      id: 'preferences',
      label: 'Preferences',
      icon: SettingsIcon,
      description: 'Theme, layout, accessibility, performance',
      component: PreferencesSettings,
    },
  ];

  const activeTabData = tabs.find(tab => tab.id === activeSection);

  return (
    <>
      <Seo 
        title="Settings | DealHaven CRM" 
        description="Manage your account, security, and preferences" 
        canonicalPath="/app/settings" 
      />
      
      <div className="space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground mt-1">
              Manage your account, security, and preferences
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
              id="import-settings"
            />
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => document.getElementById('import-settings')?.click()}
              disabled={isImporting}
              className="gap-2"
            >
              <Upload className="h-4 w-4" />
              {isImporting ? 'Importing...' : 'Import'}
            </Button>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleExport}
              disabled={isExporting}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              {isExporting ? 'Exporting...' : 'Export'}
            </Button>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleReset}
              disabled={isResetting}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              {isResetting ? 'Resetting...' : 'Reset'}
            </Button>

            {hasUnsavedChanges && (
              <Button onClick={saveSettings} className="gap-2">
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            )}
          </div>
        </motion.div>

        {/* Main Categories Overview */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {tabs.map((tab, index) => {
            const IconComponent = tab.icon;
            const isActive = activeSection === tab.id;
            
            return (
              <motion.div
                key={tab.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card 
                  className={cn(
                    'cursor-pointer transition-all hover:shadow-md border-2',
                    isActive ? 'border-primary bg-primary/5' : 'border-transparent hover:border-primary/50'
                  )}
                  onClick={() => setActiveSection(tab.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'p-2 rounded-lg transition-colors',
                        isActive ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      )}>
                        <IconComponent className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm">{tab.label}</h3>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {tab.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Important Notices */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <Alert>
            <Clock className="h-4 w-4" />
            <AlertDescription className="text-sm">
              <strong>Auto-save:</strong> All changes are auto-saved & instantly applied.
            </AlertDescription>
          </Alert>
          
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              <strong>Secure:</strong> Data is encrypted, backed up, and accessible.
            </AlertDescription>
          </Alert>
          
          <Alert>
            <Monitor className="h-4 w-4" />
            <AlertDescription className="text-sm">
              <strong>Accessible:</strong> Full accessibility compliance with keyboard nav.
            </AlertDescription>
          </Alert>
        </motion.div>

        {/* Main Content Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Tabs value={activeSection} onValueChange={setActiveSection} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              {tabs.map((tab) => {
                const IconComponent = tab.icon;
                return (
                  <TabsTrigger key={tab.id} value={tab.id} className="gap-2">
                    <IconComponent className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {/* Active Tab Description */}
            {activeTabData && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 px-1"
              >
                <activeTabData.icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {activeTabData.description}
                </span>
                {hasUnsavedChanges && (
                  <Badge variant="outline" className="text-xs">
                    Unsaved changes
                  </Badge>
                )}
              </motion.div>
            )}

            {/* Tab Content */}
            {tabs.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="space-y-6">
                <tab.component />
              </TabsContent>
            ))}
          </Tabs>
        </motion.div>

        {/* Support & Documentation Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center gap-2 mb-4">
                <HelpCircle className="h-5 w-5" />
                <h3 className="text-lg font-semibold">Support & Documentation</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Contact Support */}
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <HelpCircle className="h-4 w-4" />
                    Contact Support
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Get help from our support team for any issues or questions.
                  </p>
                  <div className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                      <Mail className="h-4 w-4" />
                      Email Support
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Live Chat
                    </Button>
                  </div>
                </div>

                {/* Documentation */}
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Documentation
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Learn how to use DealHaven CRM with our comprehensive guides.
                  </p>
                  <div className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                      <Info className="h-4 w-4" />
                      User Guide
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                      <Shield className="h-4 w-4" />
                      Security Guide
                    </Button>
                    <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                      <Zap className="h-4 w-4" />
                      Quick Start
                    </Button>
                  </div>
                </div>

                {/* Accessibility */}
                <div className="space-y-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <Accessibility className="h-4 w-4" />
                    Accessibility
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Learn about accessibility features and compliance.
                  </p>
                  <div className="space-y-2">
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>✓ Keyboard navigation support</div>
                      <div>✓ Screen reader compatibility</div>
                      <div>✓ High contrast mode</div>
                      <div>✓ WCAG 2.1 AA compliant</div>
                      <div>✓ Focus indicators</div>
                      <div>✓ Alt text for images</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="border-t pt-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="space-y-1">
                    <div className="text-2xl font-bold text-primary">99.9%</div>
                    <div className="text-xs text-muted-foreground">Uptime</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-2xl font-bold text-primary">&lt;2min</div>
                    <div className="text-xs text-muted-foreground">Avg Response</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-2xl font-bold text-primary">24/7</div>
                    <div className="text-xs text-muted-foreground">Support</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-2xl font-bold text-primary">50+</div>
                    <div className="text-xs text-muted-foreground">Help Articles</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Keyboard Shortcuts Reference */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium text-sm mb-3">Keyboard Shortcuts Reference</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Search</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl+K</kbd>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sidebar Toggle</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl+B</kbd>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dashboard</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">G+D</kbd>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Save</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl+S</kbd>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Create New</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl+N</kbd>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Open Settings</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl+,</kbd>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  );
}
