import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";
import {
  Monitor,
  Moon,
  Sun,
  Palette,
  Layout,
  Accessibility,
  Volume2,
  Zap,
  Code,
  RefreshCw,
  Eye,
  Keyboard,
  MousePointer,
  Settings,
  Sparkles,
  RotateCcw,
  Save,
  Info,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";

interface PreferencesSettingsProps {
  className?: string;
}

export function PreferencesSettings({ className }: PreferencesSettingsProps) {
  const { preferences, updatePreferences, resetToDefaults, loading, hasUnsavedChanges } = useSettings();
  const [isResetting, setIsResetting] = useState(false);
  const { toast } = useToast();

  const handleAppearanceUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        appearance: {
          ...preferences?.appearance!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update appearance settings.",
        variant: "destructive",
      });
    }
  };

  const handleLayoutUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        appearance: {
          ...preferences?.appearance!,
          layout: {
            ...preferences?.appearance?.layout!,
            [field]: value,
          },
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update layout settings.",
        variant: "destructive",
      });
    }
  };

  const handleCustomizationUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        appearance: {
          ...preferences?.appearance!,
          customization: {
            ...preferences?.appearance?.customization!,
            [field]: value,
          },
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update customization settings.",
        variant: "destructive",
      });
    }
  };

  const handleInteractionUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        interaction: {
          ...preferences?.interaction!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update interaction settings.",
        variant: "destructive",
      });
    }
  };

  const handleAudioVisualUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        audioVisual: {
          ...preferences?.audioVisual!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update audio/visual settings.",
        variant: "destructive",
      });
    }
  };

  const handleAccessibilityUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        accessibility: {
          ...preferences?.accessibility!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update accessibility settings.",
        variant: "destructive",
      });
    }
  };

  const handleAdvancedUpdate = async (field: string, value: any) => {
    try {
      await updatePreferences({
        advanced: {
          ...preferences?.advanced!,
          [field]: value,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update advanced settings.",
        variant: "destructive",
      });
    }
  };

  const handleResetPreferences = async () => {
    setIsResetting(true);
    try {
      await resetToDefaults('preferences');
      toast({
        title: "Preferences Reset",
        description: "All preferences have been reset to default values.",
      });
    } catch (error) {
      toast({
        title: "Reset Failed",
        description: "Failed to reset preferences. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsResetting(false);
    }
  };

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
        {/* Appearance Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Customize the visual appearance of your interface
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Theme Selection */}
            <div className="space-y-4">
              <Label>Theme</Label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "light", label: "Light", icon: Sun, description: "Light theme" },
                  { value: "dark", label: "Dark", icon: Moon, description: "Dark theme" },
                  { value: "system", label: "System", icon: Monitor, description: "Follow system" },
                ].map((theme) => {
                  const IconComponent = theme.icon;
                  const isSelected = preferences?.appearance.theme === theme.value;
                  
                  return (
                    <motion.button
                      key={theme.value}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleAppearanceUpdate('theme', theme.value)}
                      className={`p-4 border-2 rounded-lg transition-all text-left ${
                        isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-muted hover:border-primary/50'
                      }`}
                    >
                      <IconComponent className="h-5 w-5 mb-2" />
                      <div className="font-medium">{theme.label}</div>
                      <div className="text-xs text-muted-foreground">{theme.description}</div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Layout Options */}
            <div className="space-y-4">
              <Label>Layout</Label>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm">Collapsed Sidebar</Label>
                    <p className="text-xs text-muted-foreground">
                      Start with sidebar in collapsed state
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.appearance.layout.collapsedSidebar}
                    onCheckedChange={(checked) => handleLayoutUpdate('collapsedSidebar', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm">Dense Mode</Label>
                    <p className="text-xs text-muted-foreground">
                      More compact spacing throughout the interface
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.appearance.layout.denseMode}
                    onCheckedChange={(checked) => handleLayoutUpdate('denseMode', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm">Compact Tables</Label>
                    <p className="text-xs text-muted-foreground">
                      Reduce table row height for more data visibility
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.appearance.layout.compactTables}
                    onCheckedChange={(checked) => handleLayoutUpdate('compactTables', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm">Sidebar Position</Label>
                    <p className="text-xs text-muted-foreground">
                      Choose sidebar placement
                    </p>
                  </div>
                  <Select
                    value={preferences?.appearance.layout.sidebarPosition}
                    onValueChange={(value: "left" | "right") => handleLayoutUpdate('sidebarPosition', value)}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Customization */}
            <div className="space-y-4">
              <Label>Customization</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Accent Color</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={preferences?.appearance.customization.accentColor}
                      onChange={(e) => handleCustomizationUpdate('accentColor', e.target.value)}
                      className="w-10 h-8 border rounded cursor-pointer"
                    />
                    <span className="text-sm font-mono">{preferences?.appearance.customization.accentColor}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Background Pattern</Label>
                  <Select
                    value={preferences?.appearance.customization.backgroundPattern}
                    onValueChange={(value) => handleCustomizationUpdate('backgroundPattern', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="dots">Dots</SelectItem>
                      <SelectItem value="grid">Grid</SelectItem>
                      <SelectItem value="waves">Waves</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Card Style</Label>
                  <Select
                    value={preferences?.appearance.customization.cardStyle}
                    onValueChange={(value) => handleCustomizationUpdate('cardStyle', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flat">Flat</SelectItem>
                      <SelectItem value="elevated">Elevated</SelectItem>
                      <SelectItem value="outlined">Outlined</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Interaction Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MousePointer className="h-5 w-5" />
              Interaction
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Customize how you interact with the interface
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: "autoSave", label: "Auto-Save", description: "Automatically save changes as you work" },
              { key: "keyboardShortcuts", label: "Keyboard Shortcuts", description: "Enable keyboard shortcuts for faster navigation" },
              { key: "showTutorials", label: "Show Tutorials", description: "Display helpful tutorials and onboarding tips" },
              { key: "confirmActions", label: "Confirm Actions", description: "Show confirmation dialogs for destructive actions" },
              { key: "doubleClickToEdit", label: "Double-click to Edit", description: "Enable double-click editing for quick changes" },
              { key: "hoverPreview", label: "Hover Preview", description: "Show previews when hovering over items" },
            ].map((setting) => (
              <div key={setting.key} className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm">{setting.label}</Label>
                  <p className="text-xs text-muted-foreground">{setting.description}</p>
                </div>
                <Switch
                  checked={preferences?.interaction[setting.key as keyof typeof preferences.interaction] as boolean}
                  onCheckedChange={(checked) => handleInteractionUpdate(setting.key, checked)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Audio & Visual Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5" />
              Audio & Visual
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Control sound effects and animations
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm">Sound Effects</Label>
                <p className="text-xs text-muted-foreground">
                  Play sounds for interface interactions
                </p>
              </div>
              <Switch
                checked={preferences?.audioVisual.soundEffects}
                onCheckedChange={(checked) => handleAudioVisualUpdate('soundEffects', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm">Animations</Label>
                <p className="text-xs text-muted-foreground">
                  Enable smooth animations and transitions
                </p>
              </div>
              <Switch
                checked={preferences?.audioVisual.animations}
                onCheckedChange={(checked) => handleAudioVisualUpdate('animations', checked)}
              />
            </div>

            {preferences?.audioVisual.animations && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm">Animation Speed</Label>
                    <p className="text-xs text-muted-foreground">
                      Control the speed of animations
                    </p>
                  </div>
                  <Select
                    value={preferences?.audioVisual.animationSpeed}
                    onValueChange={(value) => handleAudioVisualUpdate('animationSpeed', value)}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="slow">Slow</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="fast">Fast</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm">Transitions</Label>
                    <p className="text-xs text-muted-foreground">
                      Enable page and component transitions
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.audioVisual.transitions}
                    onCheckedChange={(checked) => handleAudioVisualUpdate('transitions', checked)}
                  />
                </div>
              </motion.div>
            )}

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm">Reduced Motion</Label>
                <p className="text-xs text-muted-foreground">
                  Minimize motion for better accessibility
                </p>
              </div>
              <Switch
                checked={preferences?.audioVisual.reducedMotion}
                onCheckedChange={(checked) => handleAudioVisualUpdate('reducedMotion', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Accessibility Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Accessibility className="h-5 w-5" />
              Accessibility
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Enhance accessibility and usability
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm">High Contrast Mode</Label>
                <p className="text-xs text-muted-foreground">
                  Increase contrast for better visibility
                </p>
              </div>
              <Switch
                checked={preferences?.accessibility.highContrast}
                onCheckedChange={(checked) => handleAccessibilityUpdate('highContrast', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm">Font Size</Label>
                <p className="text-xs text-muted-foreground">
                  Adjust text size for better readability
                </p>
              </div>
              <Select
                value={preferences?.accessibility.fontSize}
                onValueChange={(value) => handleAccessibilityUpdate('fontSize', value)}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small">Small</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="large">Large</SelectItem>
                  <SelectItem value="extra-large">Extra Large</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm">Motion Sensitivity</Label>
                <p className="text-xs text-muted-foreground">
                  Control motion sensitivity for comfort
                </p>
              </div>
              <Select
                value={preferences?.accessibility.motionSensitivity}
                onValueChange={(value) => handleAccessibilityUpdate('motionSensitivity', value)}
              >
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="reduced">Reduced</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {[
              { key: "screenReader", label: "Screen Reader Support", description: "Optimize for screen reader users" },
              { key: "keyboardNavigation", label: "Keyboard Navigation", description: "Enable full keyboard navigation support" },
              { key: "focusIndicators", label: "Focus Indicators", description: "Show clear focus indicators for keyboard users" },
              { key: "colorBlindSupport", label: "Color Blind Support", description: "Use patterns and shapes in addition to colors" },
              { key: "textToSpeech", label: "Text-to-Speech", description: "Enable text-to-speech for notifications" },
            ].map((setting) => (
              <div key={setting.key} className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm">{setting.label}</Label>
                  <p className="text-xs text-muted-foreground">{setting.description}</p>
                </div>
                <Switch
                  checked={preferences?.accessibility[setting.key as keyof typeof preferences.accessibility] as boolean}
                  onCheckedChange={(checked) => handleAccessibilityUpdate(setting.key, checked)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Advanced Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code className="h-5 w-5" />
              Advanced
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Advanced settings for power users and debugging
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: "debugMode", label: "Debug Mode", description: "Show debug information and developer tools", warning: true },
              { key: "performanceMonitoring", label: "Performance Monitoring", description: "Enable performance tracking and metrics" },
              { key: "betaFeatures", label: "Beta Features", description: "Enable experimental features (may be unstable)", warning: true },
              { key: "developerMode", label: "Developer Mode", description: "Show additional developer options and tools" },
              { key: "analyticsTracking", label: "Analytics Tracking", description: "Help improve the app by sharing usage data" },
              { key: "errorReporting", label: "Error Reporting", description: "Automatically report errors to help improve stability" },
            ].map((setting) => (
              <div key={setting.key} className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">{setting.label}</Label>
                    {setting.warning && (
                      <AlertTriangle className="h-3 w-3 text-orange-500" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{setting.description}</p>
                </div>
                <Switch
                  checked={preferences?.advanced[setting.key as keyof typeof preferences.advanced] as boolean}
                  onCheckedChange={(checked) => handleAdvancedUpdate(setting.key, checked)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Cache Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Cache Management
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Manage application cache and storage
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Clear Cache</Label>
                <p className="text-sm text-muted-foreground">
                  Clear application cache to free up storage space
                </p>
              </div>
              <Button variant="outline" size="sm">
                Clear Cache
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Reset All Preferences</Label>
                <p className="text-sm text-muted-foreground">
                  Reset all preferences to default values
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetPreferences}
                disabled={isResetting}
                className="flex items-center gap-2"
              >
                {isResetting ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Reset All
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Keyboard Shortcuts Reference */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Keyboard className="h-5 w-5" />
              Keyboard Shortcuts Reference
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(preferences?.keyboardShortcuts || {}).map(([action, shortcut]) => (
                <div key={action} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground capitalize">
                    {action.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono">
                    {shortcut}
                  </kbd>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Preferences Summary */}
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div className="font-medium">Preferences Summary</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Theme: </span>
                  <Badge variant="outline" className="capitalize">
                    {preferences?.appearance.theme}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Animations: </span>
                  <Badge variant={preferences?.audioVisual.animations ? "secondary" : "outline"}>
                    {preferences?.audioVisual.animations ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Font Size: </span>
                  <Badge variant="outline" className="capitalize">
                    {preferences?.accessibility.fontSize}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Shortcuts: </span>
                  <Badge variant={preferences?.interaction.keyboardShortcuts ? "secondary" : "outline"}>
                    {preferences?.interaction.keyboardShortcuts ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </motion.div>
  );
}
