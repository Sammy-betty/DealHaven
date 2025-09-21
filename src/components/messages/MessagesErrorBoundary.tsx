// Enhanced Error Handling for Messages Page
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  AlertCircle,
  RefreshCw,
  Wifi,
  WifiOff,
  Server,
  MessageCircle,
  Home,
  Settings,
  HelpCircle,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react';

export interface MessageError {
  type: 'network' | 'server' | 'auth' | 'validation' | 'unknown';
  code?: string;
  message: string;
  details?: string;
  timestamp: Date;
  retryable: boolean;
}

export interface MessagesErrorBoundaryProps {
  error: MessageError | null;
  loading: boolean;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  onRetry: () => void;
  onRefresh: () => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  className?: string;
}

export function MessagesErrorBoundary({
  error,
  loading,
  connectionStatus,
  onRetry,
  onRefresh,
  onGoHome,
  onOpenSettings,
  className = ''
}: MessagesErrorBoundaryProps) {
  const [retryCount, setRetryCount] = useState(0);
  const [lastRetryTime, setLastRetryTime] = useState<Date | null>(null);

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    setLastRetryTime(new Date());
    onRetry();
  };

  const getErrorIcon = (type: MessageError['type']) => {
    switch (type) {
      case 'network': return WifiOff;
      case 'server': return Server;
      case 'auth': return AlertTriangle;
      case 'validation': return XCircle;
      default: return AlertCircle;
    }
  };

  const getErrorColor = (type: MessageError['type']) => {
    switch (type) {
      case 'network': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'server': return 'text-red-600 bg-red-50 border-red-200';
      case 'auth': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'validation': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getConnectionStatusInfo = () => {
    switch (connectionStatus) {
      case 'connected':
        return {
          icon: Wifi,
          color: 'text-green-600',
          label: 'Connected',
          description: 'Real-time messaging is active'
        };
      case 'reconnecting':
        return {
          icon: RefreshCw,
          color: 'text-yellow-600 animate-spin',
          label: 'Reconnecting',
          description: 'Attempting to restore connection'
        };
      case 'disconnected':
        return {
          icon: WifiOff,
          color: 'text-red-600',
          label: 'Disconnected',
          description: 'Real-time messaging is offline'
        };
    }
  };

  const getErrorSuggestions = (error: MessageError) => {
    switch (error.type) {
      case 'network':
        return [
          'Check your internet connection',
          'Verify the API server is running',
          'Try refreshing the page',
          'Contact your system administrator if the issue persists'
        ];
      case 'server':
        return [
          'The server may be temporarily unavailable',
          'Try again in a few moments',
          'Check server status with your administrator',
          'Consider working offline until service is restored'
        ];
      case 'auth':
        return [
          'Your session may have expired',
          'Try signing out and signing in again',
          'Check your permissions with your administrator',
          'Ensure you have access to the messages feature'
        ];
      case 'validation':
        return [
          'Check your input data',
          'Ensure all required fields are filled',
          'Try sending a simpler message first',
          'Contact support if the issue continues'
        ];
      default:
        return [
          'Try refreshing the page',
          'Check your internet connection',
          'Contact support if the problem continues'
        ];
    }
  };

  if (!error && connectionStatus === 'connected' && !loading) {
    return null; // No error to display
  }

  const connectionInfo = getConnectionStatusInfo();

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Connection Status Header */}
      <div className="flex items-center justify-between p-3 bg-white border rounded-lg">
        <div className="flex items-center gap-3">
          <connectionInfo.icon className={`h-5 w-5 ${connectionInfo.color}`} />
          <div>
            <span className="font-medium">{connectionInfo.label}</span>
            <p className="text-sm text-muted-foreground">{connectionInfo.description}</p>
          </div>
        </div>
        
        {connectionStatus !== 'connected' && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRetry}
            disabled={loading}
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Retry
          </Button>
        )}
      </div>

      {/* Error Display */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className={`${getErrorColor(error.type)}`}>
              <CardHeader>
                <div className="flex items-start gap-3">
                  {React.createElement(getErrorIcon(error.type), {
                    className: "h-6 w-6 mt-0.5"
                  })}
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {error.type === 'network' && 'Connection Problem'}
                      {error.type === 'server' && 'Server Error'}
                      {error.type === 'auth' && 'Authentication Issue'}
                      {error.type === 'validation' && 'Validation Error'}
                      {error.type === 'unknown' && 'Unexpected Error'}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {error.code || error.type.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {error.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Error Message */}
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>{error.message}</strong>
                      {error.details && (
                        <p className="mt-1 text-sm opacity-80">{error.details}</p>
                      )}
                    </AlertDescription>
                  </Alert>

                  {/* Retry Information */}
                  {retryCount > 0 && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>
                        Attempted {retryCount} time{retryCount > 1 ? 's' : ''}
                        {lastRetryTime && ` (last: ${lastRetryTime.toLocaleTimeString()})`}
                      </span>
                    </div>
                  )}

                  {/* Suggestions */}
                  <div>
                    <h4 className="font-medium mb-2">Suggested Solutions:</h4>
                    <ul className="space-y-1 text-sm">
                      {getErrorSuggestions(error).map((suggestion, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <CheckCircle className="h-3 w-3 mt-0.5 text-green-600" />
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {error.retryable && (
                      <Button 
                        onClick={handleRetry} 
                        disabled={loading}
                        className="flex items-center gap-2"
                      >
                        {loading ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                        Try Again
                      </Button>
                    )}
                    
                    <Button 
                      variant="outline" 
                      onClick={onRefresh}
                      className="flex items-center gap-2"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Refresh Messages
                    </Button>

                    <Button 
                      variant="outline" 
                      onClick={onGoHome}
                      className="flex items-center gap-2"
                    >
                      <Home className="h-4 w-4" />
                      Go to Dashboard
                    </Button>

                    {error.type === 'auth' && (
                      <Button 
                        variant="outline" 
                        onClick={onOpenSettings}
                        className="flex items-center gap-2"
                      >
                        <Settings className="h-4 w-4" />
                        Settings
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading State */}
      <AnimatePresence>
        {loading && !error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center p-8"
          >
            <div className="text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
              <h3 className="font-medium mb-2">Loading Messages</h3>
              <p className="text-sm text-muted-foreground">
                {connectionStatus === 'reconnecting' 
                  ? 'Reconnecting to server...' 
                  : 'Fetching your conversations...'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Offline Mode Notice */}
      {connectionStatus === 'disconnected' && !error && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <WifiOff className="h-5 w-5 text-yellow-600" />
              <div>
                <h4 className="font-medium text-yellow-800">Working Offline</h4>
                <p className="text-sm text-yellow-700">
                  You can view cached messages, but real-time features are unavailable.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleRetry}>
                Reconnect
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Hook for managing message errors
export function useMessageErrors() {
  const [error, setError] = useState<MessageError | null>(null);

  const createError = (
    type: MessageError['type'],
    message: string,
    details?: string,
    code?: string
  ): MessageError => ({
    type,
    message,
    details,
    code,
    timestamp: new Date(),
    retryable: type === 'network' || type === 'server'
  });

  const handleApiError = (apiError: string, statusCode?: number) => {
    let errorType: MessageError['type'] = 'unknown';
    let retryable = true;

    if (apiError.includes('Unable to connect') || apiError.includes('Network')) {
      errorType = 'network';
    } else if (statusCode && statusCode >= 500) {
      errorType = 'server';
    } else if (statusCode === 401 || statusCode === 403) {
      errorType = 'auth';
      retryable = false;
    } else if (statusCode && statusCode >= 400 && statusCode < 500) {
      errorType = 'validation';
      retryable = false;
    }

    setError({
      type: errorType,
      message: apiError,
      code: statusCode?.toString(),
      timestamp: new Date(),
      retryable
    });
  };

  const clearError = () => setError(null);

  return {
    error,
    setError,
    createError,
    handleApiError,
    clearError
  };
}
