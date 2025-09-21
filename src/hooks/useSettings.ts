import { useState, useEffect } from "react";
import { useRealtimeStore } from "@/stores/realtimeStore";
import { useAuth } from "./useAuth";

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  bio?: string;
  avatar?: string;
  timezone: string;
  language: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";
  created_at: string;
  updated_at: string;
}

export interface CompanyBranding {
  id: string;
  companyName: string;
  companyLogo?: string;
  colorPalette: {
    preset: "blue-ocean" | "forest-green" | "sunset-orange" | "purple-rain" | "rose-gold" | "dark-mode" | "custom";
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
  typography: {
    fontFamily: string;
    fontSize: "small" | "medium" | "large";
  };
  borderRadius: "small" | "medium" | "large";
  updated_at: string;
}

export interface SecuritySettings {
  id: string;
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  loginNotifications: boolean;
  devices: {
    id: string;
    name: string;
    type: "desktop" | "mobile" | "tablet";
    browser: string;
    location: string;
    lastActive: string;
    current: boolean;
  }[];
  updated_at: string;
}

export interface NotificationSettings {
  id: string;
  channels: {
    email: boolean;
    push: boolean;
    sms: boolean;
    inApp: boolean;
  };
  categories: {
    businessDeals: {
      enabled: boolean;
      dealUpdates: boolean;
      taskReminders: boolean;
      clientMessages: boolean;
    };
    calendarSchedule: {
      enabled: boolean;
      meetingReminders: boolean;
      appointmentNotifications: boolean;
      scheduleChanges: boolean;
    };
    teamCollaboration: {
      enabled: boolean;
      mentions: boolean;
      comments: boolean;
      assignments: boolean;
      teamUpdates: boolean;
    };
    systemUpdates: {
      enabled: boolean;
      maintenance: boolean;
      features: boolean;
      security: boolean;
      backups: boolean;
    };
    digestMarketing: {
      enabled: boolean;
      dailyDigest: boolean;
      weeklyReport: boolean;
      productUpdates: boolean;
      newsletters: boolean;
    };
  };
  schedule: {
    startTime: string;
    endTime: string;
    timezone: string;
    daysOfWeek: number[];
    quietHours: boolean;
  };
  soundVisuals: {
    notificationSounds: boolean;
    desktopBadges: boolean;
    vibration: boolean;
    soundVolume: number;
  };
  updated_at: string;
}

export interface UserPreferences {
  id: string;
  appearance: {
    theme: "light" | "dark" | "system";
    layout: {
      collapsedSidebar: boolean;
      denseMode: boolean;
      compactTables: boolean;
      sidebarPosition: "left" | "right";
    };
    customization: {
      accentColor: string;
      backgroundPattern: "none" | "dots" | "grid" | "waves";
      cardStyle: "flat" | "elevated" | "outlined";
    };
  };
  interaction: {
    autoSave: boolean;
    keyboardShortcuts: boolean;
    showTutorials: boolean;
    confirmActions: boolean;
    doubleClickToEdit: boolean;
    hoverPreview: boolean;
  };
  audioVisual: {
    soundEffects: boolean;
    animations: boolean;
    reducedMotion: boolean;
    animationSpeed: "slow" | "normal" | "fast";
    transitions: boolean;
  };
  accessibility: {
    highContrast: boolean;
    fontSize: "small" | "medium" | "large" | "extra-large";
    motionSensitivity: "none" | "reduced" | "normal";
    screenReader: boolean;
    keyboardNavigation: boolean;
    focusIndicators: boolean;
    colorBlindSupport: boolean;
    textToSpeech: boolean;
  };
  advanced: {
    debugMode: boolean;
    performanceMonitoring: boolean;
    betaFeatures: boolean;
    developerMode: boolean;
    analyticsTracking: boolean;
    errorReporting: boolean;
  };
  keyboardShortcuts: {
    [key: string]: string;
  };
  updated_at: string;
}

export interface SettingsState {
  profile: UserProfile | null;
  branding: CompanyBranding | null;
  security: SecuritySettings | null;
  notifications: NotificationSettings | null;
  preferences: UserPreferences | null;
  loading: boolean;
  error: string | null;
  activeSection: string;
  hasUnsavedChanges: boolean;
}

export function useSettings() {
  const [state, setState] = useState<SettingsState>({
    profile: null,
    branding: null,
    security: null,
    notifications: null,
    preferences: null,
    loading: true,
    error: null,
    activeSection: "profile",
    hasUnsavedChanges: false,
  });

  const { user } = useAuth();
  const { emitEvent } = useRealtimeStore();

  useEffect(() => {
    const loadSettings = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 800));

        const mockProfile: UserProfile = {
          id: user?.id || "user-1",
          firstName: user?.user_metadata?.full_name?.split(' ')[0] || "John",
          lastName: user?.user_metadata?.full_name?.split(' ')[1] || "Doe",
          email: user?.email || "president@canatechinstitute.ca",
          phone: "+1 (555) 123-4567",
          jobTitle: "President & CEO",
          department: "Executive",
          bio: "Experienced real estate professional with over 15 years in the industry.",
          timezone: "America/Toronto",
          language: "en-US",
          dateFormat: "MM/DD/YYYY",
          timeFormat: "12h",
          created_at: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        };

        const mockBranding: CompanyBranding = {
          id: "branding-1",
          companyName: "DealHaven CRM",
          companyLogo: "/assets/logo-primary.svg",
          colorPalette: {
            preset: "blue-ocean",
            primary: "#2563eb",
            secondary: "#7c3aed",
            accent: "#059669",
            background: "#ffffff",
            text: "#1e293b",
          },
          typography: {
            fontFamily: "Inter",
            fontSize: "medium",
          },
          borderRadius: "medium",
          updated_at: new Date().toISOString(),
        };

        const mockSecurity: SecuritySettings = {
          id: "security-1",
          twoFactorEnabled: true,
          sessionTimeout: 60,
          loginNotifications: true,
          devices: [
            {
              id: "device-1",
              name: "Windows Desktop",
              type: "desktop",
              browser: "Chrome 120",
              location: "Toronto, ON",
              lastActive: new Date().toISOString(),
              current: true,
            },
            {
              id: "device-2",
              name: "iPhone 15 Pro",
              type: "mobile",
              browser: "Safari",
              location: "Toronto, ON",
              lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
              current: false,
            },
          ],
          updated_at: new Date().toISOString(),
        };

        const mockNotifications: NotificationSettings = {
          id: "notifications-1",
          channels: {
            email: true,
            push: true,
            sms: false,
            inApp: true,
          },
          categories: {
            businessDeals: {
              enabled: true,
              dealUpdates: true,
              taskReminders: true,
              clientMessages: true,
            },
            calendarSchedule: {
              enabled: true,
              meetingReminders: true,
              appointmentNotifications: true,
              scheduleChanges: true,
            },
            teamCollaboration: {
              enabled: true,
              mentions: true,
              comments: true,
              assignments: true,
              teamUpdates: false,
            },
            systemUpdates: {
              enabled: true,
              maintenance: true,
              features: true,
              security: true,
              backups: false,
            },
            digestMarketing: {
              enabled: false,
              dailyDigest: false,
              weeklyReport: true,
              productUpdates: true,
              newsletters: false,
            },
          },
          schedule: {
            startTime: "09:00",
            endTime: "18:00",
            timezone: "America/Toronto",
            daysOfWeek: [1, 2, 3, 4, 5],
            quietHours: true,
          },
          soundVisuals: {
            notificationSounds: true,
            desktopBadges: true,
            vibration: true,
            soundVolume: 75,
          },
          updated_at: new Date().toISOString(),
        };

        const mockPreferences: UserPreferences = {
          id: "preferences-1",
          appearance: {
            theme: "system",
            layout: {
              collapsedSidebar: false,
              denseMode: false,
              compactTables: false,
              sidebarPosition: "left",
            },
            customization: {
              accentColor: "#2563eb",
              backgroundPattern: "none",
              cardStyle: "elevated",
            },
          },
          interaction: {
            autoSave: true,
            keyboardShortcuts: true,
            showTutorials: true,
            confirmActions: true,
            doubleClickToEdit: false,
            hoverPreview: true,
          },
          audioVisual: {
            soundEffects: true,
            animations: true,
            reducedMotion: false,
            animationSpeed: "normal",
            transitions: true,
          },
          accessibility: {
            highContrast: false,
            fontSize: "medium",
            motionSensitivity: "normal",
            screenReader: false,
            keyboardNavigation: true,
            focusIndicators: true,
            colorBlindSupport: false,
            textToSpeech: false,
          },
          advanced: {
            debugMode: false,
            performanceMonitoring: false,
            betaFeatures: false,
            developerMode: false,
            analyticsTracking: true,
            errorReporting: true,
          },
          keyboardShortcuts: {
            "search": "Ctrl+K",
            "sidebarToggle": "Ctrl+B",
            "dashboard": "G+D",
            "save": "Ctrl+S",
            "createNew": "Ctrl+N",
            "settings": "Ctrl+,",
            "help": "?",
            "refresh": "R",
          },
          updated_at: new Date().toISOString(),
        };

        setState({
          profile: mockProfile,
          branding: mockBranding,
          security: mockSecurity,
          notifications: mockNotifications,
          preferences: mockPreferences,
          loading: false,
          error: null,
          activeSection: "profile",
          hasUnsavedChanges: false,
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load settings'
        }));
      }
    };

    loadSettings();
  }, [user]);

  const setActiveSection = (section: string) => {
    setState(prev => ({ ...prev, activeSection: section }));
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!state.profile) return;

    const updatedProfile = {
      ...state.profile,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      profile: updatedProfile,
      hasUnsavedChanges: true,
    }));

    return updatedProfile;
  };

  const updateBranding = async (updates: Partial<CompanyBranding>) => {
    if (!state.branding) return;

    const updatedBranding = {
      ...state.branding,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      branding: updatedBranding,
      hasUnsavedChanges: true,
    }));

    return updatedBranding;
  };

  const colorPresets = {
    "blue-ocean": {
      name: "Blue Ocean",
      primary: "#2563eb",
      secondary: "#7c3aed",
      accent: "#059669",
      background: "#ffffff",
      text: "#1e293b",
    },
    "forest-green": {
      name: "Forest Green",
      primary: "#059669",
      secondary: "#0d9488",
      accent: "#2563eb",
      background: "#ffffff",
      text: "#1e293b",
    },
    "sunset-orange": {
      name: "Sunset Orange",
      primary: "#ea580c",
      secondary: "#dc2626",
      accent: "#7c3aed",
      background: "#ffffff",
      text: "#1e293b",
    },
    "purple-rain": {
      name: "Purple Rain",
      primary: "#7c3aed",
      secondary: "#9333ea",
      accent: "#2563eb",
      background: "#ffffff",
      text: "#1e293b",
    },
    "rose-gold": {
      name: "Rose Gold",
      primary: "#e11d48",
      secondary: "#f97316",
      accent: "#7c3aed",
      background: "#ffffff",
      text: "#1e293b",
    },
    "dark-mode": {
      name: "Dark Mode",
      primary: "#3b82f6",
      secondary: "#8b5cf6",
      accent: "#10b981",
      background: "#0f172a",
      text: "#f8fafc",
    },
  };

  const updateSecurity = async (updates: Partial<SecuritySettings>) => {
    if (!state.security) return;

    const updatedSecurity = {
      ...state.security,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      security: updatedSecurity,
      hasUnsavedChanges: true,
    }));

    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'settings',
        recordId: 'security',
        user: user?.user_metadata?.full_name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });

    return updatedSecurity;
  };

  const revokeDevice = async (deviceId: string) => {
    if (!state.security) return;

    const updatedDevices = state.security.devices.filter(device => device.id !== deviceId);
    
    return updateSecurity({ devices: updatedDevices });
  };

  const toggleTwoFactor = async () => {
    if (!state.security) return;

    const enabled = !state.security.twoFactorEnabled;
    
    return updateSecurity({
      twoFactorEnabled: enabled,
    });
  };

  const updateNotifications = async (updates: Partial<NotificationSettings>) => {
    if (!state.notifications) return;

    const updatedNotifications = {
      ...state.notifications,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      notifications: updatedNotifications,
      hasUnsavedChanges: true,
    }));

    emitEvent({
      type: 'notification_created',
      data: {
        id: 'settings-notification-' + Date.now(),
        title: 'Notification settings updated',
        category: 'settings',
        priority: 'low',
      },
    });

    return updatedNotifications;
  };

  const testNotification = async (channel: keyof NotificationSettings['channels']) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    emitEvent({
      type: 'notification_created',
      data: {
        id: 'test-notification-' + Date.now(),
        title: `Test notification sent via ${channel}`,
        category: 'test',
        priority: 'low',
      },
    });

    return true;
  };

  const updatePreferences = async (updates: Partial<UserPreferences>) => {
    if (!state.preferences) return;

    const updatedPreferences = {
      ...state.preferences,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      preferences: updatedPreferences,
      hasUnsavedChanges: true,
    }));

    // Apply theme changes immediately
    if (updates.appearance?.theme) {
      const theme = updates.appearance.theme;
      if (theme === 'system') {
        document.documentElement.classList.remove('light', 'dark');
      } else {
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(theme);
      }
    }

    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'settings',
        recordId: 'preferences',
        user: user?.user_metadata?.full_name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });

    return updatedPreferences;
  };

  const applyColorPreset = async (preset: keyof typeof colorPresets) => {
    const presetColors = colorPresets[preset];
    
    return updateBranding({
      colorPalette: {
        ...state.branding?.colorPalette!,
        preset,
        ...presetColors,
      },
    });
  };

  const resetToDefaults = async (section: 'branding' | 'preferences' | 'all') => {
    if (section === 'branding' || section === 'all') {
      await applyColorPreset('blue-ocean');
      await updateBranding({
        typography: {
          fontFamily: "Inter",
          fontSize: "medium",
        },
        borderRadius: "medium",
      });
    }

    if (section === 'preferences' || section === 'all') {
      await updatePreferences({
        appearance: {
          theme: "system",
          layout: {
            collapsedSidebar: false,
            denseMode: false,
            compactTables: false,
            sidebarPosition: "left",
          },
          customization: {
            accentColor: "#2563eb",
            backgroundPattern: "none",
            cardStyle: "elevated",
          },
        },
        interaction: {
          autoSave: true,
          keyboardShortcuts: true,
          showTutorials: true,
          confirmActions: true,
          doubleClickToEdit: false,
          hoverPreview: true,
        },
        audioVisual: {
          soundEffects: true,
          animations: true,
          reducedMotion: false,
          animationSpeed: "normal",
          transitions: true,
        },
        accessibility: {
          highContrast: false,
          fontSize: "medium",
          motionSensitivity: "normal",
          screenReader: false,
          keyboardNavigation: true,
          focusIndicators: true,
          colorBlindSupport: false,
          textToSpeech: false,
        },
        advanced: {
          debugMode: false,
          performanceMonitoring: false,
          betaFeatures: false,
          developerMode: false,
          analyticsTracking: true,
          errorReporting: true,
        },
      });
    }
  };

  const saveSettings = async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setState(prev => ({ ...prev, hasUnsavedChanges: false }));
    
    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'settings',
        recordId: 'settings-saved',
        user: user?.user_metadata?.full_name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });
  };

  return {
    ...state,
    colorPresets,
    setActiveSection,
    updateProfile,
    updateBranding,
    updateSecurity,
    revokeDevice,
    toggleTwoFactor,
    updateNotifications,
    testNotification,
    updatePreferences,
    applyColorPreset,
    resetToDefaults,
    saveSettings,
  };
}
