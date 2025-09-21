import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useFinance, Commission, Invoice } from "@/hooks/useFinance";
import { CommissionModal, AddCommissionButton } from "@/components/finance/CommissionModal";
import { InvoiceModal, AddInvoiceButton } from "@/components/finance/InvoiceModal";
import { CommissionActionsMenu, InvoiceActionsMenu } from "@/components/finance/FinanceActionsMenu";
import { CommissionFilters, InvoiceFilters, CommissionFilterState, InvoiceFilterState } from "@/components/finance/FinanceFilters";
import {
  DollarSign, 
  TrendingUp, 
  FileText, 
  Plus, 
  Download,
  Activity,
  Zap,
  Target,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import "@/styles/gradients.css";

export default function Finance() {
  const { 
    commissions, 
    invoices, 
    revenueData, 
    stats, 
    loading, 
    error,
    addCommission,
    updateCommission,
    addInvoice,
    updateInvoice
  } = useFinance();
  
  const [commissionFilters, setCommissionFilters] = useState<CommissionFilterState>({});
  const [invoiceFilters, setInvoiceFilters] = useState<InvoiceFilterState>({});
  const [selectedCommission, setSelectedCommission] = useState<Commission | null>(null);
  const [editCommission, setEditCommission] = useState<Commission | null>(null);
  const [editCommissionModalOpen, setEditCommissionModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null);
  const [editInvoiceModalOpen, setEditInvoiceModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter commissions based on filters
  const filteredCommissions = useMemo(() => {
    return commissions.filter(commission => {
      if (commissionFilters.search) {
        const searchLower = commissionFilters.search.toLowerCase();
        if (!commission.deal_title.toLowerCase().includes(searchLower) &&
            !commission.client_name.toLowerCase().includes(searchLower) &&
            !commission.agent_name.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      if (commissionFilters.status && commissionFilters.status !== 'all' && commission.status !== commissionFilters.status) {
        return false;
      }

      if (commissionFilters.agent && commission.agent_name !== commissionFilters.agent) {
        return false;
      }

      if (commissionFilters.minAmount && commission.commission_amount < commissionFilters.minAmount) {
        return false;
      }

      if (commissionFilters.maxAmount && commission.commission_amount > commissionFilters.maxAmount) {
        return false;
      }

      return true;
    });
  }, [commissions, commissionFilters]);

  // Filter invoices based on filters
  const filteredInvoices = useMemo(() => {
    return invoices.filter(invoice => {
      if (invoiceFilters.search) {
        const searchLower = invoiceFilters.search.toLowerCase();
        if (!invoice.client_name.toLowerCase().includes(searchLower) &&
            !invoice.invoice_number.toLowerCase().includes(searchLower) &&
            !invoice.description.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      if (invoiceFilters.status && invoiceFilters.status !== 'all' && invoice.status !== invoiceFilters.status) {
        return false;
      }

      if (invoiceFilters.minAmount && invoice.total_amount < invoiceFilters.minAmount) {
        return false;
      }

      if (invoiceFilters.maxAmount && invoice.total_amount > invoiceFilters.maxAmount) {
        return false;
      }

      return true;
    });
  }, [invoices, invoiceFilters]);

  const handleCommissionAdded = (commissionData: Omit<Commission, 'id' | 'created_at' | 'updated_at'>) => {
    addCommission(commissionData);
  };

  const handleCommissionUpdated = (commissionData: Omit<Commission, 'id' | 'created_at' | 'updated_at'>) => {
    if (editCommission) {
      updateCommission(editCommission.id, commissionData);
      setEditCommission(null);
      setEditCommissionModalOpen(false);
    }
  };

  const handleCommissionEdit = (commission: Commission) => {
    setEditCommission(commission);
    setEditCommissionModalOpen(true);
  };

  const handleCommissionStatusChange = (commission: Commission, status: Commission['status']) => {
    updateCommission(commission.id, { status });
  };

  const handleInvoiceAdded = (invoiceData: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => {
    addInvoice(invoiceData);
  };

  const handleInvoiceUpdated = (invoiceData: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => {
    if (editInvoice) {
      updateInvoice(editInvoice.id, invoiceData);
      setEditInvoice(null);
      setEditInvoiceModalOpen(false);
    }
  };

  const handleInvoiceEdit = (invoice: Invoice) => {
    setEditInvoice(invoice);
    setEditInvoiceModalOpen(true);
  };

  const handleInvoiceStatusChange = (invoice: Invoice, status: Invoice['status']) => {
    updateInvoice(invoice.id, { status });
  };

  const handleExportCommissionsPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating commissions report...",
      });

      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          doc.text(String(text || ''), x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          doc.text('Error displaying text', x, y, options);
        }
      };

      // PDF Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      addText('Commissions Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Summary Stats
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Summary', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total Commissions: ${filteredCommissions.length}`, margin, yPosition);
      yPosition += 6;
      const totalAmount = filteredCommissions.reduce((sum, c) => sum + c.commission_amount, 0);
      addText(`Total Value: $${totalAmount.toLocaleString()}`, margin, yPosition);
      yPosition += 15;

      // Table Headers
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      addText('Deal', margin, yPosition);
      addText('Client', margin + 60, yPosition);
      addText('Amount', margin + 120, yPosition);
      addText('Status', margin + 160, yPosition);
      yPosition += 8;

      // Table Content
      doc.setFont('helvetica', 'normal');
      filteredCommissions.forEach((commission, index) => {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = margin;
        }

        addText(commission.deal_title.substring(0, 20), margin, yPosition);
        addText(commission.client_name.substring(0, 15), margin + 60, yPosition);
        addText(`$${commission.commission_amount.toLocaleString()}`, margin + 120, yPosition);
        addText(commission.status, margin + 160, yPosition);
        yPosition += 6;
      });

      const fileName = `commissions_report_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

      toast({
        title: "Export Complete",
        description: `Downloaded ${fileName}`,
      });

    } catch (error) {
      console.error('PDF export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportInvoicesPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating invoices report...",
      });

      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          doc.text(String(text || ''), x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          doc.text('Error displaying text', x, y, options);
        }
      };

      // PDF Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      addText('Invoices Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Summary Stats
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Summary', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total Invoices: ${filteredInvoices.length}`, margin, yPosition);
      yPosition += 6;
      const totalAmount = filteredInvoices.reduce((sum, i) => sum + i.total_amount, 0);
      addText(`Total Value: $${totalAmount.toLocaleString()}`, margin, yPosition);
      yPosition += 15;

      // Table Headers
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      addText('Invoice #', margin, yPosition);
      addText('Client', margin + 50, yPosition);
      addText('Amount', margin + 110, yPosition);
      addText('Status', margin + 150, yPosition);
      yPosition += 8;

      // Table Content
      doc.setFont('helvetica', 'normal');
      filteredInvoices.forEach((invoice, index) => {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = margin;
        }

        addText(invoice.invoice_number, margin, yPosition);
        addText(invoice.client_name.substring(0, 15), margin + 50, yPosition);
        addText(`$${invoice.total_amount.toLocaleString()}`, margin + 110, yPosition);
        addText(invoice.status, margin + 150, yPosition);
        yPosition += 6;
      });

      const fileName = `invoices_report_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

      toast({
        title: "Export Complete",
        description: `Downloaded ${fileName}`,
      });

    } catch (error) {
      console.error('PDF export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "paid": return "default";
      case "pending": return "outline";
      case "sent": return "secondary";
      case "disputed": return "destructive";
      case "draft": return "outline";
      case "overdue": return "destructive";
      case "cancelled": return "destructive";
      default: return "outline";
    }
  };

  const formatPercentageChange = (change: number) => {
    const isPositive = change >= 0;
    const icon = isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />;
    const color = isPositive ? "text-green-600" : "text-red-600";
    
    return (
      <div className={`flex items-center gap-1 text-xs ${color}`}>
        {icon}
        {Math.abs(change).toFixed(1)}%
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading finance data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">Error loading finance data: {error}</div>
      </div>
    );
  }

  return (
    <>
      <Seo title="Finance | DealHaven CRM" description="Invoices, billing, commissions and payment integrations." canonicalPath="/app/finance" />
      
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Finance Dashboard</h1>
        <div className="flex items-center gap-2">
          <AddCommissionButton onSave={handleCommissionAdded} />
          <AddInvoiceButton onSave={handleInvoiceAdded} />
        </div>
      </div>

      {/* Animated Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-orange-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Commissions Pending</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                  >
                    ${stats.commissionsPending.toLocaleString()}
                  </motion.p>
                  {formatPercentageChange(stats.commissionsPendingChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Commissions Paid</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    ${stats.commissionsPaid.toLocaleString()}
                  </motion.p>
                  {formatPercentageChange(stats.commissionsPaidChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <Target className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-rose-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Outstanding Invoices</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    ${stats.outstandingInvoices.toLocaleString()}
                  </motion.p>
                  {formatPercentageChange(stats.outstandingInvoicesChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                  <FileText className="h-4 w-4 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                  >
                    ${stats.monthlyRevenue.toLocaleString()}
                  </motion.p>
                  {formatPercentageChange(stats.monthlyRevenueChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Revenue Chart */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.4 }}
        className="mb-6"
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Revenue Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80 w-full">
              {/* Simple bar chart visualization */}
              <div className="flex items-end justify-between h-full gap-2">
                {revenueData.map((data, index) => (
                  <motion.div
                    key={data.month}
                    initial={{ height: 0 }}
                    animate={{ height: `${(data.revenue / Math.max(...revenueData.map(d => d.revenue))) * 100}%` }}
                    transition={{ duration: 0.8, delay: index * 0.1 }}
                    className="flex-1 bg-gradient-to-t from-blue-500 to-blue-600 rounded-t-sm min-h-[20px] relative group"
                  >
                    <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      ${(data.revenue / 1000).toFixed(0)}K
                    </div>
                    <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-muted-foreground">
                      {data.month.slice(0, 3)}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs for Commissions and Invoices */}
      <Tabs defaultValue="commissions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="commissions" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Commissions
          </TabsTrigger>
          <TabsTrigger value="invoices" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Invoices
          </TabsTrigger>
        </TabsList>

        <TabsContent value="commissions">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Commission Tracking</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCommissionsPDF}
                  disabled={isExporting}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isExporting ? 'Exporting...' : 'Export PDF'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <CommissionFilters
                commissions={commissions}
                filters={commissionFilters}
                onFiltersChange={setCommissionFilters}
              />
              
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deal</TableHead>
                      <TableHead>Sale Price</TableHead>
                      <TableHead>Rate</TableHead>
                      <TableHead>Commission</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {filteredCommissions.map((commission, index) => (
                        <motion.tr
                          key={commission.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.2, delay: index * 0.05 }}
                          whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                          className="border-b transition-colors"
                        >
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium">{commission.deal_title}</div>
                              <div className="text-xs text-muted-foreground">{commission.client_name}</div>
                            </div>
                          </TableCell>
                          <TableCell>${commission.sale_price.toLocaleString()}</TableCell>
                          <TableCell>{(commission.commission_rate * 100).toFixed(1)}%</TableCell>
                          <TableCell>
                            <div className="font-medium">${commission.commission_amount.toLocaleString()}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(commission.status)}>
                              {commission.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(commission.due_date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <CommissionActionsMenu
                              commission={commission}
                              onEdit={handleCommissionEdit}
                              onStatusChange={handleCommissionStatusChange}
                            />
                          </TableCell>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Invoice Management</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportInvoicesPDF}
                  disabled={isExporting}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {isExporting ? 'Exporting...' : 'Export PDF'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <InvoiceFilters
                invoices={invoices}
                filters={invoiceFilters}
                onFiltersChange={setInvoiceFilters}
              />
              
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {filteredInvoices.map((invoice, index) => (
                        <motion.tr
                          key={invoice.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.2, delay: index * 0.05 }}
                          whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                          className="border-b transition-colors"
                        >
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium">{invoice.client_name}</div>
                              <div className="text-xs text-muted-foreground">{invoice.invoice_number}</div>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">{invoice.description}</TableCell>
                          <TableCell>
                            <div className="font-medium">${invoice.total_amount.toLocaleString()}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(invoice.status)}>
                              {invoice.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(invoice.due_date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <InvoiceActionsMenu
                              invoice={invoice}
                              onEdit={handleInvoiceEdit}
                              onStatusChange={handleInvoiceStatusChange}
                            />
                          </TableCell>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Modals */}
      <CommissionModal
        commission={editCommission}
        onSave={handleCommissionUpdated}
        open={editCommissionModalOpen}
        onOpenChange={setEditCommissionModalOpen}
      />

      <InvoiceModal
        invoice={editInvoice}
        onSave={handleInvoiceUpdated}
        open={editInvoiceModalOpen}
        onOpenChange={setEditInvoiceModalOpen}
      />
    </>
  );
}
