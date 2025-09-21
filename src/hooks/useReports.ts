import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { useClients } from "./useClients";
import { useLeads } from "./useLeads";
import { useDeals } from "./useDeals";
import { useFinance } from "./useFinance";
import { useTeam } from "./useTeam";
import { useAppointments } from "./useAppointments";

export interface KPIMetric {
  label: string;
  value: number;
  formattedValue: string;
  change: number;
  changeFormatted: string;
  trend: 'up' | 'down' | 'neutral';
  sparklineData?: number[];
}

export interface RevenueDataPoint {
  name: string;
  month: string;
  revenue: number;
  deals: number;
  properties: number;
  target: number;
  growth: number;
}

export interface LeadSourceData {
  name: string;
  value: number;
  color: string;
  count: number;
  revenue: number;
  conversionRate: number;
}

export interface AgentPerformanceData {
  id: string;
  name: string;
  avatar?: string;
  dealsClosedMonth: number;
  revenueMonth: number;
  avgDealSize: number;
  conversionRate: number;
  activeClients: number;
  pipeline: number;
  lastMonthRevenue: number;
  ytdRevenue: number;
  ranking: number;
  growth: number;
  activities: {
    calls: number;
    emails: number;
    meetings: number;
    showings: number;
  };
}

export interface PropertyTypeData {
  name: string;
  count: number;
  percentage: number;
  sales: number;
  avgPrice: number;
  avgDaysOnMarket: number;
  inventory: number;
}

export interface MarketInsight {
  metric: string;
  value: string;
  change: number;
  trend: 'up' | 'down' | 'neutral';
  description: string;
}

export interface ReportsState {
  kpiMetrics: KPIMetric[];
  revenueData: RevenueDataPoint[];
  leadSources: LeadSourceData[];
  agentPerformance: AgentPerformanceData[];
  propertyTypes: PropertyTypeData[];
  marketInsights: MarketInsight[];
  quickStats: {
    activeClients: KPIMetric;
    propertiesListed: KPIMetric;
    showings: KPIMetric;
    closeRate: KPIMetric;
  };
  loading: boolean;
  error: string | null;
  dateRange: '7days' | '30days' | '90days' | '1year';
  selectedAgent?: string;
  selectedLeadSource?: string;
}

