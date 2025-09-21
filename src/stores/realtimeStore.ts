import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// Global real-time event types
export type RealTimeEvent = 
  | { type: 'property_created'; data: { id: string; title: string; agent: string; price: number } }
  | { type: 'property_updated'; data: { id: string; field: string; oldValue: any; newValue: any } }
  | { type: 'property_viewed'; data: { id: string; viewer: string; timestamp: string } }
  | { type: 'deal_status_changed'; data: { id: string; oldStatus: string; newStatus: string; agent: string } }
  | { type: 'deal_value_updated'; data: { id: string; oldValue: number; newValue: number; agent: string } }
  | { type: 'client_activity'; data: { clientId: string; activity: string; details: string; timestamp: string } }
  | { type: 'client_created'; data: { id: string; name: string; type: string; agent: string } }
  | { type: 'appointment_scheduled'; data: { id: string; title: string; client: string; date: string; agent: string } }
  | { type: 'appointment_updated'; data: { id: string; field: string; oldValue: any; newValue: any } }
  | { type: 'message_sent'; data: { id: string; from: string; to: string; preview: string; timestamp: string } }
  | { type: 'message_read'; data: { id: string; reader: string; timestamp: string } }
  | { type: 'document_uploaded'; data: { id: string; name: string; uploader: string; size: number; type: string } }
  | { type: 'document_signed'; data: { id: string; signer: string; timestamp: string } }
  | { type: 'team_member_active'; data: { id: string; name: string; status: 'online' | 'away' | 'busy' | 'offline' } }
  | { type: 'notification_created'; data: { id: string; title: string; category: string; priority: string } }
  | { type: 'user_typing'; data: { module: string; recordId: string; user: string; field: string } }
  | { type: 'user_viewing'; data: { module: string; recordId: string; user: string; timestamp: string } };

export interface ActiveUser {
  id: string;
  name: string;
  avatar?: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  currentModule?: string;
  currentRecord?: string;
  lastActivity: string;
}

export interface LiveActivity {
  id: string;
  event: RealTimeEvent;
  timestamp: string;
  userId: string;
  userName: string;
  module: string;
}

export interface RealtimeState {
  // Connection status
  isConnected: boolean;
  connectionId: string | null;
  lastPing: string | null;
  
  // Active users and presence
  activeUsers: ActiveUser[];
  currentUser: ActiveUser | null;
  
  // Live activity feed
  activities: LiveActivity[];
  unreadActivities: number;
  
  // Real-time events
  events: RealTimeEvent[];
  eventSubscriptions: Map<string, (event: RealTimeEvent) => void>;
  
  // Module-specific live data
  liveData: {
    properties: {
      viewerCounts: Record<string, number>;
      recentViews: Record<string, { user: string; timestamp: string }[]>;
      activeEditors: Record<string, string[]>;
    };
    deals: {
      recentUpdates: Record<string, { field: string; user: string; timestamp: string }[]>;
      activeNegotiations: string[];
      stageChanges: { dealId: string; from: string; to: string; timestamp: string }[];
    };
    clients: {
      recentActivity: Record<string, { activity: string; timestamp: string; user: string }[]>;
      engagementScores: Record<string, number>;
      lastContact: Record<string, string>;
    };
    calendar: {
      upcomingReminders: { id: string; title: string; time: string; participants: string[] }[];
      conflictAlerts: { id: string; conflicts: string[]; severity: 'low' | 'medium' | 'high' }[];
      liveUpdates: { id: string; field: string; user: string; timestamp: string }[];
    };
    messages: {
      typingIndicators: Record<string, { user: string; timestamp: string }[]>;
      unreadCounts: Record<string, number>;
      onlineStatus: Record<string, boolean>;
    };
    documents: {
      activeCollaborators: Record<string, { user: string; section: string; timestamp: string }[]>;
      signatureRequests: { id: string; document: string; requester: string; deadline: string }[];
      recentChanges: { id: string; change: string; user: string; timestamp: string }[];
    };
  };
  
