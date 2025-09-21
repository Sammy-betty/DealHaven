// Centralized real-time data store using Zustand with performance optimizations
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { supabase } from '@/integrations/supabase/client';
import { UpdateBatcher } from '@/lib/performance/optimizations';
import { debounce, throttle } from 'lodash-es';

// Real-time data types
export interface DashboardStats {
  totalClients: number;
  activeDeals: number;
  todayLeads: number;
  monthlyRevenue: number;
  conversionRate: number;
  averageDealValue: number;
  todayPerformance: {
    calls: number;
    meetings: number;
    emails: number;
  };
  overallPerformance: {
    totalCalls: number;
    totalMeetings: number;
    totalEmails: number;
  };
}

export interface RealtimeData {
  dashboard: DashboardStats;
  leads: any[];
  clients: any[];
  deals: any[];
  properties: any[];
  tasks: any[];
  messages: any[];
  notifications: any[];
  team: any[];
  lastUpdated: string;
  isConnected: boolean;
  isLoading: boolean;
}

// Store interface
interface RealtimeStore {
  data: RealtimeData;
  hoveredStates: Record<string, any>;
  updateBatcher: UpdateBatcher | null;
  setData: (data: Partial<RealtimeData>) => void;
  setDataOptimized: (data: Partial<RealtimeData>) => void;
  setHoveredState: (key: string, value: any) => void;
  clearHoveredState: (key: string) => void;
  initializeSubscriptions: () => void;
  cleanup: () => void;
  resetPerformanceCounters: () => void;
  getMemoryUsage: () => number;
}

// Default data
const defaultData: RealtimeData = {
  dashboard: {
    totalClients: 0,
    activeDeals: 0,
    todayLeads: 0,
    monthlyRevenue: 0,
    conversionRate: 0,
    averageDealValue: 0,
    todayPerformance: {
      calls: 0,
      meetings: 0,
      emails: 0,
    },
    overallPerformance: {
      totalCalls: 0,
      totalMeetings: 0,
      totalEmails: 0,
    },
  },
  leads: [],
  clients: [],
  deals: [],
  properties: [],
  tasks: [],
  messages: [],
  notifications: [],
  team: [],
  lastUpdated: new Date().toISOString(),
  isConnected: false,
  isLoading: true,
};

// Performance counters
let updateCounter = 0;
let lastUpdateTime = Date.now();

// Create optimized data update function
const createOptimizedUpdate = (set: any, get: any) => {
  const updateBatcher = new UpdateBatcher((updates) => {
    const combinedUpdates: Partial<RealtimeData> = {};
    
    updates.forEach((update) => {
      Object.assign(combinedUpdates, update);
    });
    
    set((state: any) => ({
      data: {
        ...state.data,
        ...combinedUpdates,
        lastUpdated: new Date().toISOString(),
      },
    }));
    
    updateCounter++;
  }, 250); // Batch updates every 250ms
  
  return updateBatcher;
};

// Create the store
export const useRealtimeStore = create<RealtimeStore>()(
  subscribeWithSelector((set, get) => {
    const updateBatcher = createOptimizedUpdate(set, get);
    
    return {
      data: defaultData,
      hoveredStates: {},
      updateBatcher,
      
      setData: (newData) => 
        set((state) => ({
          data: {
            ...state.data,
            ...newData,
            lastUpdated: new Date().toISOString(),
          },
        })),
      
      setDataOptimized: (newData) => {
        updateBatcher.add(`update-${Date.now()}`, newData);
      },
    
    setHoveredState: (key, value) =>
      set((state) => ({
        hoveredStates: {
          ...state.hoveredStates,
          [key]: value,
        },
      })),
    
    clearHoveredState: (key) =>
      set((state) => {
        const newHoveredStates = { ...state.hoveredStates };
        delete newHoveredStates[key];
        return { hoveredStates: newHoveredStates };
      }),
    
      resetPerformanceCounters: () => {
        updateCounter = 0;
        lastUpdateTime = Date.now();
      },
      
      getMemoryUsage: () => {
        const state = get();
        return JSON.stringify(state.data).length;
      },
      
      initializeSubscriptions: () => {
        // Debounced data fetch to prevent excessive API calls
        const debouncedFetchData = debounce(fetchLatestData, 1000);
        
        // Throttled update handler to limit update frequency
        const throttledUpdateHandler = throttle((payload: any) => {
          console.log('Realtime change:', payload.table, payload.eventType);
          debouncedFetchData();
        }, 2000);

        // Leads subscription
        const leadsSubscription = supabase
          .channel('leads-changes')
          .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'leads' },
            throttledUpdateHandler
          )
          .subscribe();

        // Clients subscription
        const clientsSubscription = supabase
          .channel('clients-changes')
          .on('postgres_changes',
            { event: '*', schema: 'public', table: 'clients' },
            throttledUpdateHandler
          )
          .subscribe();

        // Deals subscription
        const dealsSubscription = supabase
          .channel('deals-changes')
          .on('postgres_changes',
            { event: '*', schema: 'public', table: 'deals' },
            throttledUpdateHandler
          )
          .subscribe();

        // Properties subscription
        const propertiesSubscription = supabase
          .channel('properties-changes')
          .on('postgres_changes',
            { event: '*', schema: 'public', table: 'properties' },
            throttledUpdateHandler
          )
          .subscribe();

        // Tasks subscription
        const tasksSubscription = supabase
          .channel('tasks-changes')
          .on('postgres_changes',
            { event: '*', schema: 'public', table: 'tasks' },
            throttledUpdateHandler
          )
          .subscribe();

        // Initial data fetch
        fetchLatestData();
        
        set({ data: { ...get().data, isConnected: true } });
      },
    
      cleanup: () => {
        const state = get();
        if (state.updateBatcher) {
          state.updateBatcher.destroy();
        }
        supabase.removeAllChannels();
        set({ data: { ...get().data, isConnected: false } });
      },
    };
  })
);