export function useReports() {
  const [state, setState] = useState<ReportsState>({
    kpiMetrics: [],
    revenueData: [],
    leadSources: [],
    agentPerformance: [],
    propertyTypes: [],
    marketInsights: [],
    quickStats: {
      activeClients: { label: '', value: 0, formattedValue: '', change: 0, changeFormatted: '', trend: 'neutral' },
      propertiesListed: { label: '', value: 0, formattedValue: '', change: 0, changeFormatted: '', trend: 'neutral' },
      showings: { label: '', value: 0, formattedValue: '', change: 0, changeFormatted: '', trend: 'neutral' },
      closeRate: { label: '', value: 0, formattedValue: '', change: 0, changeFormatted: '', trend: 'neutral' },
    },
    loading: true,
    error: null,
    dateRange: '30days',
  });

  const { user } = useAuth();
  const clients = useClients();
  const leads = useLeads();
  const deals = useDeals();
  const finance = useFinance();
  const team = useTeam();
  const appointments = useAppointments();

  useEffect(() => {
    const loadReportsData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        // Generate revenue data for the last 12 months
        const revenueData: RevenueDataPoint[] = [];
        for (let i = 11; i >= 0; i--) {
          const date = new Date(currentYear, currentMonth - i, 1);
          const monthName = date.toLocaleDateString('en-US', { month: 'short' });
          const revenue = Math.floor(Math.random() * 300000) + 100000;
          const deals = Math.floor(Math.random() * 8) + 2;
          const properties = Math.floor(Math.random() * 20) + 5;
          
          revenueData.push({
            name: monthName,
            month: date.toISOString(),
            revenue,
            deals,
            properties,
            target: 200000,
            growth: i === 11 ? 0 : ((revenue - revenueData[revenueData.length - 1]?.revenue || revenue) / (revenueData[revenueData.length - 1]?.revenue || revenue)) * 100,
          });
        }

        // KPI Metrics with realistic data
        const totalRevenue = revenueData.reduce((sum, item) => sum + item.revenue, 0);
        const currentMonthRevenue = revenueData[revenueData.length - 1]?.revenue || 0;
        const lastMonthRevenue = revenueData[revenueData.length - 2]?.revenue || 0;
        const revenueChange = lastMonthRevenue > 0 ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;

        const totalDeals = revenueData.reduce((sum, item) => sum + item.deals, 0);
        const currentMonthDeals = revenueData[revenueData.length - 1]?.deals || 0;
        const lastMonthDeals = revenueData[revenueData.length - 2]?.deals || 0;
        const dealsChange = lastMonthDeals > 0 ? ((currentMonthDeals - lastMonthDeals) / lastMonthDeals) * 100 : 0;

        const kpiMetrics: KPIMetric[] = [
          {
            label: 'Total Revenue',
            value: totalRevenue,
            formattedValue: `$${(totalRevenue / 1000000).toFixed(2)}M`,
            change: revenueChange,
            changeFormatted: `${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}%`,
            trend: revenueChange >= 0 ? 'up' : 'down',
            sparklineData: revenueData.slice(-6).map(d => d.revenue),
          },
          {
            label: 'Deals Closed',
            value: totalDeals,
            formattedValue: totalDeals.toString(),
            change: dealsChange,
            changeFormatted: `${dealsChange >= 0 ? '+' : ''}${dealsChange.toFixed(1)}%`,
            trend: dealsChange >= 0 ? 'up' : 'down',
            sparklineData: revenueData.slice(-6).map(d => d.deals),
          },
          {
            label: 'Active Listings',
            value: 47,
            formattedValue: '47',
            change: 12.5,
            changeFormatted: '+12.5%',
            trend: 'up',
            sparklineData: [38, 42, 45, 43, 46, 47],
          },
          {
            label: 'Conversion Rate',
            value: 12.8,
            formattedValue: '12.8%',
            change: 2.1,
            changeFormatted: '+2.1%',
            trend: 'up',
            sparklineData: [10.2, 10.8, 11.5, 11.2, 12.1, 12.8],
          },
        ];

        // Lead Sources with realistic distribution
        const leadSources: LeadSourceData[] = [
          {
            name: 'Website',
            value: 35,
            color: '#0088FE',
            count: 142,
            revenue: 890000,
            conversionRate: 14.2,
          },
          {
            name: 'Referrals',
            value: 28,
            color: '#00C49F',
            count: 98,
            revenue: 720000,
            conversionRate: 18.5,
          },
          {
            name: 'Social Media',
            value: 22,
            color: '#FFBB28',
            count: 76,
            revenue: 450000,
            conversionRate: 12.1,
          },
          {
            name: 'Advertising',
            value: 10,
            color: '#FF8042',
            count: 34,
            revenue: 280000,
            conversionRate: 15.8,
          },
          {
            name: 'Walk-ins',
            value: 5,
            color: '#8884d8',
            count: 18,
            revenue: 150000,
            conversionRate: 22.3,
          },
        ];

        // Agent Performance Data
        const agentPerformance: AgentPerformanceData[] = [
          {
            id: 'agent-1',
            name: 'Sarah Johnson',
            dealsClosedMonth: 8,
            revenueMonth: 450000,
            avgDealSize: 56250,
            conversionRate: 12.5,
            activeClients: 32,
            pipeline: 1200000,
            lastMonthRevenue: 380000,
            ytdRevenue: 2400000,
            ranking: 1,
            growth: 18.4,
            activities: {
              calls: 156,
              emails: 342,
              meetings: 89,
              showings: 45,
            },
          },
          {
            id: 'agent-2',
            name: 'Mike Rodriguez',
            dealsClosedMonth: 6,
            revenueMonth: 285000,
            avgDealSize: 47500,
            conversionRate: 10.2,
            activeClients: 24,
            pipeline: 850000,
            lastMonthRevenue: 310000,
            ytdRevenue: 1800000,
            ranking: 2,
            growth: -8.1,
            activities: {
              calls: 134,
              emails: 298,
              meetings: 67,
              showings: 38,
            },
          },
          {
            id: 'agent-3',
            name: 'Lisa Wang',
            dealsClosedMonth: 4,
            revenueMonth: 320000,
            avgDealSize: 80000,
            conversionRate: 15.8,
            activeClients: 18,
            pipeline: 960000,
            lastMonthRevenue: 280000,
            ytdRevenue: 1950000,
            ranking: 3,
            growth: 14.3,
            activities: {
              calls: 98,
              emails: 256,
              meetings: 72,
              showings: 28,
            },
          },
          {
            id: 'agent-4',
            name: 'David Chen',
            dealsClosedMonth: 5,
            revenueMonth: 375000,
            avgDealSize: 75000,
            conversionRate: 11.4,
            activeClients: 28,
            pipeline: 1050000,
            lastMonthRevenue: 345000,
            ytdRevenue: 2100000,
            ranking: 4,
            growth: 8.7,
            activities: {
              calls: 145,
              emails: 312,
              meetings: 78,
              showings: 42,
            },
          },
        ];

        // Property Types Data
        const propertyTypes: PropertyTypeData[] = [
          {
            name: 'Houses',
            count: 42,
            percentage: 42,
            sales: 15,
            avgPrice: 650000,
            avgDaysOnMarket: 28,
            inventory: 27,
          },
          {
            name: 'Condos',
            count: 28,
            percentage: 28,
            sales: 12,
            avgPrice: 485000,
            avgDaysOnMarket: 22,
            inventory: 16,
          },
          {
            name: 'Townhouses',
            count: 18,
            percentage: 18,
            sales: 8,
            avgPrice: 520000,
            avgDaysOnMarket: 25,
            inventory: 10,
          },
          {
            name: 'Commercial',
            count: 8,
            percentage: 8,
            sales: 3,
            avgPrice: 1200000,
            avgDaysOnMarket: 45,
            inventory: 5,
          },
          {
            name: 'Land',
            count: 4,
            percentage: 4,
            sales: 2,
            avgPrice: 280000,
            avgDaysOnMarket: 62,
            inventory: 2,
          },
        ];

        // Market Insights
        const marketInsights: MarketInsight[] = [
          {
            metric: 'Avg Days on Market',
            value: '28 days',
            change: -5.2,
            trend: 'down',
            description: 'Properties are selling faster than last month',
          },
          {
            metric: 'Avg Price per Sq Ft',
            value: '$425',
            change: 8.3,
            trend: 'up',
            description: 'Price per square foot continues to rise',
          },
          {
            metric: 'Price Appreciation',
            value: '8.2%',
            change: 1.8,
            trend: 'up',
            description: 'Year-over-year price growth remains strong',
          },
          {
            metric: 'Inventory Turnover',
            value: '2.3 months',
            change: -12.5,
            trend: 'down',
            description: 'Low inventory leading to faster turnover',
          },
        ];

        // Quick Stats
        const quickStats = {
          activeClients: {
            label: 'Active Clients',
            value: 127,
            formattedValue: '127',
            change: 5.2,
            changeFormatted: '+5.2%',
            trend: 'up' as const,
            sparklineData: [118, 122, 125, 123, 126, 127],
          },
          propertiesListed: {
            label: 'Properties Listed',
            value: 89,
            formattedValue: '89',
            change: 12.4,
            changeFormatted: '+12.4%',
            trend: 'up' as const,
            sparklineData: [75, 78, 82, 79, 85, 89],
          },
          showings: {
            label: 'Showings',
            value: 156,
            formattedValue: '156',
            change: 8.7,
            changeFormatted: '+8.7%',
            trend: 'up' as const,
            sparklineData: [138, 142, 148, 145, 152, 156],
          },
          closeRate: {
            label: 'Close Rate',
            value: 12.8,
            formattedValue: '12.8%',
            change: -1.2,
            changeFormatted: '-1.2%',
            trend: 'down' as const,
            sparklineData: [14.1, 13.8, 13.2, 13.5, 14.0, 12.8],
          },
        };

        setState({
          kpiMetrics,
          revenueData,
          leadSources,
          agentPerformance,
          propertyTypes,
          marketInsights,
          quickStats,
          loading: false,
          error: null,
          dateRange: '30days',
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load reports data'
        }));
      }
    };

    loadReportsData();
  }, [user]);

  const setDateRange = (range: '7days' | '30days' | '90days' | '1year') => {
    setState(prev => ({ ...prev, dateRange: range }));
    // In a real implementation, this would trigger data refetch
  };

  const setSelectedAgent = (agentId?: string) => {
    setState(prev => ({ ...prev, selectedAgent: agentId }));
  };

  const setSelectedLeadSource = (source?: string) => {
    setState(prev => ({ ...prev, selectedLeadSource: source }));
  };

  // Filtered data based on selections
  const filteredRevenueData = useMemo(() => {
    if (!state.selectedAgent) return state.revenueData;
    
    // In a real implementation, filter by agent
    return state.revenueData.map(item => ({
      ...item,
      revenue: item.revenue * 0.25, // Simulate agent-specific data
    }));
  }, [state.revenueData, state.selectedAgent]);

  const filteredAgentPerformance = useMemo(() => {
    return state.agentPerformance.sort((a, b) => b.revenueMonth - a.revenueMonth);
  }, [state.agentPerformance]);

  // Export functions
  const exportToCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header]).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportToPDF = async (title: string, data: any) => {
    try {
      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

      // PDF Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(title, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Add data content based on type
      if (Array.isArray(data)) {
        data.forEach((item, index) => {
          if (yPosition > 250) {
            doc.addPage();
            yPosition = margin;
          }
          
          doc.text(`${index + 1}. ${JSON.stringify(item)}`, margin, yPosition);
          yPosition += 10;
        });
      }

      doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('PDF export failed:', error);
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatPercentage = (value: number): string => {
    return `${value.toFixed(1)}%`;
  };

  const formatNumber = (value: number): string => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  return {
    ...state,
    setDateRange,
    setSelectedAgent,
    setSelectedLeadSource,
    filteredRevenueData,
    filteredAgentPerformance,
    exportToCSV,
    exportToPDF,
    formatCurrency,
    formatPercentage,
    formatNumber,
    clients,
    leads,
    deals,
    finance,
    team,
    appointments,
  };
}
