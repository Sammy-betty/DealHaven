// Lead management hook and interface
import { useState, useEffect } from 'react';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  score: 'hot' | 'warm' | 'cold';
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
  estimated_value: number;
  notes?: string;
  source?: string;
  created_at: string;
  updated_at: string;
}

export interface LeadsState {
  leads: Lead[];
  total: number;
  loading: boolean;
  error: string | null;
  stats: {
    totalLeads: number;
    newLeads: number;
    hotLeads: number;
    qualifiedLeads: number;
    avgValue: number;
  };
}

// Mock data for development
const mockLeads: Lead[] = [
  {
    id: "1",
    name: "John Smith",
    email: "john.smith@example.com",
    phone: "(555) 123-4567",
    score: "hot",
    status: "qualified",
    estimated_value: 50000,
    notes: "Interested in commercial property investment. Has been looking for 6+ months.",
    source: "Website Contact Form",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "2", 
    name: "Sarah Johnson",
    email: "sarah.j@email.com",
    phone: "(555) 987-6543",
    score: "warm",
    status: "contacted",
    estimated_value: 75000,
    notes: "Looking for family home in suburban area. Budget around $750K.",
    source: "Referral",
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "3",
    name: "Michael Davis",
    email: "m.davis@company.com",
    phone: "(555) 456-7890",
    score: "hot",
    status: "new",
    estimated_value: 120000,
    notes: "Corporate relocation. Needs executive housing. Timeline: 3 months.",
    source: "LinkedIn",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "4",
    name: "Emily Chen",
    email: "emily.chen@tech.com",
    phone: "(555) 321-9876",
    score: "warm",
    status: "qualified",
    estimated_value: 95000,
    notes: "First-time buyer. Pre-approved for mortgage. Looking in tech corridor area.",
    source: "Google Ads",
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "5",
    name: "Robert Wilson",
    email: "rwilson@email.com",
    phone: "(555) 654-3210",
    score: "cold",
    status: "contacted",
    estimated_value: 45000,
    notes: "Investment property interest. Waiting for market conditions to improve.",
    source: "Social Media",
    created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "6",
    name: "Lisa Anderson",
    email: "lisa.anderson@gmail.com",
    phone: "(555) 789-0123",
    score: "hot",
    status: "converted",
    estimated_value: 85000,
    notes: "Successfully purchased downtown condo. Excellent customer experience.",
    source: "Referral",
    created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export function useLeads() {
  const [state, setState] = useState<LeadsState>({
    leads: [],
    total: 0,
    loading: true,
    error: null,
    stats: {
      totalLeads: 0,
      newLeads: 0,
      hotLeads: 0,
      qualifiedLeads: 0,
      avgValue: 0
    }
  });

  // Simulate API call
  useEffect(() => {
    const loadLeads = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const leads = mockLeads;
        const stats = {
          totalLeads: leads.length,
          newLeads: leads.filter(l => l.status === 'new').length,
          hotLeads: leads.filter(l => l.score === 'hot').length,
          qualifiedLeads: leads.filter(l => l.status === 'qualified').length,
          avgValue: leads.length > 0 ? Math.round(leads.reduce((sum, l) => sum + l.estimated_value, 0) / leads.length) : 0
        };

        setState({
          leads,
          total: leads.length,
          loading: false,
          error: null,
          stats
        });
      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load leads'
        }));
      }
    };

    loadLeads();
  }, []);

  const addLead = (newLead: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => {
    const lead: Lead = {
      ...newLead,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const leads = [lead, ...prev.leads];
      const stats = {
        totalLeads: leads.length,
        newLeads: leads.filter(l => l.status === 'new').length,
        hotLeads: leads.filter(l => l.score === 'hot').length,
        qualifiedLeads: leads.filter(l => l.status === 'qualified').length,
        avgValue: leads.length > 0 ? Math.round(leads.reduce((sum, l) => sum + l.estimated_value, 0) / leads.length) : 0
      };

      return {
        ...prev,
        leads,
        total: leads.length,
        stats
      };
    });

    return lead;
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    setState(prev => {
      const leads = prev.leads.map(lead => 
        lead.id === id 
          ? { ...lead, ...updates, updated_at: new Date().toISOString() }
          : lead
      );

      const stats = {
        totalLeads: leads.length,
        newLeads: leads.filter(l => l.status === 'new').length,
        hotLeads: leads.filter(l => l.score === 'hot').length,
        qualifiedLeads: leads.filter(l => l.status === 'qualified').length,
        avgValue: leads.length > 0 ? Math.round(leads.reduce((sum, l) => sum + l.estimated_value, 0) / leads.length) : 0
      };

      return {
        ...prev,
        leads,
        stats
      };
    });
  };

  const deleteLead = (id: string) => {
    setState(prev => {
      const leads = prev.leads.filter(lead => lead.id !== id);
      const stats = {
        totalLeads: leads.length,
        newLeads: leads.filter(l => l.status === 'new').length,
        hotLeads: leads.filter(l => l.score === 'hot').length,
        qualifiedLeads: leads.filter(l => l.status === 'qualified').length,
        avgValue: leads.length > 0 ? Math.round(leads.reduce((sum, l) => sum + l.estimated_value, 0) / leads.length) : 0
      };

      return {
        ...prev,
        leads,
        total: leads.length,
        stats
      };
    });
  };

  const getLeadById = (id: string) => {
    return state.leads.find(lead => lead.id === id);
  };

  return {
    ...state,
    addLead,
    updateLead,
    deleteLead,
    getLeadById
  };
}
