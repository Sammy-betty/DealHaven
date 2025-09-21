// Deal management hook and interface
import { useState, useEffect } from 'react';

export interface Deal {
  id: string;
  name: string;
  lead: string; // Lead/Client name
  value: number;
  stage: 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'closed-won' | 'closed-lost';
  status: 'active' | 'on-hold' | 'completed' | 'cancelled';
  assigned_agent?: string;
  probability?: number;
  close_date?: string;
  notes?: string;
  source?: string;
  created_at: string;
  updated_at: string;
}

export interface DealsState {
  deals: Deal[];
  total: number;
  loading: boolean;
  error: string | null;
  stats: {
    totalDeals: number;
    totalValue: number;
    closedWon: number;
    winRate: number;
    avgValue: number;
    newDeals: number;
  };
}

// Mock data for development
const mockDeals: Deal[] = [
  {
    id: "1",
    name: "Downtown Office Lease",
    lead: "Tech Innovations Corp",
    value: 850000,
    stage: "negotiation",
    status: "active",
    assigned_agent: "Sarah Wilson",
    probability: 75,
    close_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Client interested in 5-year lease with option to expand. Currently negotiating rent and improvement allowance.",
    source: "Cold Outreach",
    created_at: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "2",
    name: "Luxury Condo Sale",
    lead: "John & Mary Smith",
    value: 1200000,
    stage: "proposal",
    status: "active",
    assigned_agent: "Mike Chen",
    probability: 60,
    close_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "High-end buyers looking for penthouse unit. Price sensitive but motivated. Submitted offer at 95% of asking.",
    source: "Website Inquiry",
    created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "3",
    name: "Industrial Warehouse Purchase",
    lead: "Metro Logistics LLC",
    value: 2500000,
    stage: "qualified",
    status: "active",
    assigned_agent: "Lisa Park",
    probability: 40,
    close_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Large logistics company expanding operations. Need 100K+ sqft facility with rail access. Budget approved.",
    source: "Referral",
    created_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "4",
    name: "Retail Space Lease",
    lead: "Boutique Fashion Co",
    value: 180000,
    stage: "lead",
    status: "active",
    assigned_agent: "Tom Johnson",
    probability: 25,
    close_date: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Fashion retailer looking for street-level space in shopping district. Early stage, still evaluating locations.",
    source: "Social Media",
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "5",
    name: "Medical Office Building Sale",
    lead: "Healthcare Partners Group",
    value: 3200000,
    stage: "closed-won",
    status: "completed",
    assigned_agent: "Sarah Wilson",
    probability: 100,
    close_date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Successfully closed! Medical group purchased entire building for expansion. Excellent client relationship for future deals.",
    source: "Existing Client",
    created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "6",
    name: "Restaurant Lease",
    lead: "Gourmet Kitchen Inc",
    value: 240000,
    stage: "closed-lost",
    status: "cancelled",
    assigned_agent: "Alex Rodriguez",
    probability: 0,
    close_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Deal fell through due to financing issues. Client couldn't secure restaurant loan in time. Keep warm for future opportunities.",
    source: "Walk-in",
    created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "7",
    name: "Co-working Space Expansion",
    lead: "FlexWork Solutions",
    value: 650000,
    stage: "negotiation",
    status: "active",
    assigned_agent: "Emma Davis",
    probability: 80,
    close_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Expanding co-working company needs additional 15K sqft. Terms almost finalized, waiting on board approval.",
    source: "LinkedIn",
    created_at: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "8",
    name: "Investment Property Portfolio",
    lead: "Capital Ventures Fund",
    value: 5800000,
    stage: "qualified",
    status: "active",
    assigned_agent: "James Brown",
    probability: 45,
    close_date: new Date(Date.now() + 75 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Investment fund looking to acquire 3-property portfolio. Due diligence phase, strong financial backing.",
    source: "Industry Conference",
    created_at: new Date(Date.now() - 42 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export function useDeals() {
  const [state, setState] = useState<DealsState>({
    deals: [],
    total: 0,
    loading: true,
    error: null,
    stats: {
      totalDeals: 0,
      totalValue: 0,
      closedWon: 0,
      winRate: 0,
      avgValue: 0,
      newDeals: 0
    }
  });

  // Simulate API call
  useEffect(() => {
    const loadDeals = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const deals = mockDeals;
        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        const stats = {
          totalDeals: deals.length,
          totalValue: deals.reduce((sum, d) => sum + d.value, 0),
          closedWon: deals.filter(d => d.stage === 'closed-won').length,
          winRate: calculateWinRate(deals),
          avgValue: deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + d.value, 0) / deals.length) : 0,
          newDeals: deals.filter(d => new Date(d.created_at) > oneWeekAgo).length
        };

        setState({
          deals,
          total: deals.length,
          loading: false,
          error: null,
          stats
        });
      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load deals'
        }));
      }
    };

    loadDeals();
  }, []);

  const calculateWinRate = (deals: Deal[]) => {
    const closedDeals = deals.filter(d => d.stage === 'closed-won' || d.stage === 'closed-lost');
    if (closedDeals.length === 0) return 0;
    
    const wonDeals = deals.filter(d => d.stage === 'closed-won');
    return Math.round((wonDeals.length / closedDeals.length) * 100);
  };

  const addDeal = (newDeal: Omit<Deal, 'id' | 'created_at' | 'updated_at'>) => {
    const deal: Deal = {
      ...newDeal,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const deals = [deal, ...prev.deals];
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        totalDeals: deals.length,
        totalValue: deals.reduce((sum, d) => sum + d.value, 0),
        closedWon: deals.filter(d => d.stage === 'closed-won').length,
        winRate: calculateWinRate(deals),
        avgValue: deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + d.value, 0) / deals.length) : 0,
        newDeals: deals.filter(d => new Date(d.created_at) > oneWeekAgo).length
      };

      return {
        ...prev,
        deals,
        total: deals.length,
        stats
      };
    });

    return deal;
  };

  const updateDeal = (id: string, updates: Partial<Deal>) => {
    setState(prev => {
      const deals = prev.deals.map(deal => 
        deal.id === id 
          ? { ...deal, ...updates, updated_at: new Date().toISOString() }
          : deal
      );

      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        totalDeals: deals.length,
        totalValue: deals.reduce((sum, d) => sum + d.value, 0),
        closedWon: deals.filter(d => d.stage === 'closed-won').length,
        winRate: calculateWinRate(deals),
        avgValue: deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + d.value, 0) / deals.length) : 0,
        newDeals: deals.filter(d => new Date(d.created_at) > oneWeekAgo).length
      };

      return {
        ...prev,
        deals,
        stats
      };
    });
  };

  const deleteDeal = (id: string) => {
    setState(prev => {
      const deals = prev.deals.filter(deal => deal.id !== id);
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        totalDeals: deals.length,
        totalValue: deals.reduce((sum, d) => sum + d.value, 0),
        closedWon: deals.filter(d => d.stage === 'closed-won').length,
        winRate: calculateWinRate(deals),
        avgValue: deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + d.value, 0) / deals.length) : 0,
        newDeals: deals.filter(d => new Date(d.created_at) > oneWeekAgo).length
      };

      return {
        ...prev,
        deals,
        total: deals.length,
        stats
      };
    });
  };

  const getDealById = (id: string) => {
    return state.deals.find(deal => deal.id === id);
  };

  const moveDeal = (dealId: string, newStage: Deal['stage']) => {
    updateDeal(dealId, { stage: newStage });
  };

  return {
    ...state,
    addDeal,
    updateDeal,
    deleteDeal,
    getDealById,
    moveDeal
  };
}