// Optimized data fetching with memory management
const fetchLatestData = async () => {
  const store = useRealtimeStore.getState();
  const startTime = performance.now();
  
  try {
    store.setDataOptimized({ isLoading: true });

    // Fetch all data in parallel
    const [
      leadsResponse,
      clientsResponse,
      dealsResponse,
      propertiesResponse,
      tasksResponse,
    ] = await Promise.all([
      supabase.from('leads').select('*').order('created_at', { ascending: false }),
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
      supabase.from('deals').select('*').order('created_at', { ascending: false }),
      supabase.from('properties').select('*').order('created_at', { ascending: false }),
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
    ]);

    const leads = leadsResponse.data || [];
    const clients = clientsResponse.data || [];
    const deals = dealsResponse.data || [];
    const properties = propertiesResponse.data || [];
    const tasks = tasksResponse.data || [];

    // Calculate dashboard statistics
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const todayLeads = leads.filter(lead => 
      new Date(lead.created_at) >= startOfDay
    ).length;

    const activeDeals = deals.filter(deal => 
      deal.status === 'active' || deal.status === 'in_progress'
    ).length;

    const monthlyDeals = deals.filter(deal => 
      new Date(deal.created_at) >= startOfMonth && 
      (deal.status === 'closed' || deal.status === 'won')
    );

    const monthlyRevenue = monthlyDeals.reduce((sum, deal) => 
      sum + (deal.value || 0), 0
    );

    const averageDealValue = monthlyDeals.length > 0 
      ? monthlyRevenue / monthlyDeals.length 
      : 0;

    const conversionRate = leads.length > 0 
      ? (clients.length / leads.length) * 100 
      : 0;

    // Calculate performance metrics
    const todayTasks = tasks.filter(task => 
      new Date(task.created_at) >= startOfDay
    );

    const todayPerformance = {
      calls: todayTasks.filter(task => task.type === 'call').length,
      meetings: todayTasks.filter(task => task.type === 'meeting').length,
      emails: todayTasks.filter(task => task.type === 'email').length,
    };

    const overallPerformance = {
      totalCalls: tasks.filter(task => task.type === 'call').length,
      totalMeetings: tasks.filter(task => task.type === 'meeting').length,
      totalEmails: tasks.filter(task => task.type === 'email').length,
    };

    // Memory optimization: limit data size
    const MAX_ITEMS = 1000;
    const optimizedData = {
      leads: leads.slice(0, MAX_ITEMS),
      clients: clients.slice(0, MAX_ITEMS),
      deals: deals.slice(0, MAX_ITEMS),
      properties: properties.slice(0, MAX_ITEMS),
      tasks: tasks.slice(0, MAX_ITEMS),
      dashboard: {
        totalClients: clients.length,
        activeDeals,
        todayLeads,
        monthlyRevenue,
        conversionRate,
        averageDealValue,
        todayPerformance,
        overallPerformance,
      },
      isLoading: false,
    };
    
    // Use optimized update method
    store.setDataOptimized(optimizedData);
    
    // Performance logging
    const endTime = performance.now();
    const updateTime = endTime - startTime;
    
    if (import.meta.env.DEV) {
      console.log(`Data fetch completed in ${updateTime.toFixed(2)}ms`);
      console.log(`Memory usage: ${store.getMemoryUsage()} bytes`);
      console.log(`Update count: ${updateCounter}`);
    }

  } catch (error) {
    console.error('Error fetching realtime data:', error);
    store.setDataOptimized({ isLoading: false });
  }
};

// Hook for easy access to realtime data
export const useRealtimeData = () => {
  const { data, hoveredStates, setHoveredState, clearHoveredState } = useRealtimeStore();
  
  return {
    data,
    hoveredStates,
    setHoveredState,
    clearHoveredState,
    isConnected: data.isConnected,
    isLoading: data.isLoading,
    lastUpdated: data.lastUpdated,
  };
};

// Hook for dashboard-specific data
export const useDashboardData = () => {
  const data = useRealtimeStore((state) => state.data.dashboard);
  const isLoading = useRealtimeStore((state) => state.data.isLoading);
  
  return {
    ...data,
    isLoading,
  };
};
