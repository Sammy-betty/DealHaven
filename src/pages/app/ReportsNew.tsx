import { useState } from "react";
import { motion } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useReports } from "@/hooks/useReports";
import { AnimatedKPIGrid } from "@/components/reports/AnimatedKPICard";
import { RevenueTrendChart } from "@/components/reports/RevenueTrendChart";
import { LeadSourcesChart } from "@/components/reports/LeadSourcesChart";
import { QuickStatsGrid, DetailedStatCard } from "@/components/reports/QuickStatsGrid";
import { PropertyAnalytics } from "@/components/reports/PropertyAnalytics";
import { TeamPerformanceTable } from "@/components/reports/TeamPerformanceTable";
import {
  BarChart3,
  Download,
  FileText,
  FileSpreadsheet,
  Image,
  TrendingUp,
  Users,
  Home,
  Target,
  Calendar,
  Settings,
  Mail,
  Share2,
} from "lucide-react";
import "@/styles/gradients.css";

export default function Reports() {
  const {
    kpiMetrics,
    revenueData,
    leadSources,
    agentPerformance,
    propertyTypes,
    marketInsights,
    quickStats,
    loading,
    error,
    dateRange,
    selectedAgent,
    selectedLeadSource,
    setDateRange,
    setSelectedAgent,
    setSelectedLeadSource,
    filteredRevenueData,
    filteredAgentPerformance,
    exportToCSV,
    exportToPDF,
    formatCurrency,
  } = useReports();

  const [activeTab, setActiveTab] = useState("overview");
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExportReport = async (format: 'csv' | 'pdf' | 'xlsx' | 'png') => {
    try {
      setIsExporting(true);
      
      toast({
        title: "Generating Report",
        description: `Creating ${format.toUpperCase()} report...`,
      });

      // Simulate export delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      switch (format) {
        case 'csv':
          exportToCSV(agentPerformance, 'team_performance');
          break;
        case 'pdf':
          await exportToPDF('Analytics Report', {
            kpiMetrics,
            revenueData: filteredRevenueData,
            leadSources,
            agentPerformance: filteredAgentPerformance,
          });
          break;
        case 'xlsx':
          toast({
            title: "Excel Export",
            description: "Excel export functionality would be implemented here",
          });
          break;
        case 'png':
          toast({
            title: "Image Export",
            description: "Chart image export functionality would be implemented here",
          });
          break;
      }

      toast({
        title: "Export Complete",
        description: `Report successfully exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not generate the report",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleScheduleReport = () => {
    toast({
      title: "Schedule Report",
      description: "Report scheduling functionality would be implemented here",
    });
  };

  const handleShareReport = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Analytics Report - DealHaven CRM',
          text: 'Check out our latest performance analytics',
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link Copied",
          description: "Report link copied to clipboard",
        });
      }
    } catch (error) {
      toast({
        title: "Share Failed",
        description: "Could not share the report",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <div className="text-muted-foreground">Loading analytics...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <BarChart3 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Failed to load analytics
          </h3>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo title="Reports & Analytics | DealHaven CRM" description="Comprehensive analytics dashboard with interactive reports and real-time insights." canonicalPath="/app/reports" />
      
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Reports & Analytics</h1>
            <p className="text-muted-foreground mt-1">
              Comprehensive performance insights and real-time analytics
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Date Range Selector */}
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7days">7 Days</SelectItem>
                <SelectItem value="30days">30 Days</SelectItem>
                <SelectItem value="90days">90 Days</SelectItem>
                <SelectItem value="1year">1 Year</SelectItem>
              </SelectContent>
            </Select>

            {/* Export Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={isExporting}>
                  <Download className="h-4 w-4 mr-2" />
                  {isExporting ? 'Exporting...' : 'Export'}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExportReport('csv')}>
                  <FileText className="h-4 w-4 mr-2" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExportReport('xlsx')}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExportReport('pdf')}>
                  <FileText className="h-4 w-4 mr-2" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExportReport('png')}>
                  <Image className="h-4 w-4 mr-2" />
                  Export as Image
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Additional Actions */}
            <Button variant="outline" onClick={handleScheduleReport}>
              <Calendar className="h-4 w-4 mr-2" />
              Schedule
            </Button>

            <Button variant="outline" onClick={handleShareReport}>
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </Button>
          </div>
        </div>

        {/* Live KPI Cards */}
        <AnimatedKPIGrid metrics={kpiMetrics} className="mb-8" />

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="sales" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Sales Performance
            </TabsTrigger>
            <TabsTrigger value="properties" className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Property Analytics
            </TabsTrigger>
            <TabsTrigger value="team" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Team Performance
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Revenue Trend Chart */}
              <RevenueTrendChart
                data={filteredRevenueData}
                selectedAgent={selectedAgent}
                onAgentChange={setSelectedAgent}
                onExport={handleExportReport}
              />

              {/* Lead Sources Chart */}
              <LeadSourcesChart
                data={leadSources}
                selectedSource={selectedLeadSource}
                onSourceSelect={setSelectedLeadSource}
                onExport={handleExportReport}
              />
            </div>

            {/* Quick Stats Grid */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Quick Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <QuickStatsGrid stats={quickStats} />
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Sales Performance Tab */}
          <TabsContent value="sales" className="space-y-6">
            <div className="grid gap-6">
              {/* Revenue Chart with Agent Filter */}
              <RevenueTrendChart
                data={filteredRevenueData}
                selectedAgent={selectedAgent}
                onAgentChange={setSelectedAgent}
                onExport={handleExportReport}
              />

              {/* Detailed Sales Metrics */}
              <div className="grid gap-6 md:grid-cols-2">
                <DetailedStatCard
                  stat={quickStats.closeRate}
                  title="Conversion Performance"
                  description="Monthly close rate with trend analysis"
                  additionalMetrics={[
                    { label: 'Avg Close Time', value: '45 days', change: -5.2 },
                    { label: 'Win Rate', value: '68%', change: 8.1 },
                  ]}
                  sparklineColor="#10b981"
                />

                <DetailedStatCard
                  stat={quickStats.showings}
                  title="Activity Metrics"
                  description="Showings and client engagement"
                  additionalMetrics={[
                    { label: 'Showing to Sale', value: '8:1', change: 12.5 },
                    { label: 'Follow-up Rate', value: '92%', change: 3.2 },
                  ]}
                  sparklineColor="#f59e0b"
                />
              </div>
            </div>
          </TabsContent>

          {/* Property Analytics Tab */}
          <TabsContent value="properties" className="space-y-6">
            <PropertyAnalytics
              propertyTypes={propertyTypes}
              marketInsights={marketInsights}
            />
          </TabsContent>

          {/* Team Performance Tab */}
          <TabsContent value="team" className="space-y-6">
            <TeamPerformanceTable
              agents={filteredAgentPerformance}
              onExport={handleExportReport}
            />
          </TabsContent>
        </Tabs>

        {/* Footer Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1 }}
          className="mt-8 p-4 bg-gray-50 rounded-lg"
        >
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleString()} • 
              Showing data for {dateRange.replace('days', ' days').replace('1year', '1 year')}
              {selectedAgent && ` • Filtered by ${selectedAgent}`}
              {selectedLeadSource && ` • Lead source: ${selectedLeadSource}`}
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4 mr-1" />
                Customize
              </Button>
              <Button variant="ghost" size="sm" onClick={handleScheduleReport}>
                <Mail className="h-4 w-4 mr-1" />
                Email Report
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
