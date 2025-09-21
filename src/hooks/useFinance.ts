import { useState, useEffect } from "react";
import { useAuth } from "./useAuth";

export interface Commission {
  id: string;
  deal_title: string;
  client_name: string;
  sale_price: number;
  commission_rate: number;
  commission_amount: number;
  status: "pending" | "paid" | "disputed" | "cancelled";
  due_date: string;
  paid_date?: string;
  agent_name: string;
  property_address?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  client_name: string;
  client_email?: string;
  amount: number;
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled";
  issue_date: string;
  due_date: string;
  description: string;
  invoice_number: string;
  tax_amount?: number;
  total_amount: number;
  payment_terms: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface RevenueData {
  month: string;
  revenue: number;
  commissions: number;
  invoices: number;
  growth: number;
}

export interface FinanceStats {
  commissionsPending: number;
  commissionsPaid: number;
  outstandingInvoices: number;
  monthlyRevenue: number;
  commissionsPendingChange: number;
  commissionsPaidChange: number;
  outstandingInvoicesChange: number;
  monthlyRevenueChange: number;
  totalRevenue: number;
  avgCommissionRate: number;
  totalInvoicesSent: number;
  collectionRate: number;
}

export interface FinanceState {
  commissions: Commission[];
  invoices: Invoice[];
  revenueData: RevenueData[];
  stats: FinanceStats;
  loading: boolean;
  error: string | null;
}

export function useFinance() {
  const [state, setState] = useState<FinanceState>({
    commissions: [],
    invoices: [],
    revenueData: [],
    stats: {
      commissionsPending: 0,
      commissionsPaid: 0,
      outstandingInvoices: 0,
      monthlyRevenue: 0,
      commissionsPendingChange: 0,
      commissionsPaidChange: 0,
      outstandingInvoicesChange: 0,
      monthlyRevenueChange: 0,
      totalRevenue: 0,
      avgCommissionRate: 0,
      totalInvoicesSent: 0,
      collectionRate: 0,
    },
    loading: true,
    error: null,
  });
  
  const { user } = useAuth();

  useEffect(() => {
    const loadFinanceData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const now = new Date();
        
        // Mock commission data
        const mockCommissions: Commission[] = [
          {
            id: "1",
            deal_title: "Luxury Downtown Condo",
            client_name: "Jennifer Martinez",
            sale_price: 850000,
            commission_rate: 0.06,
            commission_amount: 51000,
            status: "paid",
            due_date: "2024-12-01",
            paid_date: "2024-11-28",
            agent_name: "Sarah Wilson",
            property_address: "123 Main St, Unit 15A",
            notes: "Premium luxury sale with quick closing",
            created_at: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "2",
            deal_title: "Commercial Office Building",
            client_name: "Metro Investments LLC",
            sale_price: 2400000,
            commission_rate: 0.04,
            commission_amount: 96000,
            status: "pending",
            due_date: "2024-12-15",
            agent_name: "Alex Rodriguez",
            property_address: "456 Business Plaza",
            notes: "Large commercial transaction, pending final paperwork",
            created_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "3",
            deal_title: "Family Home - Suburbia",
            client_name: "David & Lisa Park",
            sale_price: 675000,
            commission_rate: 0.05,
            commission_amount: 33750,
            status: "pending",
            due_date: "2024-12-20",
            agent_name: "Mike Chen",
            property_address: "789 Oak Avenue",
            notes: "First-time home buyers, smooth transaction",
            created_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "4",
            deal_title: "Waterfront Villa",
            client_name: "Robert Thompson",
            sale_price: 1200000,
            commission_rate: 0.055,
            commission_amount: 66000,
            status: "paid",
            due_date: "2024-11-10",
            paid_date: "2024-11-08",
            agent_name: "Emma Davis",
            property_address: "321 Waterfront Drive",
            notes: "High-end waterfront property with premium commission",
            created_at: new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "5",
            deal_title: "Investment Property Portfolio",
            client_name: "Capital Growth Partners",
            sale_price: 3200000,
            commission_rate: 0.035,
            commission_amount: 112000,
            status: "disputed",
            due_date: "2024-11-30",
            agent_name: "Tom Johnson",
            property_address: "Multiple Properties",
            notes: "Commission dispute over portfolio pricing - under review",
            created_at: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "6",
            deal_title: "Starter Home - Eastside",
            client_name: "Maria Santos",
            sale_price: 425000,
            commission_rate: 0.06,
            commission_amount: 25500,
            status: "paid",
            due_date: "2024-10-15",
            paid_date: "2024-10-12",
            agent_name: "Lisa Park",
            property_address: "654 Elm Street",
            notes: "Quick sale to first-time buyers",
            created_at: new Date(now.getTime() - 75 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        // Mock invoice data
        const mockInvoices: Invoice[] = [
          {
            id: "1",
            client_name: "Amanda Rogers",
            client_email: "amanda.rogers@email.com",
            amount: 3500,
            status: "paid",
            issue_date: "2024-11-01",
            due_date: "2024-11-15",
            description: "Comprehensive buyer consultation and property search services",
            invoice_number: "INV-2024-001",
            tax_amount: 280,
            total_amount: 3780,
            payment_terms: "Net 15",
            notes: "Payment received via bank transfer",
            created_at: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "2",
            client_name: "Tech Startup Inc",
            client_email: "finance@techstartup.com",
            amount: 5200,
            status: "sent",
            issue_date: "2024-11-10",
            due_date: "2024-11-25",
            description: "Commercial office space consultation and lease negotiation",
            invoice_number: "INV-2024-002",
            tax_amount: 416,
            total_amount: 5616,
            payment_terms: "Net 15",
            notes: "Awaiting payment confirmation",
            created_at: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "3",
            client_name: "James Wilson",
            client_email: "jwilson@email.com",
            amount: 2800,
            status: "overdue",
            issue_date: "2024-10-15",
            due_date: "2024-10-30",
            description: "Property evaluation and market analysis report",
            invoice_number: "INV-2024-003",
            tax_amount: 224,
            total_amount: 3024,
            payment_terms: "Net 15",
            notes: "Follow-up required - payment is 2 weeks overdue",
            created_at: new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "4",
            client_name: "Michelle Brown",
            client_email: "mbrown@email.com",
            amount: 4100,
            status: "draft",
            issue_date: "2024-11-20",
            due_date: "2024-12-05",
            description: "Seller consultation and marketing strategy development",
            invoice_number: "INV-2024-004",
            tax_amount: 328,
            total_amount: 4428,
            payment_terms: "Net 15",
            notes: "Draft invoice - pending client approval",
            created_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "5",
            client_name: "Global Realty Group",
            client_email: "accounts@globalrealty.com",
            amount: 7500,
            status: "sent",
            issue_date: "2024-11-15",
            due_date: "2024-11-30",
            description: "Multi-property portfolio analysis and investment consulting",
            invoice_number: "INV-2024-005",
            tax_amount: 600,
            total_amount: 8100,
            payment_terms: "Net 15",
            notes: "Large corporate client - priority payment tracking",
            created_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        // Mock revenue data for the last 12 months
        const mockRevenueData: RevenueData[] = [
          { month: "Jan 2024", revenue: 45000, commissions: 35000, invoices: 10000, growth: 8.5 },
          { month: "Feb 2024", revenue: 52000, commissions: 40000, invoices: 12000, growth: 15.6 },
          { month: "Mar 2024", revenue: 48000, commissions: 36000, invoices: 12000, growth: -7.7 },
          { month: "Apr 2024", revenue: 61000, commissions: 48000, invoices: 13000, growth: 27.1 },
          { month: "May 2024", revenue: 55000, commissions: 42000, invoices: 13000, growth: -9.8 },
          { month: "Jun 2024", revenue: 67000, commissions: 51000, invoices: 16000, growth: 21.8 },
          { month: "Jul 2024", revenue: 72000, commissions: 55000, invoices: 17000, growth: 7.5 },
          { month: "Aug 2024", revenue: 68000, commissions: 52000, invoices: 16000, growth: -5.6 },
          { month: "Sep 2024", revenue: 75000, commissions: 58000, invoices: 17000, growth: 10.3 },
          { month: "Oct 2024", revenue: 82000, commissions: 63000, invoices: 19000, growth: 9.3 },
          { month: "Nov 2024", revenue: 88000, commissions: 67000, invoices: 21000, growth: 7.3 },
          { month: "Dec 2024", revenue: 91000, commissions: 69000, invoices: 22000, growth: 3.4 }
        ];

        // Calculate statistics
        const commissionsPending = mockCommissions
          .filter(c => c.status === "pending")
          .reduce((sum, c) => sum + c.commission_amount, 0);

        const commissionsPaid = mockCommissions
          .filter(c => c.status === "paid")
          .reduce((sum, c) => sum + c.commission_amount, 0);

        const outstandingInvoices = mockInvoices
          .filter(i => i.status !== "paid" && i.status !== "cancelled")
          .reduce((sum, i) => sum + i.total_amount, 0);

        const currentMonthRevenue = mockRevenueData[mockRevenueData.length - 1]?.revenue || 0;
        const lastMonthRevenue = mockRevenueData[mockRevenueData.length - 2]?.revenue || 0;
        const monthlyRevenueChange = lastMonthRevenue > 0 
          ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
          : 0;

        // Previous month stats for comparison
        const lastMonthCommissionsPending = commissionsPending * 0.89; // Simulate 11% increase
        const lastMonthCommissionsPaid = commissionsPaid * 0.92; // Simulate 8% increase
        const lastMonthOutstandingInvoices = outstandingInvoices * 1.05; // Simulate 5% decrease

        const stats: FinanceStats = {
          commissionsPending,
          commissionsPaid,
          outstandingInvoices,
          monthlyRevenue: currentMonthRevenue,
          commissionsPendingChange: ((commissionsPending - lastMonthCommissionsPending) / lastMonthCommissionsPending) * 100,
          commissionsPaidChange: ((commissionsPaid - lastMonthCommissionsPaid) / lastMonthCommissionsPaid) * 100,
          outstandingInvoicesChange: ((outstandingInvoices - lastMonthOutstandingInvoices) / lastMonthOutstandingInvoices) * 100,
          monthlyRevenueChange,
          totalRevenue: mockRevenueData.reduce((sum, month) => sum + month.revenue, 0),
          avgCommissionRate: mockCommissions.length > 0 
            ? mockCommissions.reduce((sum, c) => sum + c.commission_rate, 0) / mockCommissions.length * 100
            : 0,
          totalInvoicesSent: mockInvoices.filter(i => i.status !== "draft").length,
          collectionRate: mockInvoices.length > 0 
            ? (mockInvoices.filter(i => i.status === "paid").length / mockInvoices.filter(i => i.status !== "draft").length) * 100
            : 0
        };

        setState({
          commissions: mockCommissions,
          invoices: mockInvoices,
          revenueData: mockRevenueData,
          stats,
          loading: false,
          error: null,
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load finance data'
        }));
      }
    };

    loadFinanceData();
  }, [user]);

  const addCommission = (newCommission: Omit<Commission, 'id' | 'created_at' | 'updated_at'>) => {
    const commission: Commission = {
      ...newCommission,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const commissions = [commission, ...prev.commissions];
      const updatedStats = calculateStats(commissions, prev.invoices);
      
      return {
        ...prev,
        commissions,
        stats: updatedStats
      };
    });

    return commission;
  };

  const updateCommission = (id: string, updates: Partial<Commission>) => {
    setState(prev => {
      const commissions = prev.commissions.map(commission => 
        commission.id === id 
          ? { ...commission, ...updates, updated_at: new Date().toISOString() }
          : commission
      );
      const updatedStats = calculateStats(commissions, prev.invoices);

      return {
        ...prev,
        commissions,
        stats: updatedStats
      };
    });
  };

  const deleteCommission = (id: string) => {
    setState(prev => {
      const commissions = prev.commissions.filter(commission => commission.id !== id);
      const updatedStats = calculateStats(commissions, prev.invoices);

      return {
        ...prev,
        commissions,
        stats: updatedStats
      };
    });
  };

  const addInvoice = (newInvoice: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => {
    const invoice: Invoice = {
      ...newInvoice,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const invoices = [invoice, ...prev.invoices];
      const updatedStats = calculateStats(prev.commissions, invoices);
      
      return {
        ...prev,
        invoices,
        stats: updatedStats
      };
    });

    return invoice;
  };

  const updateInvoice = (id: string, updates: Partial<Invoice>) => {
    setState(prev => {
      const invoices = prev.invoices.map(invoice => 
        invoice.id === id 
          ? { ...invoice, ...updates, updated_at: new Date().toISOString() }
          : invoice
      );
      const updatedStats = calculateStats(prev.commissions, invoices);

      return {
        ...prev,
        invoices,
        stats: updatedStats
      };
    });
  };

  const deleteInvoice = (id: string) => {
    setState(prev => {
      const invoices = prev.invoices.filter(invoice => invoice.id !== id);
      const updatedStats = calculateStats(prev.commissions, invoices);

      return {
        ...prev,
        invoices,
        stats: updatedStats
      };
    });
  };

  const getCommissionById = (id: string) => {
    return state.commissions.find(commission => commission.id === id);
  };

  const getInvoiceById = (id: string) => {
    return state.invoices.find(invoice => invoice.id === id);
  };

  // Helper function to recalculate stats
  const calculateStats = (commissions: Commission[], invoices: Invoice[]): FinanceStats => {
    const commissionsPending = commissions
      .filter(c => c.status === "pending")
      .reduce((sum, c) => sum + c.commission_amount, 0);

    const commissionsPaid = commissions
      .filter(c => c.status === "paid")
      .reduce((sum, c) => sum + c.commission_amount, 0);

    const outstandingInvoices = invoices
      .filter(i => i.status !== "paid" && i.status !== "cancelled")
      .reduce((sum, i) => sum + i.total_amount, 0);

    const currentMonthRevenue = state.revenueData[state.revenueData.length - 1]?.revenue || 0;

    return {
      ...state.stats,
      commissionsPending,
      commissionsPaid,
      outstandingInvoices,
      monthlyRevenue: currentMonthRevenue,
      totalInvoicesSent: invoices.filter(i => i.status !== "draft").length,
      collectionRate: invoices.length > 0 
        ? (invoices.filter(i => i.status === "paid").length / invoices.filter(i => i.status !== "draft").length) * 100
        : 0
    };
  };

  return {
    ...state,
    addCommission,
    updateCommission,
    deleteCommission,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    getCommissionById,
    getInvoiceById
  };
}
