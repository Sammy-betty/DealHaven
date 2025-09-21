// Comprehensive Error Handling and Loading States for Messages
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  AlertCircle, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  MessageCircle,
  Upload,
  Download,
  Send,
  AlertTriangle,
  Info,
  Shield,
  Activity
} from 'lucide-react';

// Error types and severity levels
export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';
export type ErrorCategory = 'network' | 'auth' | 'validation' | 'server' | 'client' | 'permission';

export interface MessageError {
  id: string;
  type: ErrorCategory;
  severity: ErrorSeverity;
  message: string;
  details?: string;
  timestamp: Date;
  retry?: () => Promise<void>;
  dismiss?: () => void;
  action?: {
    label: string;
    handler: () => void;
  };
}

export interface LoadingState {
  id: string;
  type: 'sending' | 'uploading' | 'loading' | 'connecting' | 'processing';
  message: string;
  progress?: number;
  cancelable?: boolean;
  onCancel?: () => void;
}

interface MessageErrorHandlingProps {
  errors: MessageError[];
  loadingStates: LoadingState[];
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  onDismissError: (errorId: string) => void;
  onRetryError: (errorId: string) => void;
  onClearAllErrors: () => void;
}

export function MessageErrorHandling({
  errors,
  loadingStates,
  connectionStatus,
  onDismissError,
  onRetryError,
  onClearAllErrors
}: MessageErrorHandlingProps) {
  const { toast } = useToast();

  // Auto-dismiss low severity errors after 5 seconds
  useEffect(() => {
    errors.forEach(error => {
      if (error.severity === 'low' && !error.dismiss) {
        const timer = setTimeout(() => {
          onDismissError(error.id);
        }, 5000);
        
        return () => clearTimeout(timer);
      }
    });
  }, [errors, onDismissError]);

  const getSeverityColor = (severity: ErrorSeverity) => {
    switch (severity) {
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getSeverityIcon = (severity: ErrorSeverity) => {
    switch (severity) {
      case 'low': return Info;
      case 'medium': return AlertTriangle;
      case 'high': return AlertCircle;
      case 'critical': return XCircle;
      default: return AlertCircle;
    }
  };

  const getTypeIcon = (type: ErrorCategory) => {
    switch (type) {
      case 'network': return WifiOff;
      case 'auth': return Shield;
      case 'validation': return AlertTriangle;
      case 'server': return Activity;
      case 'client': return AlertCircle;
      case 'permission': return Shield;
      default: return AlertCircle;
    }
  };

  const getLoadingIcon = (type: LoadingState['type']) => {
    switch (type) {
      case 'sending': return Send;
      case 'uploading': return Upload;
      case 'loading': return Download;
      case 'connecting': return Wifi;
      case 'processing': return Zap;
      default: return Loader2;
    }
  };

  const criticalErrors = errors.filter(e => e.severity === 'critical');
  const highErrors = errors.filter(e => e.severity === 'high');
  const otherErrors = errors.filter(e => !['critical', 'high'].includes(e.severity));

  return (
    <div className="space-y-4">
      {/* Connection Status */}
      <AnimatePresence>
        {connectionStatus !== 'connected' && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-50"
          >
            <Card className={`${
              connectionStatus === 'reconnecting' 
                ? 'border-yellow-200 bg-yellow-50' 
                : 'border-red-200 bg-red-50'
            }`}>
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  {connectionStatus === 'reconnecting' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-yellow-600" />
                  ) : (
                    <WifiOff className="h-4 w-4 text-red-600" />
                  )}
                  <span className={`text-sm font-medium ${
                    connectionStatus === 'reconnecting' ? 'text-yellow-700' : 'text-red-700'
                  }`}>
                    {connectionStatus === 'reconnecting' ? 'Reconnecting...' : 'Disconnected'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Critical Errors */}
      <AnimatePresence>
        {criticalErrors.map((error) => {
          const SeverityIcon = getSeverityIcon(error.severity);
          const TypeIcon = getTypeIcon(error.type);
          
          return (
            <motion.div
              key={error.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            >
              <Card className="w-full max-w-md border-red-200 bg-red-50">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-full bg-red-100">
                      <SeverityIcon className="h-6 w-6 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-red-900">Critical Error</h3>
                        <Badge variant="destructive" className="text-xs">
                          {error.type.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-red-800 mb-3">{error.message}</p>
                      {error.details && (
                        <p className="text-xs text-red-700 mb-4 p-2 bg-red-100 rounded">
                          {error.details}
                        </p>
                      )}
                      <div className="flex gap-2">
                        {error.retry && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onRetryError(error.id)}
                            className="text-red-700 border-red-300 hover:bg-red-100"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Retry
                          </Button>
                        )}
                        {error.action && (
                          <Button
                            size="sm"
                            onClick={error.action.handler}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            {error.action.label}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onDismissError(error.id)}
                          className="text-red-700 hover:bg-red-100"
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* High Priority Errors */}
      <AnimatePresence>
        {highErrors.map((error) => {
          const SeverityIcon = getSeverityIcon(error.severity);
          const TypeIcon = getTypeIcon(error.type);
          
          return (
            <motion.div
              key={error.id}
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="fixed top-4 right-4 z-40"
            >
              <Card className={`w-80 border-orange-200 bg-orange-50`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="p-1 rounded bg-orange-100">
                      <SeverityIcon className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-orange-900">
                          {error.type.charAt(0).toUpperCase() + error.type.slice(1)} Error
                        </h4>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0"
                          onClick={() => onDismissError(error.id)}
                        >
                          <XCircle className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-sm text-orange-800 mb-3">{error.message}</p>
                      {error.retry && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onRetryError(error.id)}
                          className="w-full text-orange-700 border-orange-300 hover:bg-orange-100"
                        >
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Retry
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Other Errors (Medium/Low) */}
      <AnimatePresence>
        {otherErrors.map((error, index) => {
          const SeverityIcon = getSeverityIcon(error.severity);
          
          return (
            <motion.div
              key={error.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.1 }}
              className={`fixed bottom-4 right-4 z-30`}
              style={{ bottom: `${1 + index * 5}rem` }}
            >
              <Alert className={`w-80 ${getSeverityColor(error.severity)}`}>
                <SeverityIcon className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between">
                  <div className="flex-1">
                    <span className="font-medium">{error.message}</span>
                    {error.details && (
                      <p className="text-xs mt-1 opacity-75">{error.details}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    {error.retry && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0"
                        onClick={() => onRetryError(error.id)}
                      >
                        <RefreshCw className="h-3 w-3" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0"
                      onClick={() => onDismissError(error.id)}
                    >
                      <XCircle className="h-3 w-3" />
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Loading States */}
      <AnimatePresence>
        {loadingStates.map((loading, index) => {
          const LoadingIcon = getLoadingIcon(loading.type);
          
          return (
            <motion.div
              key={loading.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed bottom-4 left-4 z-30"
              style={{ bottom: `${1 + index * 5}rem` }}
            >
              <Card className="w-64 bg-blue-50 border-blue-200">
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <LoadingIcon className="h-4 w-4 text-blue-600 animate-pulse" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-900">{loading.message}</p>
                      {typeof loading.progress === 'number' && (
                        <div className="mt-2">
                          <Progress value={loading.progress} className="h-1" />
                          <span className="text-xs text-blue-700">{loading.progress}%</span>
                        </div>
                      )}
                    </div>
                    {loading.cancelable && loading.onCancel && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0"
                        onClick={loading.onCancel}
                      >
                        <XCircle className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Error Summary (when multiple errors) */}
      {errors.length > 3 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed top-4 left-4 z-30"
        >
          <Card className="bg-gray-50 border-gray-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-4 w-4 text-gray-600" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {errors.length} active errors
                  </p>
                  <div className="flex gap-1 mt-1">
                    {criticalErrors.length > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {criticalErrors.length} critical
                      </Badge>
                    )}
                    {highErrors.length > 0 && (
                      <Badge className="text-xs bg-orange-100 text-orange-700">
                        {highErrors.length} high
                      </Badge>
                    )}
                    {otherErrors.length > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {otherErrors.length} other
                      </Badge>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onClearAllErrors}
                  className="ml-auto"
                >
                  Clear All
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

// Hook for managing error states
export function useMessageErrors() {
  const [errors, setErrors] = useState<MessageError[]>([]);
  const [loadingStates, setLoadingStates] = useState<LoadingState[]>([]);
  const { toast } = useToast();

  const addError = (error: Omit<MessageError, 'id' | 'timestamp'>) => {
    const newError: MessageError = {
      ...error,
      id: `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date()
    };

    setErrors(prev => [...prev, newError]);

    // Show toast for high/critical errors
    if (['high', 'critical'].includes(error.severity)) {
      toast({
        title: `${error.type.charAt(0).toUpperCase() + error.type.slice(1)} Error`,
        description: error.message,
        variant: "destructive",
      });
    }

    return newError.id;
  };

  const dismissError = (errorId: string) => {
    setErrors(prev => prev.filter(e => e.id !== errorId));
  };

  const retryError = async (errorId: string) => {
    const error = errors.find(e => e.id === errorId);
    if (error?.retry) {
      try {
        await error.retry();
        dismissError(errorId);
        toast({
          title: "Success",
          description: "Operation completed successfully",
        });
      } catch (retryError) {
        console.error('Retry failed:', retryError);
        toast({
          title: "Retry failed",
          description: "The operation could not be completed",
          variant: "destructive",
        });
      }
    }
  };

  const clearAllErrors = () => {
    setErrors([]);
  };

  const addLoading = (loading: Omit<LoadingState, 'id'>) => {
    const newLoading: LoadingState = {
      ...loading,
      id: `loading-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };

    setLoadingStates(prev => [...prev, newLoading]);
    return newLoading.id;
  };

  const updateLoading = (loadingId: string, updates: Partial<LoadingState>) => {
    setLoadingStates(prev => prev.map(loading =>
      loading.id === loadingId ? { ...loading, ...updates } : loading
    ));
  };

  const removeLoading = (loadingId: string) => {
    setLoadingStates(prev => prev.filter(l => l.id !== loadingId));
  };

  return {
    errors,
    loadingStates,
    addError,
    dismissError,
    retryError,
    clearAllErrors,
    addLoading,
    updateLoading,
    removeLoading
  };
}