  // Performance metrics
  metrics: {
    averageLatency: number;
    eventRate: number;
    errorRate: number;
    lastPerformanceCheck: string;
  };
}

export interface RealtimeActions {
  // Connection management
  connect: (userId: string) => void;
  disconnect: () => void;
  updateConnectionStatus: (isConnected: boolean) => void;
  
  // User presence
  updateUserStatus: (userId: string, status: ActiveUser['status']) => void;
  setCurrentModule: (module: string, recordId?: string) => void;
  addActiveUser: (user: ActiveUser) => void;
  removeActiveUser: (userId: string) => void;
  
  // Event system
  emitEvent: (event: RealTimeEvent) => void;
  subscribeToEvents: (pattern: string, callback: (event: RealTimeEvent) => void) => () => void;
  
  // Activity management
  addActivity: (event: RealTimeEvent, module: string) => void;
  markActivitiesAsRead: () => void;
  clearOldActivities: () => void;
  
  // Module-specific actions
  updatePropertyViewers: (propertyId: string, viewer: string) => void;
  addDealUpdate: (dealId: string, field: string, user: string) => void;
  trackClientActivity: (clientId: string, activity: string, user: string) => void;
  setTypingIndicator: (conversationId: string, user: string) => void;
  clearTypingIndicator: (conversationId: string, user: string) => void;
  addDocumentCollaborator: (documentId: string, user: string, section: string) => void;
  
  // Performance tracking
  updateMetrics: (metrics: Partial<RealtimeState['metrics']>) => void;
  measureLatency: () => Promise<number>;
}

