// Client management hook and interface
import { useState, useEffect } from 'react';

export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  type: 'buyer' | 'seller' | 'both' | 'investor' | 'renter';
  status: 'active' | 'potential' | 'inactive' | 'closed';
  budget_min?: number;
  budget_max?: number;
  assigned_agent?: string;
  last_contact?: string;
  notes?: string;
  source?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  communication_preference?: string;
  preferred_locations?: string[];
  property_preferences?: string[];
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface ClientsState {
  clients: Client[];
  total: number;
  loading: boolean;
  error: string | null;
  stats: {
    totalClients: number;
    activeClients: number;
    buyers: number;
    avgBudget: number;
    addedThisWeek: number;
  };
}

// Mock data for development
const mockClients: Client[] = [
  {
    id: "1",
    name: "John Thompson",
    email: "john.thompson@email.com",
    phone: "(555) 234-5678",
    type: "buyer",
    status: "active",
    budget_min: 400000,
    budget_max: 600000,
    assigned_agent: "Sarah Wilson",
    last_contact: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Looking for family home in suburban area. Pre-approved for $500K mortgage. Has 2 children.",
    source: "Website Contact Form",
    address: "123 Oak Street",
    city: "Denver",
    state: "CO",
    zip_code: "80202",
    communication_preference: "email",
    preferred_locations: ["Highlands", "LoDo", "Capitol Hill"],
    property_preferences: ["Single Family", "3+ Bedrooms", "Good Schools"],
    tags: ["First Time Buyer", "Pre-approved"],
    created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "2",
    name: "Maria Rodriguez",
    email: "maria.r@company.com",
    phone: "(555) 876-5432",
    type: "seller",
    status: "active",
    budget_min: 0,
    budget_max: 0,
    assigned_agent: "Mike Chen",
    last_contact: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Selling downtown condo due to job relocation. Needs to sell within 3 months.",
    source: "Referral",
    address: "456 Main Avenue",
    city: "Denver",
    state: "CO", 
    zip_code: "80203",
    communication_preference: "phone",
    preferred_locations: [],
    property_preferences: [],
    tags: ["Relocation", "Time Sensitive"],
    created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "3",
    name: "David Kim",
    email: "d.kim@tech.com",
    phone: "(555) 345-6789",
    type: "both",
    status: "potential",
    budget_min: 800000,
    budget_max: 1200000,
    assigned_agent: "Lisa Park",
    last_contact: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Tech executive looking to upgrade. Wants to sell current home and buy luxury property.",
    source: "LinkedIn",
    address: "789 Pine Road",
    city: "Boulder",
    state: "CO",
    zip_code: "80301",
    communication_preference: "email",
    preferred_locations: ["Cherry Creek", "Washington Park", "Highlands Ranch"],
    property_preferences: ["Luxury", "Modern", "Smart Home"],
    tags: ["High Value", "Tech Professional"],
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "4",
    name: "Jennifer Walsh",
    email: "jen.walsh@email.com",
    phone: "(555) 567-8901",
    type: "investor",
    status: "active",
    budget_min: 200000,
    budget_max: 500000,
    assigned_agent: "Tom Johnson",
    last_contact: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Real estate investor looking for rental properties. Focuses on cash flow positive investments.",
    source: "Google Ads",
    communication_preference: "phone",
    preferred_locations: ["Five Points", "Globeville", "Elyria-Swansea"],
    property_preferences: ["Multi-family", "Fix & Flip", "Cash Flow"],
    tags: ["Investor", "Cash Buyer"],
    created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "5",
    name: "Robert Chen",
    email: "r.chen@finance.com",
    phone: "(555) 890-1234",
    type: "buyer",
    status: "closed",
    budget_min: 350000,
    budget_max: 450000,
    assigned_agent: "Sarah Wilson",
    last_contact: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Successfully purchased townhome in RiNo. Great client experience, potential for referrals.",
    source: "Social Media",
    communication_preference: "text",
    preferred_locations: ["RiNo", "Five Points"],
    property_preferences: ["Townhome", "Modern", "Walkable"],
    tags: ["Closed Deal", "Referral Source"],
    created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "6",
    name: "Emily Stevens",
    email: "emily.stevens@gmail.com",
    phone: "(555) 012-3456",
    type: "renter",
    status: "potential",
    budget_min: 1500,
    budget_max: 2500,
    assigned_agent: "Alex Rodriguez",
    last_contact: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Young professional looking for rental apartment. Moving from out of state for new job.",
    source: "Apartment.com",
    communication_preference: "email",
    preferred_locations: ["LoDo", "Capitol Hill", "Highlands"],
    property_preferences: ["1-2 Bedroom", "Pet Friendly", "Parking"],
    tags: ["Relocation", "Young Professional"],
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export function useClients() {
  const [state, setState] = useState<ClientsState>({
    clients: [],
    total: 0,
    loading: true,
    error: null,
    stats: {
      totalClients: 0,
      activeClients: 0,
      buyers: 0,
      avgBudget: 0,
      addedThisWeek: 0
    }
  });

  // Simulate API call
  useEffect(() => {
    let isMounted = true;
    
    const loadClients = async () => {
      try {
        // Reduced loading delay and add timeout
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const clients = mockClients;
        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        const stats = {
          totalClients: clients.length,
          activeClients: clients.filter(c => c.status === 'active').length,
          buyers: clients.filter(c => c.type === 'buyer' || c.type === 'both').length,
          avgBudget: calculateAvgBudget(clients),
          addedThisWeek: clients.filter(c => new Date(c.created_at) > oneWeekAgo).length
        };

        if (isMounted) {
          setState({
            clients,
            total: clients.length,
            loading: false,
            error: null,
            stats
          });
        }
      } catch (error) {
        if (isMounted) {
          setState(prev => ({
            ...prev,
            loading: false,
            error: 'Failed to load clients'
          }));
        }
      }
    };

    // Add timeout fallback
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        console.warn('useClients: Loading timeout, using fallback data');
        setState(prev => ({
          ...prev,
          clients: mockClients.slice(0, 5), // Reduced data set
          total: 5,
          loading: false,
          error: null,
          stats: {
            totalClients: 5,
            activeClients: 3,
            buyers: 2,
            avgBudget: 450000,
            addedThisWeek: 1,
          }
        }));
      }
    }, 3000); // 3 second timeout

    loadClients();
    
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  const calculateAvgBudget = (clients: Client[]) => {
    const budgetClients = clients.filter(c => c.budget_max && c.budget_max > 0);
    if (budgetClients.length === 0) return 0;
    
    const totalBudget = budgetClients.reduce((sum, c) => {
      const budget = c.budget_max || 0;
      return sum + budget;
    }, 0);
    
    return Math.round(totalBudget / budgetClients.length);
  };

  const addClient = (newClient: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => {
    const client: Client = {
      ...newClient,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const clients = [client, ...prev.clients];
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        totalClients: clients.length,
        activeClients: clients.filter(c => c.status === 'active').length,
        buyers: clients.filter(c => c.type === 'buyer' || c.type === 'both').length,
        avgBudget: calculateAvgBudget(clients),
        addedThisWeek: clients.filter(c => new Date(c.created_at) > oneWeekAgo).length
      };

      return {
        ...prev,
        clients,
        total: clients.length,
        stats
      };
    });

    return client;
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    setState(prev => {
      const clients = prev.clients.map(client => 
        client.id === id 
          ? { ...client, ...updates, updated_at: new Date().toISOString() }
          : client
      );

      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        totalClients: clients.length,
        activeClients: clients.filter(c => c.status === 'active').length,
        buyers: clients.filter(c => c.type === 'buyer' || c.type === 'both').length,
        avgBudget: calculateAvgBudget(clients),
        addedThisWeek: clients.filter(c => new Date(c.created_at) > oneWeekAgo).length
      };

      return {
        ...prev,
        clients,
        stats
      };
    });
  };

  const deleteClient = (id: string) => {
    setState(prev => {
      const clients = prev.clients.filter(client => client.id !== id);
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        totalClients: clients.length,
        activeClients: clients.filter(c => c.status === 'active').length,
        buyers: clients.filter(c => c.type === 'buyer' || c.type === 'both').length,
        avgBudget: calculateAvgBudget(clients),
        addedThisWeek: clients.filter(c => new Date(c.created_at) > oneWeekAgo).length
      };

      return {
        ...prev,
        clients,
        total: clients.length,
        stats
      };
    });
  };

  const getClientById = (id: string) => {
    return state.clients.find(client => client.id === id);
  };

  return {
    ...state,
    addClient,
    updateClient,
    deleteClient,
    getClientById
  };
}
