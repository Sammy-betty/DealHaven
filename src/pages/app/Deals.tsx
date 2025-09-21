import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { KanbanBoard, KanbanColumn } from "@/components/primitives/KanbanBoard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useDeals, Deal } from "@/hooks/useDeals";
import { DealModal } from "@/components/deals/DealModal";
import { DealDetailsModal } from "@/components/deals/DealDetailsModal";
import { DealActionsMenu } from "@/components/deals/DealActionsMenu";
import { DealFilters, DealFilterState } from "@/components/deals/DealFilters";
import { 
  TrendingUp, 
  DollarSign, 
  Handshake, 
  Target, 
  Calendar, 
  List, 
  Grid,
  Plus,
  Download,
  Activity,
  Zap,
  Percent
} from "lucide-react";
import "@/styles/gradients.css";

export default function Deals() {
  const { deals, loading, stats, addDeal, updateDeal, deleteDeal, getDealById, moveDeal } = useDeals();
  const [view, setView] = useState<"board" | "list">("board");
  const [filters, setFilters] = useState<DealFilterState>({});
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [editDeal, setEditDeal] = useState<Deal | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter deals based on current filters
  const filteredDeals = useMemo(() => {
    let filtered = [...deals];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(deal =>
        deal.name.toLowerCase().includes(searchLower) ||
        deal.lead.toLowerCase().includes(searchLower) ||
        (deal.notes && deal.notes.toLowerCase().includes(searchLower))
      );
    }

    if (filters.stage && filters.stage !== 'all') {
      filtered = filtered.filter(deal => deal.stage === filters.stage);
    }

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(deal => deal.status === filters.status);
    }

    if (filters.agent && filters.agent !== 'all') {
      if (filters.agent === 'unassigned') {
        filtered = filtered.filter(deal => !deal.assigned_agent);
      } else {
        filtered = filtered.filter(deal => deal.assigned_agent === filters.agent);
      }
    }

    if (filters.valueRange && filters.valueRange !== 'all') {
      filtered = filtered.filter(deal => {
        const value = deal.value;
        switch (filters.valueRange) {
          case '0-100k': return value < 100000;
          case '100k-500k': return value >= 100000 && value < 500000;
          case '500k-1m': return value >= 500000 && value < 1000000;
          case '1m+': return value >= 1000000;
          default: return true;
        }
      });
    }

    return filtered;
  }, [deals, filters]);

  // Handle deal actions
  const handleDealAdded = (dealData: Omit<Deal, 'id' | 'created_at' | 'updated_at'>) => {
    const newDeal = addDeal(dealData);
    toast({
      title: "Deal Created",
      description: `${newDeal.name} has been added to your pipeline.`,
    });
  };

  const handleDealUpdated = (dealData: Omit<Deal, 'id' | 'created_at' | 'updated_at'>) => {
    if (editDeal) {
      updateDeal(editDeal.id, dealData);
      setEditDeal(null);
      setEditModalOpen(false);
      toast({
        title: "Deal Updated",
        description: `${dealData.name} has been updated successfully.`,
      });
    }
  };

  const handleDealView = (deal: Deal) => {
    setSelectedDeal(deal);
    setDetailsModalOpen(true);
  };

  const handleDealEdit = (deal: Deal) => {
    setEditDeal(deal);
    setEditModalOpen(true);
  };

  const handleDealMove = (itemId: string, fromStage: string, toStage: string) => {
    moveDeal(itemId, toStage as Deal['stage']);
    toast({
      title: "Deal Moved",
      description: `Deal moved to ${toStage.replace('-', ' ')}`,
    });
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating Export",
        description: "Creating deals report...",
      });

      // Dynamic import for PDF generation
      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      let yPosition = margin;

      // Helper function to add text safely
      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          doc.text(String(text || ''), x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          doc.text('Error displaying text', x, y, options);
        }
      };

      // Helper function to check page break
      const addPageIfNeeded = (requiredHeight: number = 30) => {
        if (yPosition + requiredHeight > pageHeight - margin) {
          doc.addPage();
          yPosition = margin;
          return true;
        }
        return false;
      };

      // PDF Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      addText('Deals Pipeline Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Report metadata
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const reportDate = new Date().toLocaleDateString();
      const totalDeals = filteredDeals.length;
      const totalValue = filteredDeals.reduce((sum, d) => sum + d.value, 0);
      addText(`Generated: ${reportDate}`, margin, yPosition);
      addText(`Total Deals: ${totalDeals}`, pageWidth - margin - 80, yPosition);
      yPosition += 6;
      addText(`Total Value: $${totalValue.toLocaleString()}`, pageWidth - margin - 80, yPosition);
      yPosition += 15;

      // Applied filters
      const activeFilters = [];
      if (filters.search) activeFilters.push(`Search: "${filters.search}"`);
      if (filters.stage && filters.stage !== 'all') activeFilters.push(`Stage: ${filters.stage}`);
      if (filters.status && filters.status !== 'all') activeFilters.push(`Status: ${filters.status}`);
      
      if (activeFilters.length > 0) {
        const filterText = activeFilters.join(', ');
        const maxLength = 100;
        const displayText = filterText.length > maxLength 
          ? filterText.substring(0, maxLength) + '...' 
          : filterText;
        addText(`Filters: ${displayText}`, margin, yPosition);
        yPosition += 10;
      }

      // Separator line
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 15;

      // Deals list
      if (filteredDeals.length === 0) {
        doc.setFontSize(12);
        addText('No deals found.', pageWidth / 2, yPosition, { align: 'center' });
      } else {
        filteredDeals.forEach((deal, index) => {
          addPageIfNeeded(50);

          // Deal name
          doc.setFontSize(12);
          doc.setFont('helvetica', 'bold');
          addText(`${index + 1}. ${deal.name}`, margin, yPosition);
          yPosition += 8;

          // Deal details
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          addText(`Client: ${deal.lead}`, margin + 10, yPosition);
          yPosition += 6;
          
          addText(`Value: $${deal.value.toLocaleString()}`, margin + 10, yPosition);
          addText(`Stage: ${deal.stage.replace('-', ' ')}`, margin + 100, yPosition);
          yPosition += 6;
          
          addText(`Status: ${deal.status}`, margin + 10, yPosition);
          if (deal.probability !== undefined) {
            addText(`Probability: ${deal.probability}%`, margin + 100, yPosition);
          }
          yPosition += 6;

          if (deal.assigned_agent) {
            addText(`Agent: ${deal.assigned_agent}`, margin + 10, yPosition);
            yPosition += 6;
          }

          if (deal.close_date) {
            addText(`Expected Close: ${new Date(deal.close_date).toLocaleDateString()}`, margin + 10, yPosition);
            yPosition += 6;
          }

          if (deal.notes) {
            const truncatedNotes = deal.notes.length > 100 ? deal.notes.substring(0, 100) + '...' : deal.notes;
            addText(`Notes: ${truncatedNotes}`, margin + 10, yPosition);
            yPosition += 6;
          }

          // Separator
          if (index < filteredDeals.length - 1) {
            yPosition += 5;
            doc.setDrawColor(230, 230, 230);
            doc.line(margin + 10, yPosition, pageWidth - margin - 10, yPosition);
            yPosition += 8;
          }
        });
      }

      // Footer
              const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        addText(`Page ${i} of ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        addText('Generated by DealHaven CRM', pageWidth - margin, pageHeight - 10, { align: 'right' });
      }

      // Save PDF
      doc.save('deals-pipeline-report.pdf');

      toast({
        title: "Export Complete",
        description: `Downloaded deals-pipeline-report.pdf with ${totalDeals} deals`,
      });

    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const getStageBadgeVariant = (stage: string) => {
    switch (stage?.toLowerCase()) {
      case "lead": return "outline";
      case "qualified": return "secondary";
      case "proposal": return "default";
      case "negotiation": return "destructive";
      case "closed-won": return "default";
      case "closed-lost": return "secondary";
      default: return "outline";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active": return "default";
      case "on-hold": return "secondary";
      case "completed": return "destructive";
      case "cancelled": return "outline";
      default: return "outline";
    }
  };

  // Create Kanban stages with filtered deals
  const stages: KanbanColumn[] = [
    {
      id: "lead",
      title: "🔍 Lead",
      items: filteredDeals
        .filter(deal => deal.stage === "lead")
        .map(deal => ({
          id: deal.id,
          title: deal.name,
          meta: (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{deal.lead}</div>
              <div className="text-xs font-medium">${deal.value.toLocaleString()}</div>
              {deal.probability !== undefined && (
                <div className="text-xs text-blue-600">{deal.probability}% probability</div>
              )}
            </div>
          )
        }))
    },
    {
      id: "qualified",
      title: "✅ Qualified",
      items: filteredDeals
        .filter(deal => deal.stage === "qualified")
        .map(deal => ({
          id: deal.id,
          title: deal.name,
          meta: (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{deal.lead}</div>
              <div className="text-xs font-medium">${deal.value.toLocaleString()}</div>
              {deal.probability !== undefined && (
                <div className="text-xs text-blue-600">{deal.probability}% probability</div>
              )}
            </div>
          )
        }))
    },
    {
      id: "proposal",
      title: "📋 Proposal",
      items: filteredDeals
        .filter(deal => deal.stage === "proposal")
        .map(deal => ({
          id: deal.id,
          title: deal.name,
          meta: (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{deal.lead}</div>
              <div className="text-xs font-medium">${deal.value.toLocaleString()}</div>
              {deal.probability !== undefined && (
                <div className="text-xs text-blue-600">{deal.probability}% probability</div>
              )}
            </div>
          )
        }))
    },
    {
      id: "negotiation",
      title: "💬 Negotiation",
      items: filteredDeals
        .filter(deal => deal.stage === "negotiation")
        .map(deal => ({
          id: deal.id,
          title: deal.name,
          meta: (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{deal.lead}</div>
              <div className="text-xs font-medium">${deal.value.toLocaleString()}</div>
              {deal.probability !== undefined && (
                <div className="text-xs text-blue-600">{deal.probability}% probability</div>
              )}
            </div>
          )
        }))
    },
    {
      id: "closed-won",
      title: "🎉 Closed Won",
      items: filteredDeals
        .filter(deal => deal.stage === "closed-won")
        .map(deal => ({
          id: deal.id,
          title: deal.name,
          meta: (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{deal.lead}</div>
              <div className="text-xs font-medium text-green-600">${deal.value.toLocaleString()}</div>
              <div className="text-xs text-green-600">✓ Completed</div>
            </div>
          )
        }))
    }
  ];

  return (
    <>
      <Seo title="Deals | DealHaven CRM" description="Track deal pipelines, milestones and documents for each transaction." canonicalPath="/app/deals" />
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <motion.h1 
              initial={{ x: -20 }}
              animate={{ x: 0 }}
              className="text-3xl font-bold tracking-tight text-gradient-primary"
            >
              Deals Pipeline
            </motion.h1>
            <p className="text-muted-foreground">Track and manage your sales pipeline in real-time</p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* View Toggle */}
            <div className="flex items-center border rounded-md bg-gradient-subtle-primary">
              <Button
                variant={view === "board" ? "default" : "ghost"}
                size="sm"
                onClick={() => setView("board")}
                className={view === "board" ? "bg-gradient-primary" : "hover:bg-gradient-subtle-secondary"}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={view === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setView("list")}
                className={view === "list" ? "bg-gradient-primary" : "hover:bg-gradient-subtle-secondary"}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Add New Deal Button */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <DealModal
                onSave={handleDealAdded}
                trigger={
                  <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
                    <Plus className="h-4 w-4 mr-2" />
                    New Deal
                  </Button>
                }
              />
            </motion.div>
          </div>
        </div>

        {/* Animated Stats Cards */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-6"
        >
          <motion.div
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Card className="border-l-4 border-l-blue-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <Zap className="h-4 w-4 text-blue-500" />
                  <Activity className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.newDeals}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {stats.newDeals}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">New Deal</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Card className="border-l-4 border-l-green-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <Handshake className="h-4 w-4 text-green-500" />
                  <Activity className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.totalDeals}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                  >
                    {stats.totalDeals}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Total Deals</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Card className="border-l-4 border-l-purple-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <DollarSign className="h-4 w-4 text-purple-500" />
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.totalValue}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                  >
                    ${(stats.totalValue / 1000000).toFixed(1)}M
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Total Value</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Card className="border-l-4 border-l-red-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <Target className="h-4 w-4 text-red-500" />
                  <Activity className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.closedWon}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                  >
                    {stats.closedWon}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Closed Won</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Card className="border-l-4 border-l-orange-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <Percent className="h-4 w-4 text-orange-500" />
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.winRate}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.4 }}
                  >
                    {stats.winRate}%
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Win Rate</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Card className="border-l-4 border-l-indigo-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <DollarSign className="h-4 w-4 text-indigo-500" />
                  <Activity className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.avgValue}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.5 }}
                  >
                    ${(stats.avgValue / 1000).toFixed(0)}K
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Avg Value</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <DealFilters
            deals={deals}
            filters={filters}
            onFiltersChange={setFilters}
            isLoading={loading}
            resultsCount={filteredDeals.length}
          />
        </motion.div>

        {/* Enhanced Toolbar */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card>
            <CardContent className="p-3">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <motion.div 
                  className="text-sm text-muted-foreground"
                  key={filteredDeals.length}
                  initial={{ opacity: 0.7 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      Loading deals...
                    </div>
                  ) : (
                    `${filteredDeals.length} ${filteredDeals.length === 1 ? 'deal' : 'deals'} found • Total Value: $${filteredDeals.reduce((sum, d) => sum + d.value, 0).toLocaleString()}`
                  )}
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    onClick={handleExportPDF}
                    disabled={loading || filteredDeals.length === 0 || isExporting}
                  >
                    <Download className="h-3 w-3 mr-1" />
                    {isExporting ? 'Generating...' : 'Export PDF'}
                  </Button>
                </motion.div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Content based on view */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {view === "board" ? (
            <Card className="bg-gradient-subtle-primary border-gradient-primary">
              <CardHeader>
                <CardTitle className="text-gradient-primary">Pipeline Board</CardTitle>
              </CardHeader>
              <CardContent>
                <KanbanBoard 
                  columns={stages} 
                  onMove={handleDealMove}
                  className="grid-cols-5"
                />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Deals Pipeline</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : filteredDeals.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No deals found matching your criteria.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Deal Name</TableHead>
                          <TableHead>Stage</TableHead>
                          <TableHead>Value</TableHead>
                          <TableHead>Probability</TableHead>
                          <TableHead>Agent</TableHead>
                          <TableHead>Close Date</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence>
                          {filteredDeals.map((deal, index) => (
                            <motion.tr
                              key={deal.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.3, delay: index * 0.05 }}
                              className="group hover:bg-gray-50 transition-all duration-200"
                              whileHover={{ scale: 1.005 }}
                            >
                              <TableCell>
                                <div className="space-y-1">
                                  <div className="font-medium">{deal.name}</div>
                                  <div className="text-sm text-muted-foreground">{deal.lead}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={getStageBadgeVariant(deal.stage)}>
                                  {deal.stage.charAt(0).toUpperCase() + deal.stage.slice(1).replace('-', ' ')}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm font-medium text-green-600">
                                  ${deal.value.toLocaleString()}
                                </div>
                              </TableCell>
                              <TableCell>
                                {deal.probability !== undefined ? (
                                  <div className="flex items-center gap-2">
                                    <div className="text-sm font-medium">{deal.probability}%</div>
                                    <div className="w-12 h-2 bg-muted rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-300"
                                        style={{ width: `${deal.probability}%` }}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-sm">—</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <span className="text-sm">
                                  {deal.assigned_agent || 'Unassigned'}
                                </span>
                              </TableCell>
                              <TableCell>
                                <span className="text-xs text-muted-foreground">
                                  {deal.close_date ? new Date(deal.close_date).toLocaleDateString() : 'No date set'}
                                </span>
                              </TableCell>
                              <TableCell>
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                  <DealActionsMenu
                                    deal={deal}
                                    onView={handleDealView}
                                    onEdit={handleDealEdit}
                                    size="sm"
                                    variant="ghost"
                                  />
                                </div>
                              </TableCell>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Modals */}
        <DealDetailsModal
          deal={selectedDeal}
          open={detailsModalOpen}
          onOpenChange={setDetailsModalOpen}
          onEdit={handleDealEdit}
        />

        <DealModal
          deal={editDeal || undefined}
          onSave={handleDealUpdated}
          open={editModalOpen}
          onOpenChange={(open) => {
            setEditModalOpen(open);
            if (!open) {
              setEditDeal(null);
            }
          }}
        />
      </motion.div>
    </>
  );
}
