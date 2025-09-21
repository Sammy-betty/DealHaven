import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useLeads, Lead } from "@/hooks/useLeads";
import { LeadModal } from "@/components/leads/LeadModal";
import { LeadDetailsModal } from "@/components/leads/LeadDetailsModal";
import { LeadActionsMenu } from "@/components/leads/LeadActionsMenu";
import { LeadFilters, LeadFilterState } from "@/components/leads/LeadFilters";
import { 
  Users, 
  Target, 
  TrendingUp, 
  DollarSign, 
  Plus,
  Mail,
  Phone,
  Download,
  Activity,
  Zap,
  CheckCircle
} from "lucide-react";
import "@/styles/gradients.css";

export default function Leads() {
  const { leads, loading, stats, addLead, updateLead, deleteLead, getLeadById } = useLeads();
  const [filters, setFilters] = useState<LeadFilterState>({});
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [editLead, setEditLead] = useState<Lead | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter leads based on current filters
  const filteredLeads = useMemo(() => {
    let filtered = [...leads];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(lead =>
        lead.name.toLowerCase().includes(searchLower) ||
        lead.email.toLowerCase().includes(searchLower) ||
        (lead.notes && lead.notes.toLowerCase().includes(searchLower))
      );
    }

    if (filters.score && filters.score !== 'all') {
      filtered = filtered.filter(lead => lead.score === filters.score);
    }

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(lead => lead.status === filters.status);
    }

    if (filters.source && filters.source !== 'all') {
      filtered = filtered.filter(lead => lead.source === filters.source);
    }

    return filtered;
  }, [leads, filters]);

  // Handle lead actions
  const handleLeadAdded = (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => {
    const newLead = addLead(leadData);
    toast({
      title: "Lead Created",
      description: `${newLead.name} has been added to your leads.`,
    });
  };

  const handleLeadUpdated = (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => {
    if (editLead) {
      updateLead(editLead.id, leadData);
      setEditLead(null);
      setEditModalOpen(false);
      toast({
        title: "Lead Updated",
        description: `${leadData.name} has been updated successfully.`,
      });
    }
  };

  const handleLeadView = (lead: Lead) => {
    setSelectedLead(lead);
    setDetailsModalOpen(true);
  };

  const handleLeadEdit = (lead: Lead) => {
    setEditLead(lead);
    setEditModalOpen(true);
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating Export",
        description: "Creating leads report...",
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
      addText('Leads Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Report metadata
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const reportDate = new Date().toLocaleDateString();
      const totalLeads = filteredLeads.length;
      addText(`Generated: ${reportDate}`, margin, yPosition);
      addText(`Total Leads: ${totalLeads}`, pageWidth - margin - 60, yPosition);
      yPosition += 15;

      // Applied filters
      const activeFilters = [];
      if (filters.search) activeFilters.push(`Search: "${filters.search}"`);
      if (filters.score && filters.score !== 'all') activeFilters.push(`Score: ${filters.score}`);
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

      // Leads list
      if (filteredLeads.length === 0) {
        doc.setFontSize(12);
        addText('No leads found.', pageWidth / 2, yPosition, { align: 'center' });
      } else {
        filteredLeads.forEach((lead, index) => {
          addPageIfNeeded(40);

          // Lead name
          doc.setFontSize(12);
          doc.setFont('helvetica', 'bold');
          addText(`${index + 1}. ${lead.name}`, margin, yPosition);
          yPosition += 8;

          // Lead details
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          addText(`Email: ${lead.email}`, margin + 10, yPosition);
          yPosition += 6;
          
          if (lead.phone) {
            addText(`Phone: ${lead.phone}`, margin + 10, yPosition);
            yPosition += 6;
          }
          
          addText(`Score: ${lead.score.toUpperCase()}`, margin + 10, yPosition);
          addText(`Status: ${lead.status}`, margin + 80, yPosition);
          yPosition += 6;
          
          addText(`Est. Value: $${lead.estimated_value.toLocaleString()}`, margin + 10, yPosition);
          yPosition += 6;

          if (lead.source) {
            addText(`Source: ${lead.source}`, margin + 10, yPosition);
            yPosition += 6;
          }

          if (lead.notes) {
            const truncatedNotes = lead.notes.length > 100 ? lead.notes.substring(0, 100) + '...' : lead.notes;
            addText(`Notes: ${truncatedNotes}`, margin + 10, yPosition);
            yPosition += 6;
          }

          // Separator
          if (index < filteredLeads.length - 1) {
            yPosition += 5;
            doc.setDrawColor(230, 230, 230);
            doc.line(margin + 10, yPosition, pageWidth - margin - 10, yPosition);
            yPosition += 8;
          }
        });
      }

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        addText(`Page ${i} of ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        addText('Generated by DealHaven CRM', pageWidth - margin, pageHeight - 10, { align: 'right' });
      }

      // Save PDF
      doc.save('leads-report.pdf');

      toast({
        title: "Export Complete",
        description: `Downloaded leads-report.pdf with ${totalLeads} leads`,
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

  const getScoreBadgeVariant = (score: string) => {
    switch (score?.toLowerCase()) {
      case "hot": return "destructive";
      case "warm": return "default";
      case "cold": return "secondary";
      default: return "secondary";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case "new": return "outline";
      case "contacted": return "secondary";
      case "qualified": return "default";
      case "converted": return "destructive";
      case "lost": return "secondary";
      default: return "outline";
    }
  };

  return (
    <>
      <Seo title="Leads | DealHaven CRM" description="Track leads and clients with communication history and pipelines." canonicalPath="/app/leads" />
      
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
              Lead Management
            </motion.h1>
            <p className="text-muted-foreground">Track and nurture your sales leads in real-time.</p>
          </div>
          
          {/* Add New Lead Button */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <LeadModal
              onSave={handleLeadAdded}
              trigger={
                <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
                  <Plus className="h-4 w-4 mr-2" />
                  New Lead
                </Button>
              }
            />
          </motion.div>
        </div>

        {/* Animated Stats Cards */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5"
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
                    key={stats.newLeads}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {stats.newLeads}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">New Leads</p>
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
                  <Users className="h-4 w-4 text-green-500" />
                  <Activity className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.totalLeads}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                  >
                    {stats.totalLeads}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Total Leads</p>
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
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.hotLeads}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                  >
                    {stats.hotLeads}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Hot Leads</p>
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
                  <CheckCircle className="h-4 w-4 text-purple-500" />
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.qualifiedLeads}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                  >
                    {stats.qualifiedLeads}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Qualified</p>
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
                  <DollarSign className="h-4 w-4 text-orange-500" />
                  <Activity className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.avgValue}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.4 }}
                  >
                    ${stats.avgValue.toLocaleString()}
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
          <LeadFilters
            leads={leads}
            filters={filters}
            onFiltersChange={setFilters}
            isLoading={loading}
            resultsCount={filteredLeads.length}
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
                  key={filteredLeads.length}
                  initial={{ opacity: 0.7 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      Loading leads...
                    </div>
                  ) : (
                    `${filteredLeads.length} ${filteredLeads.length === 1 ? 'lead' : 'leads'} found`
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
                    disabled={loading || filteredLeads.length === 0 || isExporting}
                  >
                    <Download className="h-3 w-3 mr-1" />
                    {isExporting ? 'Generating...' : 'Export PDF'}
                  </Button>
                </motion.div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Enhanced Leads Table */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Leads</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : filteredLeads.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No leads found matching your criteria.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lead Name</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Est. Value</TableHead>
                        <TableHead>Last Updated</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence>
                        {filteredLeads.map((lead, index) => (
                          <motion.tr
                            key={lead.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3, delay: index * 0.05 }}
                            className="group hover:bg-gray-50 transition-all duration-200"
                            whileHover={{ scale: 1.005 }}
                          >
                            <TableCell>
                              <div className="space-y-1">
                                <div className="font-medium">{lead.name}</div>
                                {lead.source && (
                                  <div className="text-xs text-muted-foreground">{lead.source}</div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="text-sm flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {lead.email}
                                </div>
                                {lead.phone && (
                                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {lead.phone}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getScoreBadgeVariant(lead.score)}>
                                {lead.score.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getStatusBadgeVariant(lead.status)}>
                                {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <span className="font-medium">
                                ${lead.estimated_value.toLocaleString()}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">
                                {new Date(lead.updated_at).toLocaleDateString()}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <LeadActionsMenu
                                  lead={lead}
                                  onView={handleLeadView}
                                  onEdit={handleLeadEdit}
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
        </motion.div>

        {/* Modals */}
        <LeadDetailsModal
          lead={selectedLead}
          open={detailsModalOpen}
          onOpenChange={setDetailsModalOpen}
          onEdit={handleLeadEdit}
        />

        <LeadModal
          lead={editLead}
          onSave={handleLeadUpdated}
          open={editModalOpen}
          onOpenChange={(open) => {
            setEditModalOpen(open);
            if (!open) {
              setEditLead(null);
            }
          }}
        />
      </motion.div>
    </>
  );
}
