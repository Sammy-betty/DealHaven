import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useClients, Client } from "@/hooks/useClients";
import { ClientModal } from "@/components/clients/ClientModal";
import { ClientDetailsModal } from "@/components/clients/ClientDetailsModal";
import { ClientActionsMenu } from "@/components/clients/ClientActionsMenu";
import { ClientFilters, ClientFilterState } from "@/components/clients/ClientFilters";
import { 
  Users, 
  UserCheck, 
  Building, 
  DollarSign, 
  Plus,
  Mail,
  Phone,
  Download,
  Activity,
  Zap,
  Target,
  TrendingUp
} from "lucide-react";
import "@/styles/gradients.css";

export default function Clients() {
  const { clients, loading, stats, addClient, updateClient, deleteClient, getClientById } = useClients();
  const [filters, setFilters] = useState<ClientFilterState>({});
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter clients based on current filters
  const filteredClients = useMemo(() => {
    let filtered = [...clients];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(client =>
        client.name.toLowerCase().includes(searchLower) ||
        client.email.toLowerCase().includes(searchLower) ||
        (client.notes && client.notes.toLowerCase().includes(searchLower))
      );
    }

    if (filters.type && filters.type !== 'all') {
      filtered = filtered.filter(client => client.type === filters.type);
    }

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(client => client.status === filters.status);
    }

    if (filters.agent && filters.agent !== 'all') {
      if (filters.agent === 'unassigned') {
        filtered = filtered.filter(client => !client.assigned_agent);
      } else {
        filtered = filtered.filter(client => client.assigned_agent === filters.agent);
      }
    }

    return filtered;
  }, [clients, filters]);

  // Handle client actions
  const handleClientAdded = (clientData: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => {
    const newClient = addClient(clientData);
    toast({
      title: "Client Created",
      description: `${newClient.name} has been added to your clients.`,
    });
  };

  const handleClientUpdated = (clientData: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => {
    if (editClient) {
      updateClient(editClient.id, clientData);
      setEditClient(null);
      setEditModalOpen(false);
      toast({
        title: "Client Updated",
        description: `${clientData.name} has been updated successfully.`,
      });
    }
  };

  const handleClientView = (client: Client) => {
    setSelectedClient(client);
    setDetailsModalOpen(true);
  };

  const handleClientEdit = (client: Client) => {
    setEditClient(client);
    setEditModalOpen(true);
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating Export",
        description: "Creating clients report...",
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
      addText('Clients Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Report metadata
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const reportDate = new Date().toLocaleDateString();
      const totalClients = filteredClients.length;
      addText(`Generated: ${reportDate}`, margin, yPosition);
      addText(`Total Clients: ${totalClients}`, pageWidth - margin - 60, yPosition);
      yPosition += 15;

      // Applied filters
      const activeFilters = [];
      if (filters.search) activeFilters.push(`Search: "${filters.search}"`);
      if (filters.type && filters.type !== 'all') activeFilters.push(`Type: ${filters.type}`);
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

      // Clients list
      if (filteredClients.length === 0) {
        doc.setFontSize(12);
        addText('No clients found.', pageWidth / 2, yPosition, { align: 'center' });
      } else {
        filteredClients.forEach((client, index) => {
          addPageIfNeeded(50);

          // Client name
          doc.setFontSize(12);
          doc.setFont('helvetica', 'bold');
          addText(`${index + 1}. ${client.name}`, margin, yPosition);
          yPosition += 8;

          // Client details
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          addText(`Email: ${client.email}`, margin + 10, yPosition);
          yPosition += 6;
          
          if (client.phone) {
            addText(`Phone: ${client.phone}`, margin + 10, yPosition);
            yPosition += 6;
          }
          
          addText(`Type: ${client.type.toUpperCase()}`, margin + 10, yPosition);
          addText(`Status: ${client.status}`, margin + 80, yPosition);
          yPosition += 6;
          
          // Budget
          if (client.budget_min || client.budget_max) {
            let budgetText = 'Budget: ';
            if (client.budget_min && client.budget_max) {
              budgetText += `$${client.budget_min.toLocaleString()} - $${client.budget_max.toLocaleString()}`;
            } else if (client.budget_min) {
              budgetText += `Min: $${client.budget_min.toLocaleString()}`;
            } else if (client.budget_max) {
              budgetText += `Max: $${client.budget_max.toLocaleString()}`;
            }
            addText(budgetText, margin + 10, yPosition);
            yPosition += 6;
          }

          if (client.assigned_agent) {
            addText(`Agent: ${client.assigned_agent}`, margin + 10, yPosition);
            yPosition += 6;
          }

          if (client.notes) {
            const truncatedNotes = client.notes.length > 100 ? client.notes.substring(0, 100) + '...' : client.notes;
            addText(`Notes: ${truncatedNotes}`, margin + 10, yPosition);
            yPosition += 6;
          }

          // Separator
          if (index < filteredClients.length - 1) {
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
      doc.save('clients-report.pdf');

      toast({
        title: "Export Complete",
        description: `Downloaded clients-report.pdf with ${totalClients} clients`,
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

  const getTypeBadgeVariant = (type: string) => {
    switch (type?.toLowerCase()) {
      case "buyer": return "default";
      case "seller": return "secondary";
      case "both": return "outline";
      case "investor": return "destructive";
      case "renter": return "outline";
      default: return "outline";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active": return "default";
      case "potential": return "secondary";
      case "inactive": return "outline";
      case "closed": return "destructive";
      default: return "outline";
    }
  };

  return (
    <>
      <Seo title="Clients | DealHaven CRM" description="Manage client profiles, activity, KYC, and linked deals." canonicalPath="/app/clients" />
      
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
              Client Management
            </motion.h1>
            <p className="text-muted-foreground">Manage client profiles and track interactions in real-time</p>
          </div>
          
          {/* Add New Client Button */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <ClientModal
              onSave={handleClientAdded}
              trigger={
                <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Client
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
                    key={stats.addedThisWeek}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {stats.addedThisWeek}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Add Client</p>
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
                    key={stats.totalClients}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                  >
                    {stats.totalClients}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Total Clients</p>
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
                  <UserCheck className="h-4 w-4 text-purple-500" />
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.activeClients}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                  >
                    {stats.activeClients}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Active Clients</p>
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
                  <Building className="h-4 w-4 text-red-500" />
                  <Target className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="mt-2">
                  <motion.p 
                    className="text-2xl font-bold"
                    key={stats.buyers}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                  >
                    {stats.buyers}
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Buyers</p>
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
                    key={stats.avgBudget}
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.4 }}
                  >
                    ${(stats.avgBudget / 1000).toFixed(0)}K
                  </motion.p>
                  <p className="text-xs text-muted-foreground">Avg Budget</p>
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
          <ClientFilters
            clients={clients}
            filters={filters}
            onFiltersChange={setFilters}
            isLoading={loading}
            resultsCount={filteredClients.length}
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
                  key={filteredClients.length}
                  initial={{ opacity: 0.7 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      Loading clients...
                    </div>
                  ) : (
                    `${filteredClients.length} ${filteredClients.length === 1 ? 'client' : 'clients'} found`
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
                    disabled={loading || filteredClients.length === 0 || isExporting}
                  >
                    <Download className="h-3 w-3 mr-1" />
                    {isExporting ? 'Generating...' : 'Export PDF'}
                  </Button>
                </motion.div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Enhanced Clients Table */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Clients</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : filteredClients.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No clients found matching your criteria.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Budget</TableHead>
                        <TableHead>Agent</TableHead>
                        <TableHead>Last Contact</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence>
                        {filteredClients.map((client, index) => (
                          <motion.tr
                            key={client.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3, delay: index * 0.05 }}
                            className="group hover:bg-gray-50 transition-all duration-200"
                            whileHover={{ scale: 1.005 }}
                          >
                            <TableCell>
                              <div className="space-y-1">
                                <div className="font-medium">{client.name}</div>
                                <div className="text-sm flex items-center gap-1 text-muted-foreground">
                                  <Mail className="h-3 w-3" />
                                  {client.email}
                                </div>
                                {client.phone && (
                                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {client.phone}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getTypeBadgeVariant(client.type)}>
                                {client.type.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={getStatusBadgeVariant(client.status)}>
                                {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {client.budget_min || client.budget_max ? (
                                <div className="text-sm font-medium">
                                  {client.budget_min && client.budget_max
                                    ? `$${client.budget_min.toLocaleString()} - $${client.budget_max.toLocaleString()}`
                                    : client.budget_min
                                    ? `Min: $${client.budget_min.toLocaleString()}`
                                    : `Max: $${client.budget_max?.toLocaleString()}`}
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-sm">—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <span className="text-sm">
                                {client.assigned_agent || 'Unassigned'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">
                                {client.last_contact ? new Date(client.last_contact).toLocaleDateString() : 'No contact'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <ClientActionsMenu
                                  client={client}
                                  onView={handleClientView}
                                  onEdit={handleClientEdit}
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
        <ClientDetailsModal
          client={selectedClient}
          open={detailsModalOpen}
          onOpenChange={setDetailsModalOpen}
          onEdit={handleClientEdit}
        />

        <ClientModal
          client={editClient}
          onSave={handleClientUpdated}
          open={editModalOpen}
          onOpenChange={(open) => {
            setEditModalOpen(open);
            if (!open) {
              setEditClient(null);
            }
          }}
        />
      </motion.div>
    </>
  );
}
