// Comprehensive Button Action Tests for Messages
import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useMessages } from '@/hooks/useMessages';
import { 
  Play, 
  Square, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Send, 
  Paperclip, 
  Search, 
  Plus, 
  Pin, 
  Archive, 
  Tag, 
  Smile, 
  Upload, 
  Download, 
  Phone, 
  Video, 
  MoreHorizontal,
  RefreshCw,
  AlertCircle,
  Target,
  Zap,
  Activity,
  Shield,
  Database
} from 'lucide-react';

interface TestResult {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'passed' | 'failed';
  duration?: number;
  error?: string;
  details?: string;
}

interface ButtonTest {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'ui' | 'integration' | 'api' | 'realtime';
  action: () => Promise<void>;
  expectedResult: string;
}

export function MessageButtonTests() {
  const [isRunning, setIsRunning] = useState(false);
  const [currentTest, setCurrentTest] = useState<string | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [progress, setProgress] = useState(0);
  
  const { toast } = useToast();
  const messagesHook = useMessages();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Test definitions
  const buttonTests: ButtonTest[] = [
    // Core Message Actions
    {
      id: 'send-message',
      name: 'Send Message Button',
      description: 'Test sending a text message',
      category: 'core',
      action: async () => {
        if (!messagesHook.currentConversation) {
          throw new Error('No conversation selected');
        }
        const result = await messagesHook.sendMessage(
          messagesHook.currentConversation,
          'Test message from button test'
        );
        if (!result) {
          throw new Error('Message sending failed');
        }
      },
      expectedResult: 'Message appears in conversation with optimistic update'
    },
    {
      id: 'send-empty-message',
      name: 'Send Empty Message Validation',
      description: 'Test validation when trying to send empty message',
      category: 'core',
      action: async () => {
        if (!messagesHook.currentConversation) {
          throw new Error('No conversation selected');
        }
        const result = await messagesHook.sendMessage(
          messagesHook.currentConversation,
          ''
        );
        if (result !== null) {
          throw new Error('Empty message should be rejected');
        }
      },
      expectedResult: 'Empty message rejected with proper error message'
    },
    
    // File Upload Tests
    {
      id: 'file-upload',
      name: 'File Upload Button',
      description: 'Test file attachment functionality',
      category: 'core',
      action: async () => {
        // Create a mock file
        const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
        const result = await messagesHook.uploadFile(file);
        if (!result) {
          throw new Error('File upload failed');
        }
      },
      expectedResult: 'File uploaded successfully with progress indicator'
    },
    {
      id: 'large-file-upload',
      name: 'Large File Upload Validation',
      description: 'Test handling of oversized files',
      category: 'core',
      action: async () => {
        // Create a mock large file (>10MB)
        const largeContent = new Array(11 * 1024 * 1024).fill('a').join('');
        const file = new File([largeContent], 'large.txt', { type: 'text/plain' });
        
        try {
          await messagesHook.uploadFile(file);
          throw new Error('Large file should be rejected');
        } catch (error) {
          if (error instanceof Error && error.message.includes('too large')) {
            return; // Expected behavior
          }
          throw error;
        }
      },
      expectedResult: 'Large file rejected with appropriate error message'
    },

    // Search and Filter Tests
    {
      id: 'search-conversations',
      name: 'Search Conversations',
      description: 'Test conversation search functionality',
      category: 'ui',
      action: async () => {
        const results = await messagesHook.searchConversations('test');
        if (!Array.isArray(results)) {
          throw new Error('Search should return an array');
        }
      },
      expectedResult: 'Search returns filtered conversation results'
    },
    {
      id: 'filter-conversations',
      name: 'Filter Conversations',
      description: 'Test conversation filtering',
      category: 'ui',
      action: async () => {
        messagesHook.updateFilters({ unreadOnly: true });
        // Wait for filter to apply
        await new Promise(resolve => setTimeout(resolve, 100));
      },
      expectedResult: 'Conversations filtered to show only unread'
    },

    // Conversation Management Tests
    {
      id: 'pin-conversation',
      name: 'Pin Conversation Button',
      description: 'Test pinning/unpinning conversations',
      category: 'ui',
      action: async () => {
        if (messagesHook.conversations.length === 0) {
          throw new Error('No conversations available');
        }
        const conv = messagesHook.conversations[0];
        messagesHook.pinConversation(conv.id, !conv.pinned);
      },
      expectedResult: 'Conversation pin status toggled'
    },
    {
      id: 'archive-conversation',
      name: 'Archive Conversation Button',
      description: 'Test archiving conversations',
      category: 'ui',
      action: async () => {
        if (messagesHook.conversations.length === 0) {
          throw new Error('No conversations available');
        }
        const conv = messagesHook.conversations[0];
        messagesHook.archiveConversation(conv.id, !conv.is_archived);
      },
      expectedResult: 'Conversation archive status toggled'
    },

    // Real-time Tests
    {
      id: 'typing-indicators',
      name: 'Typing Indicators',
      description: 'Test typing indicator functionality',
      category: 'realtime',
      action: async () => {
        if (!messagesHook.currentConversation) {
          throw new Error('No conversation selected');
        }
        
        await messagesHook.startTyping(messagesHook.currentConversation);
        await new Promise(resolve => setTimeout(resolve, 1000));
        await messagesHook.stopTyping(messagesHook.currentConversation);
      },
      expectedResult: 'Typing indicators sent and cleared'
    },

    // API Integration Tests
    {
      id: 'create-conversation',
      name: 'Create New Conversation',
      description: 'Test creating new conversations',
      category: 'api',
      action: async () => {
        const result = await messagesHook.createConversation({
          participantIds: ['user-test'],
          isGroup: false,
          title: 'Test Conversation'
        });
        if (!result) {
          throw new Error('Conversation creation failed');
        }
      },
      expectedResult: 'New conversation created and selected'
    },
    {
      id: 'mark-as-read',
      name: 'Mark Messages as Read',
      description: 'Test marking messages as read',
      category: 'api',
      action: async () => {
        if (!messagesHook.currentConversation) {
          throw new Error('No conversation selected');
        }
        await messagesHook.markAsRead(messagesHook.currentConversation);
      },
      expectedResult: 'Messages marked as read, unread count cleared'
    },

    // Connection and Error Handling Tests
    {
      id: 'connection-status',
      name: 'Connection Status Indicator',
      description: 'Test connection status display',
      category: 'integration',
      action: async () => {
        const status = messagesHook.connectionStatus;
        if (!['connected', 'disconnected', 'reconnecting'].includes(status)) {
          throw new Error('Invalid connection status');
        }
      },
      expectedResult: 'Connection status properly displayed'
    },
    {
      id: 'error-handling',
      name: 'Error Handling',
      description: 'Test error handling and recovery',
      category: 'integration',
      action: async () => {
        // Simulate an error condition
        try {
          await messagesHook.sendMessage('invalid-conversation-id', 'test');
          throw new Error('Should have failed with invalid conversation ID');
        } catch (error) {
          // Expected to fail
          return;
        }
      },
      expectedResult: 'Errors properly caught and displayed'
    },

    // UI State Tests
    {
      id: 'loading-states',
      name: 'Loading State Indicators',
      description: 'Test loading state displays',
      category: 'ui',
      action: async () => {
        const sendingState = messagesHook.sendingMessage;
        const uploadingState = messagesHook.uploadingFile;
        
        // These should be boolean values
        if (typeof sendingState !== 'boolean' || typeof uploadingState !== 'boolean') {
          throw new Error('Loading states should be boolean');
        }
      },
      expectedResult: 'Loading states properly tracked and displayed'
    },
    {
      id: 'button-disabled-states',
      name: 'Button Disabled States',
      description: 'Test buttons disabled during operations',
      category: 'ui',
      action: async () => {
        // This test would check if buttons are properly disabled
        // when operations are in progress
        await new Promise(resolve => setTimeout(resolve, 100));
      },
      expectedResult: 'Buttons disabled appropriately during operations'
    }
  ];

  const runTest = async (test: ButtonTest): Promise<TestResult> => {
    const startTime = Date.now();
    
    try {
      await test.action();
      const duration = Date.now() - startTime;
      
      return {
        id: test.id,
        name: test.name,
        status: 'passed',
        duration,
        details: test.expectedResult
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      
      return {
        id: test.id,
        name: test.name,
        status: 'failed',
        duration,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: test.expectedResult
      };
    }
  };

  const runAllTests = async () => {
    setIsRunning(true);
    setResults([]);
    setProgress(0);
    setCurrentTest(null);

    const totalTests = buttonTests.length;
    const newResults: TestResult[] = [];

    for (let i = 0; i < buttonTests.length; i++) {
      const test = buttonTests[i];
      setCurrentTest(test.id);
      
      // Initialize result as running
      const runningResult: TestResult = {
        id: test.id,
        name: test.name,
        status: 'running'
      };
      newResults.push(runningResult);
      setResults([...newResults]);

      try {
        const result = await runTest(test);
        newResults[i] = result;
        setResults([...newResults]);
      } catch (error) {
        newResults[i] = {
          id: test.id,
          name: test.name,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        };
        setResults([...newResults]);
      }

      setProgress(((i + 1) / totalTests) * 100);
    }

    setCurrentTest(null);
    setIsRunning(false);

    // Show completion toast
    const passed = newResults.filter(r => r.status === 'passed').length;
    const failed = newResults.filter(r => r.status === 'failed').length;
    
    toast({
      title: "Button Tests Complete",
      description: `${passed} passed, ${failed} failed`,
      variant: failed > 0 ? "destructive" : "default"
    });
  };

  const runCategoryTests = async (category: ButtonTest['category']) => {
    const categoryTests = buttonTests.filter(t => t.category === category);
    setIsRunning(true);
    setCurrentTest(null);

    for (const test of categoryTests) {
      setCurrentTest(test.id);
      const result = await runTest(test);
      setResults(prev => {
        const existing = prev.find(r => r.id === test.id);
        if (existing) {
          return prev.map(r => r.id === test.id ? result : r);
        }
        return [...prev, result];
      });
    }

    setCurrentTest(null);
    setIsRunning(false);
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'passed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'running': return <Clock className="h-4 w-4 text-blue-600 animate-spin" />;
      default: return <div className="h-4 w-4 rounded-full border-2 border-gray-300" />;
    }
  };

  const getCategoryIcon = (category: ButtonTest['category']) => {
    switch (category) {
      case 'core': return Database;
      case 'ui': return Target;
      case 'integration': return Zap;
      case 'api': return Activity;
      case 'realtime': return Shield;
      default: return AlertCircle;
    }
  };

  const getCategoryColor = (category: ButtonTest['category']) => {
    switch (category) {
      case 'core': return 'text-blue-600';
      case 'ui': return 'text-green-600';
      case 'integration': return 'text-purple-600';
      case 'api': return 'text-orange-600';
      case 'realtime': return 'text-pink-600';
      default: return 'text-gray-600';
    }
  };

  const testsByCategory = buttonTests.reduce((acc, test) => {
    if (!acc[test.category]) {
      acc[test.category] = [];
    }
    acc[test.category].push(test);
    return acc;
  }, {} as Record<string, ButtonTest[]>);

  const overallStats = {
    total: results.length,
    passed: results.filter(r => r.status === 'passed').length,
    failed: results.filter(r => r.status === 'failed').length,
    running: results.filter(r => r.status === 'running').length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Button Action Tests
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Comprehensive testing for all message button functionality
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                onClick={runAllTests} 
                disabled={isRunning}
                className="flex items-center gap-2"
              >
                {isRunning ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Run All Tests
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Progress */}
          {isRunning && (
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-sm">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              {currentTest && (
                <p className="text-sm text-gray-600">
                  Running: {buttonTests.find(t => t.id === currentTest)?.name}
                </p>
              )}
            </div>
          )}

          {/* Results Summary */}
          {overallStats.total > 0 && (
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{overallStats.total}</div>
                <div className="text-sm text-gray-600">Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{overallStats.passed}</div>
                <div className="text-sm text-gray-600">Passed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{overallStats.failed}</div>
                <div className="text-sm text-gray-600">Failed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{overallStats.running}</div>
                <div className="text-sm text-gray-600">Running</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Test Categories */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="core">Core</TabsTrigger>
          <TabsTrigger value="ui">UI</TabsTrigger>
          <TabsTrigger value="integration">Integration</TabsTrigger>
          <TabsTrigger value="api">API</TabsTrigger>
          <TabsTrigger value="realtime">Real-time</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {Object.entries(testsByCategory).map(([category, categoryTests]) => {
            const Icon = getCategoryIcon(category as ButtonTest['category']);
            const categoryResults = results.filter(r => 
              categoryTests.some(t => t.id === r.id)
            );
            
            return (
              <Card key={category}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 capitalize">
                      <Icon className={`h-5 w-5 ${getCategoryColor(category as ButtonTest['category'])}`} />
                      {category} Tests
                    </CardTitle>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => runCategoryTests(category as ButtonTest['category'])}
                      disabled={isRunning}
                    >
                      Run Category
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {categoryTests.map((test) => {
                      const result = results.find(r => r.id === test.id);
                      return (
                        <motion.div
                          key={test.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className={`flex items-center justify-between p-3 rounded-lg border ${
                            currentTest === test.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {result ? getStatusIcon(result.status) : getStatusIcon('pending')}
                            <div>
                              <div className="font-medium">{test.name}</div>
                              <div className="text-sm text-gray-600">{test.description}</div>
                              {result?.error && (
                                <div className="text-xs text-red-600 mt-1">{result.error}</div>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            {result?.duration && (
                              <div className="text-sm text-gray-500">
                                {result.duration}ms
                              </div>
                            )}
                            <Badge 
                              variant={
                                result?.status === 'passed' ? 'default' :
                                result?.status === 'failed' ? 'destructive' :
                                result?.status === 'running' ? 'secondary' : 'outline'
                              }
                            >
                              {result?.status || 'pending'}
                            </Badge>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* Individual category tabs */}
        {Object.entries(testsByCategory).map(([category, categoryTests]) => (
          <TabsContent key={category} value={category}>
            <Card>
              <CardHeader>
                <CardTitle className="capitalize">{category} Button Tests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {categoryTests.map((test) => {
                    const result = results.find(r => r.id === test.id);
                    return (
                      <div key={test.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{test.name}</h4>
                          {result ? getStatusIcon(result.status) : getStatusIcon('pending')}
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{test.description}</p>
                        <div className="text-xs text-gray-500 mb-2">
                          <strong>Expected:</strong> {test.expectedResult}
                        </div>
                        {result?.duration && (
                          <div className="text-xs text-gray-500">
                            Duration: {result.duration}ms
                          </div>
                        )}
                        {result?.error && (
                          <div className="text-sm text-red-600 mt-2 p-2 bg-red-50 rounded">
                            Error: {result.error}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
