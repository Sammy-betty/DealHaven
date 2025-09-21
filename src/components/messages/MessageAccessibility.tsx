// Message Accessibility and UI Polish Components
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Settings, 
  Accessibility, 
  Type, 
  Volume2, 
  Eye, 
  Moon, 
  Sun, 
  Keyboard,
  Zap,
  Bell,
  VolumeX,
  Contrast,
  MousePointer,
  Clock,
  MessageSquare
} from 'lucide-react';

interface AccessibilitySettings {
  highContrast: boolean;
  fontSize: number;
  reducedMotion: boolean;
  soundEnabled: boolean;
  keyboardShortcuts: boolean;
  screenReaderMode: boolean;
  autoScroll: boolean;
  readReceipts: boolean;
  notificationSounds: boolean;
}

interface MessageAccessibilityProps {
  settings: AccessibilitySettings;
  onSettingsChange: (settings: AccessibilitySettings) => void;
}

export function MessageAccessibilityPanel({ settings, onSettingsChange }: MessageAccessibilityProps) {
  const [isOpen, setIsOpen] = useState(false);

  const updateSetting = (key: keyof AccessibilitySettings, value: any) => {
    onSettingsChange({
      ...settings,
      [key]: value
    });
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Accessibility Settings">
          <Accessibility className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5" />
            <h3 className="font-medium">Accessibility Settings</h3>
          </div>

          {/* Visual Settings */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-700">Visual</h4>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Contrast className="h-4 w-4" />
                <span className="text-sm">High Contrast</span>
              </div>
              <Switch
                checked={settings.highContrast}
                onCheckedChange={(checked) => updateSetting('highContrast', checked)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Type className="h-4 w-4" />
                <span className="text-sm">Font Size</span>
              </div>
              <Slider
                value={[settings.fontSize]}
                onValueChange={(value) => updateSetting('fontSize', value[0])}
                min={12}
                max={20}
                step={1}
                className="flex-1"
              />
              <div className="text-xs text-gray-500 text-center">
                {settings.fontSize}px
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                <span className="text-sm">Reduced Motion</span>
              </div>
              <Switch
                checked={settings.reducedMotion}
                onCheckedChange={(checked) => updateSetting('reducedMotion', checked)}
              />
            </div>
          </div>

          {/* Audio Settings */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-700">Audio</h4>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4" />
                <span className="text-sm">Sound Effects</span>
              </div>
              <Switch
                checked={settings.soundEnabled}
                onCheckedChange={(checked) => updateSetting('soundEnabled', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                <span className="text-sm">Notification Sounds</span>
              </div>
              <Switch
                checked={settings.notificationSounds}
                onCheckedChange={(checked) => updateSetting('notificationSounds', checked)}
              />
            </div>
          </div>

          {/* Interaction Settings */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-700">Interaction</h4>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4" />
                <span className="text-sm">Keyboard Shortcuts</span>
              </div>
              <Switch
                checked={settings.keyboardShortcuts}
                onCheckedChange={(checked) => updateSetting('keyboardShortcuts', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <span className="text-sm">Screen Reader Mode</span>
              </div>
              <Switch
                checked={settings.screenReaderMode}
                onCheckedChange={(checked) => updateSetting('screenReaderMode', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MousePointer className="h-4 w-4" />
                <span className="text-sm">Auto Scroll</span>
              </div>
              <Switch
                checked={settings.autoScroll}
                onCheckedChange={(checked) => updateSetting('autoScroll', checked)}
              />
            </div>
          </div>

          {/* Privacy Settings */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-700">Privacy</h4>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span className="text-sm">Read Receipts</span>
              </div>
              <Switch
                checked={settings.readReceipts}
                onCheckedChange={(checked) => updateSetting('readReceipts', checked)}
              />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Message performance indicators
export function MessagePerformanceIndicator() {
  const [metrics, setMetrics] = useState({
    latency: 0,
    messagesSent: 0,
    messagesReceived: 0,
    connectionStatus: 'connected'
  });

  useEffect(() => {
    // Simulate performance metrics
    const interval = setInterval(() => {
      setMetrics(prev => ({
        ...prev,
        latency: Math.random() * 100 + 20,
        messagesSent: prev.messagesSent + Math.floor(Math.random() * 3),
        messagesReceived: prev.messagesReceived + Math.floor(Math.random() * 5)
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const getLatencyColor = (latency: number) => {
    if (latency < 50) return 'text-green-600';
    if (latency < 100) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Performance Metrics">
          <div className={`h-2 w-2 rounded-full ${
            metrics.latency < 50 ? 'bg-green-500' : 
            metrics.latency < 100 ? 'bg-yellow-500' : 'bg-red-500'
          }`} />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="end">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            <h3 className="font-medium">Performance</h3>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Latency</span>
              <span className={`text-sm font-medium ${getLatencyColor(metrics.latency)}`}>
                {Math.round(metrics.latency)}ms
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm">Connection</span>
              <Badge variant={metrics.connectionStatus === 'connected' ? 'default' : 'destructive'}>
                {metrics.connectionStatus}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">{metrics.messagesSent}</div>
                <div className="text-xs text-gray-600">Sent</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">{metrics.messagesReceived}</div>
                <div className="text-xs text-gray-600">Received</div>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Keyboard shortcuts helper
export function KeyboardShortcutsHelp() {
  const shortcuts = [
    { key: 'Ctrl + K', action: 'Quick search' },
    { key: 'Ctrl + N', action: 'New conversation' },
    { key: 'Ctrl + Enter', action: 'Send message' },
    { key: 'Esc', action: 'Close modals' },
    { key: '↑/↓', action: 'Navigate conversations' },
    { key: 'Enter', action: 'Open conversation' },
    { key: 'Ctrl + F', action: 'Find in conversation' },
    { key: 'Ctrl + Shift + M', action: 'Mute conversation' }
  ];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Keyboard Shortcuts">
          <Keyboard className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4" />
            <h3 className="font-medium">Keyboard Shortcuts</h3>
          </div>

          <div className="space-y-2">
            {shortcuts.map((shortcut, index) => (
              <div key={index} className="flex justify-between items-center py-1">
                <span className="text-sm">{shortcut.action}</span>
                <Badge variant="outline" className="font-mono text-xs">
                  {shortcut.key}
                </Badge>
              </div>
            ))}
          </div>

          <div className="text-xs text-gray-500 pt-2 border-t">
            Tip: These shortcuts work globally within the Messages page
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Message loading skeleton
export function MessageSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[70%] ${i % 2 === 0 ? 'order-1' : ''}`}>
            <div className={`rounded-lg p-3 space-y-2 ${
              i % 2 === 0 ? 'bg-blue-100' : 'bg-gray-100'
            }`}>
              <div className="h-4 bg-gray-300 rounded animate-pulse" />
              <div className="h-4 bg-gray-300 rounded animate-pulse w-3/4" />
              <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Connection status indicator
export function ConnectionStatus({ isConnected }: { isConnected: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg ${
        isConnected 
          ? 'bg-green-100 text-green-800 border border-green-200' 
          : 'bg-red-100 text-red-800 border border-red-200'
      }`}
    >
      <div className="flex items-center gap-2">
        <div className={`h-2 w-2 rounded-full ${
          isConnected ? 'bg-green-500' : 'bg-red-500'
        }`} />
        <span className="text-sm font-medium">
          {isConnected ? 'Connected' : 'Reconnecting...'}
        </span>
      </div>
    </motion.div>
  );
}

// Message search overlay
export function MessageSearchOverlay({ onClose }: { onClose: () => void }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    // Simulate search results
    if (searchQuery) {
      setResults([
        { id: 1, content: 'Sample search result', sender: 'John Doe', timestamp: '2024-01-01' },
        { id: 2, content: 'Another result', sender: 'Jane Smith', timestamp: '2024-01-02' }
      ]);
    } else {
      setResults([]);
    }
  }, [searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center pt-20"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -50, opacity: 0 }}
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {results.length > 0 && (
          <div className="border-t max-h-96 overflow-y-auto">
            {results.map((result) => (
              <div key={result.id} className="p-4 border-b hover:bg-gray-50 cursor-pointer">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm">{result.content}</p>
                    <p className="text-xs text-gray-500 mt-1">{result.sender}</p>
                  </div>
                  <span className="text-xs text-gray-400">{result.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {searchQuery && results.length === 0 && (
          <div className="p-8 text-center text-gray-500">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No messages found</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