export const useRealtimeStore = create<RealtimeState & RealtimeActions>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    isConnected: false,
    connectionId: null,
    lastPing: null,
    activeUsers: [],
    currentUser: null,
    activities: [],
    unreadActivities: 0,
    events: [],
    eventSubscriptions: new Map(),
    liveData: {
      properties: {
        viewerCounts: {},
        recentViews: {},
        activeEditors: {},
      },
      deals: {
        recentUpdates: {},
        activeNegotiations: [],
        stageChanges: [],
      },
      clients: {
        recentActivity: {},
        engagementScores: {},
        lastContact: {},
      },
      calendar: {
        upcomingReminders: [],
        conflictAlerts: [],
        liveUpdates: [],
      },
      messages: {
        typingIndicators: {},
        unreadCounts: {},
        onlineStatus: {},
      },
      documents: {
        activeCollaborators: {},
        signatureRequests: [],
        recentChanges: [],
      },
    },
    metrics: {
      averageLatency: 0,
      eventRate: 0,
      errorRate: 0,
      lastPerformanceCheck: new Date().toISOString(),
    },

    // Connection management
    connect: (userId: string) => {
      const connectionId = `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      set({
        isConnected: true,
        connectionId,
        lastPing: new Date().toISOString(),
        currentUser: {
          id: userId,
          name: 'Current User', // In real app, fetch from auth
          status: 'online',
          lastActivity: new Date().toISOString(),
        },
      });

      // Simulate periodic connection health checks
      const pingInterval = setInterval(() => {
        const state = get();
        if (state.isConnected) {
          set({ lastPing: new Date().toISOString() });
        } else {
          clearInterval(pingInterval);
        }
      }, 30000); // Ping every 30 seconds
    },

    disconnect: () => {
      set({
        isConnected: false,
        connectionId: null,
        activeUsers: [],
        currentUser: null,
      });
    },

    updateConnectionStatus: (isConnected: boolean) => {
      set({ isConnected });
    },

    // User presence
    updateUserStatus: (userId: string, status: ActiveUser['status']) => {
      set((state) => ({
        activeUsers: state.activeUsers.map(user =>
          user.id === userId
            ? { ...user, status, lastActivity: new Date().toISOString() }
            : user
        ),
        currentUser: state.currentUser?.id === userId
          ? { ...state.currentUser, status, lastActivity: new Date().toISOString() }
          : state.currentUser,
      }));
    },

    setCurrentModule: (module: string, recordId?: string) => {
      set((state) => ({
        currentUser: state.currentUser
          ? { ...state.currentUser, currentModule: module, currentRecord: recordId }
          : null,
      }));

      // Emit user viewing event
      if (recordId) {
        get().emitEvent({
          type: 'user_viewing',
          data: {
            module,
            recordId,
            user: get().currentUser?.name || 'Unknown',
            timestamp: new Date().toISOString(),
          },
        });
      }
    },

    addActiveUser: (user: ActiveUser) => {
      set((state) => ({
        activeUsers: state.activeUsers.some(u => u.id === user.id)
          ? state.activeUsers.map(u => u.id === user.id ? user : u)
          : [...state.activeUsers, user],
      }));
    },

    removeActiveUser: (userId: string) => {
      set((state) => ({
        activeUsers: state.activeUsers.filter(user => user.id !== userId),
      }));
    },

    // Event system
    emitEvent: (event: RealTimeEvent) => {
      const state = get();
      
      // Add to events list
      set({
        events: [event, ...state.events].slice(0, 1000), // Keep last 1000 events
      });

      // Notify subscribers
      state.eventSubscriptions.forEach((callback) => {
        try {
          callback(event);
        } catch (error) {
          console.error('Error in event callback:', error);
        }
      });

      // Update metrics
      get().updateMetrics({
        eventRate: state.metrics.eventRate + 1,
      });
    },

    subscribeToEvents: (pattern: string, callback: (event: RealTimeEvent) => void) => {
      const subscriptionId = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      set((state) => {
        const newSubscriptions = new Map(state.eventSubscriptions);
        newSubscriptions.set(subscriptionId, callback);
        return { eventSubscriptions: newSubscriptions };
      });

      // Return unsubscribe function
      return () => {
        set((state) => {
          const newSubscriptions = new Map(state.eventSubscriptions);
          newSubscriptions.delete(subscriptionId);
          return { eventSubscriptions: newSubscriptions };
        });
      };
    },

    // Activity management
    addActivity: (event: RealTimeEvent, module: string) => {
      const activity: LiveActivity = {
        id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        event,
        timestamp: new Date().toISOString(),
        userId: get().currentUser?.id || 'unknown',
        userName: get().currentUser?.name || 'Unknown User',
        module,
      };

      set((state) => ({
        activities: [activity, ...state.activities].slice(0, 500), // Keep last 500 activities
        unreadActivities: state.unreadActivities + 1,
      }));
    },

    markActivitiesAsRead: () => {
      set({ unreadActivities: 0 });
    },

    clearOldActivities: () => {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      set((state) => ({
        activities: state.activities.filter(
          activity => new Date(activity.timestamp) > twentyFourHoursAgo
        ),
      }));
    },

    // Module-specific actions
    updatePropertyViewers: (propertyId: string, viewer: string) => {
      set((state) => {
        const newViewerCounts = { ...state.liveData.properties.viewerCounts };
        const newRecentViews = { ...state.liveData.properties.recentViews };
        
        newViewerCounts[propertyId] = (newViewerCounts[propertyId] || 0) + 1;
        
        if (!newRecentViews[propertyId]) {
          newRecentViews[propertyId] = [];
        }
        newRecentViews[propertyId] = [
          { user: viewer, timestamp: new Date().toISOString() },
          ...newRecentViews[propertyId].slice(0, 9) // Keep last 10 views
        ];

        return {
          liveData: {
            ...state.liveData,
            properties: {
              ...state.liveData.properties,
              viewerCounts: newViewerCounts,
              recentViews: newRecentViews,
            },
          },
        };
      });
    },

    addDealUpdate: (dealId: string, field: string, user: string) => {
      set((state) => {
        const newRecentUpdates = { ...state.liveData.deals.recentUpdates };
        
        if (!newRecentUpdates[dealId]) {
          newRecentUpdates[dealId] = [];
        }
        newRecentUpdates[dealId] = [
          { field, user, timestamp: new Date().toISOString() },
          ...newRecentUpdates[dealId].slice(0, 4) // Keep last 5 updates
        ];

        return {
          liveData: {
            ...state.liveData,
            deals: {
              ...state.liveData.deals,
              recentUpdates: newRecentUpdates,
            },
          },
        };
      });
    },

    trackClientActivity: (clientId: string, activity: string, user: string) => {
      set((state) => {
        const newRecentActivity = { ...state.liveData.clients.recentActivity };
        const newLastContact = { ...state.liveData.clients.lastContact };
        
        if (!newRecentActivity[clientId]) {
          newRecentActivity[clientId] = [];
        }
        newRecentActivity[clientId] = [
          { activity, user, timestamp: new Date().toISOString() },
          ...newRecentActivity[clientId].slice(0, 9) // Keep last 10 activities
        ];
        
        newLastContact[clientId] = new Date().toISOString();

        return {
          liveData: {
            ...state.liveData,
            clients: {
              ...state.liveData.clients,
              recentActivity: newRecentActivity,
              lastContact: newLastContact,
            },
          },
        };
      });
    },

    setTypingIndicator: (conversationId: string, user: string) => {
      set((state) => {
        const newTypingIndicators = { ...state.liveData.messages.typingIndicators };
        
        if (!newTypingIndicators[conversationId]) {
          newTypingIndicators[conversationId] = [];
        }
        
        // Remove existing indicator for this user
        newTypingIndicators[conversationId] = newTypingIndicators[conversationId]
          .filter(indicator => indicator.user !== user);
        
        // Add new indicator
        newTypingIndicators[conversationId].push({
          user,
          timestamp: new Date().toISOString(),
        });

        return {
          liveData: {
            ...state.liveData,
            messages: {
              ...state.liveData.messages,
              typingIndicators: newTypingIndicators,
            },
          },
        };
      });

      // Auto-clear typing indicator after 3 seconds
      setTimeout(() => {
        get().clearTypingIndicator(conversationId, user);
      }, 3000);
    },

    clearTypingIndicator: (conversationId: string, user: string) => {
      set((state) => {
        const newTypingIndicators = { ...state.liveData.messages.typingIndicators };
        
        if (newTypingIndicators[conversationId]) {
          newTypingIndicators[conversationId] = newTypingIndicators[conversationId]
            .filter(indicator => indicator.user !== user);
          
          if (newTypingIndicators[conversationId].length === 0) {
            delete newTypingIndicators[conversationId];
          }
        }

        return {
          liveData: {
            ...state.liveData,
            messages: {
              ...state.liveData.messages,
              typingIndicators: newTypingIndicators,
            },
          },
        };
      });
    },

    addDocumentCollaborator: (documentId: string, user: string, section: string) => {
      set((state) => {
        const newActiveCollaborators = { ...state.liveData.documents.activeCollaborators };
        
        if (!newActiveCollaborators[documentId]) {
          newActiveCollaborators[documentId] = [];
        }
        
        // Remove existing collaborator entry for this user
        newActiveCollaborators[documentId] = newActiveCollaborators[documentId]
          .filter(collab => collab.user !== user);
        
        // Add new collaborator entry
        newActiveCollaborators[documentId].push({
          user,
          section,
          timestamp: new Date().toISOString(),
        });

        return {
          liveData: {
            ...state.liveData,
            documents: {
              ...state.liveData.documents,
              activeCollaborators: newActiveCollaborators,
            },
          },
        };
      });

      // Auto-remove collaborator after 5 minutes of inactivity
      setTimeout(() => {
        set((state) => {
          const newActiveCollaborators = { ...state.liveData.documents.activeCollaborators };
          
          if (newActiveCollaborators[documentId]) {
            newActiveCollaborators[documentId] = newActiveCollaborators[documentId]
              .filter(collab => collab.user !== user);
            
            if (newActiveCollaborators[documentId].length === 0) {
              delete newActiveCollaborators[documentId];
            }
          }

          return {
            liveData: {
              ...state.liveData,
              documents: {
                ...state.liveData.documents,
                activeCollaborators: newActiveCollaborators,
              },
            },
          };
        });
      }, 5 * 60 * 1000); // 5 minutes
    },

    // Performance tracking
    updateMetrics: (metrics: Partial<RealtimeState['metrics']>) => {
      set((state) => ({
        metrics: {
          ...state.metrics,
          ...metrics,
          lastPerformanceCheck: new Date().toISOString(),
        },
      }));
    },

    measureLatency: async () => {
      const start = performance.now();
      
      // Simulate network round trip
      await new Promise(resolve => setTimeout(resolve, Math.random() * 50 + 10));
      
      const latency = performance.now() - start;
      
      get().updateMetrics({
        averageLatency: (get().metrics.averageLatency + latency) / 2,
      });
      
      return latency;
    },
  }))
);

// Utility hooks for specific modules
export const usePropertyRealtimeData = (propertyId?: string) => {
  const { liveData, updatePropertyViewers, emitEvent } = useRealtimeStore();
  
  const trackView = (viewer: string) => {
    if (propertyId) {
      updatePropertyViewers(propertyId, viewer);
      emitEvent({
        type: 'property_viewed',
        data: { id: propertyId, viewer, timestamp: new Date().toISOString() },
      });
    }
  };

  return {
    viewerCount: propertyId ? liveData.properties.viewerCounts[propertyId] || 0 : 0,
    recentViews: propertyId ? liveData.properties.recentViews[propertyId] || [] : [],
    activeEditors: propertyId ? liveData.properties.activeEditors[propertyId] || [] : [],
    trackView,
  };
};

export const useDealRealtimeData = (dealId?: string) => {
  const { liveData, addDealUpdate, emitEvent } = useRealtimeStore();
  
  const trackUpdate = (field: string, user: string, oldValue: any, newValue: any) => {
    if (dealId) {
      addDealUpdate(dealId, field, user);
      emitEvent({
        type: 'deal_value_updated',
        data: { id: dealId, oldValue, newValue, agent: user },
      });
    }
  };

  return {
    recentUpdates: dealId ? liveData.deals.recentUpdates[dealId] || [] : [],
    isActiveNegotiation: dealId ? liveData.deals.activeNegotiations.includes(dealId) : false,
    stageChanges: liveData.deals.stageChanges.filter(change => change.dealId === dealId),
    trackUpdate,
  };
};

export const useClientRealtimeData = (clientId?: string) => {
  const { liveData, trackClientActivity, emitEvent } = useRealtimeStore();
  
  const trackActivity = (activity: string, user: string) => {
    if (clientId) {
      trackClientActivity(clientId, activity, user);
      emitEvent({
        type: 'client_activity',
        data: { clientId, activity, details: activity, timestamp: new Date().toISOString() },
      });
    }
  };

  return {
    recentActivity: clientId ? liveData.clients.recentActivity[clientId] || [] : [],
    engagementScore: clientId ? liveData.clients.engagementScores[clientId] || 0 : 0,
    lastContact: clientId ? liveData.clients.lastContact[clientId] : null,
    trackActivity,
  };
};

// Initialize real-time store on app start
if (typeof window !== 'undefined') {
  // Simulate connecting on app load
  useRealtimeStore.getState().connect('current-user-id');
  
  // Clean up old activities periodically
  setInterval(() => {
    useRealtimeStore.getState().clearOldActivities();
  }, 60 * 60 * 1000); // Every hour
}
