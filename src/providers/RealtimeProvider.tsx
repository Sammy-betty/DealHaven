// Real-time data provider component
import React, { useEffect, ReactNode } from 'react';
import { useRealtimeStore } from '@/store/realtimeStore';

interface RealtimeProviderProps {
  children: ReactNode;
}

export const RealtimeProvider: React.FC<RealtimeProviderProps> = ({ children }) => {
  const { initializeSubscriptions, cleanup } = useRealtimeStore();

  useEffect(() => {
    // Initialize real-time subscriptions
    initializeSubscriptions();

    // Cleanup on unmount
    return () => {
      cleanup();
    };
  }, [initializeSubscriptions, cleanup]);

  return <>{children}</>;
};

// Connection status indicator component
export const ConnectionStatusIndicator: React.FC = () => {
  const isConnected = useRealtimeStore((state) => state.data.isConnected);
  const isLoading = useRealtimeStore((state) => state.data.isLoading);
  const lastUpdated = useRealtimeStore((state) => state.data.lastUpdated);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
        Loading...
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
      {isConnected ? 'Live' : 'Disconnected'}
      {lastUpdated && (
        <span className="text-xs">
          • Updated {new Date(lastUpdated).toLocaleTimeString()}
        </span>
      )}
    </div>
  );
};
