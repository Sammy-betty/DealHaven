import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useDocuments, Document } from "@/hooks/useDocuments";
import { DocumentUploadModal, UploadDocumentButton } from "@/components/documents/DocumentUploadModal";
import { DocumentFilters, DocumentFilterState } from "@/components/documents/DocumentFilters";
import { DocumentActionsMenu } from "@/components/documents/DocumentActionsMenu";
import { TemplateManager } from "@/components/documents/TemplateManager";
import { ActivityFeed } from "@/components/documents/ActivityFeed";
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Edit,
  Archive,
  Plus,
  Download,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Calendar,
  Target,
  Activity,
  Zap,
} from "lucide-react";
import { format } from "date-fns";
import "@/styles/gradients.css";

export default function Documents() {
  const {
    documents,
    templates,
    activities,
    stats,
    loading,
    error,
    addDocument,
    updateDocument,
    deleteDocument,
    createFromTemplate,
    formatFileSize,
  } = useDocuments();

  const [filters, setFilters] = useState<DocumentFilterState>({});
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter and sort documents based on filters
  const filteredDocuments = useMemo(() => {
    let filtered = documents.filter(document => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        if (!document.name.toLowerCase().includes(searchLower) &&
            !document.description?.toLowerCase().includes(searchLower) &&
            !document.uploaded_by.toLowerCase().includes(searchLower) &&
            !document.tags.some(tag => tag.toLowerCase().includes(searchLower))) {
          return false;
        }
      }

      // Status filter
      if (filters.status && document.status !== filters.status) {
        return false;
      }

      // Type filter
      if (filters.type && document.type !== filters.type) {
        return false;
      }

      // Related module filter
      if (filters.related_module && document.related_module !== filters.related_module) {
        return false;
      }

      // Uploader filter
      if (filters.uploaded_by && document.uploaded_by !== filters.uploaded_by) {
        return false;
      }

      // Tags filter
      if (filters.tags && filters.tags.length > 0) {
        if (!filters.tags.some(tag => document.tags.includes(tag))) {
          return false;
        }
      }

      // Date range filter
      if (filters.date_range && (filters.date_range.from || filters.date_range.to)) {
        const docDate = new Date(document.created_at);
        if (filters.date_range.from && docDate < filters.date_range.from) {
          return false;
        }
        if (filters.date_range.to && docDate > filters.date_range.to) {
          return false;
        }
      }

      return true;
    });

    // Apply sorting
    if (filters.sortBy) {
      filtered.sort((a, b) => {
        let aValue: any = a[filters.sortBy!];
        let bValue: any = b[filters.sortBy!];

        // Handle date sorting
        if (filters.sortBy === 'created_at' || filters.sortBy === 'updated_at') {
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
        }

        // Handle string sorting
        if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        const order = filters.sortOrder === 'desc' ? -1 : 1;

        if (aValue < bValue) return -1 * order;
        if (aValue > bValue) return 1 * order;
        return 0;
      });
    }

    return filtered;
  }, [documents, filters]);

  const handleDocumentUpload = (documentData: Omit<Document, 'id' | 'created_at' | 'updated_at'>) => {
    addDocument(documentData);
    toast({
      title: "Document Uploaded",
      description: `${documentData.name} has been uploaded successfully.`,
    });
  };

  const handleDocumentEdit = (document: Document) => {
    setSelectedDocument(document);
    // In a real implementation, this would open an edit modal
    toast({
      title: "Edit Document",
      description: `Opening editor for ${document.name}`,
    });
  };

  const handleDocumentDelete = (document: Document) => {
    deleteDocument(document.id);
    toast({
      title: "Document Deleted",
      description: `${document.name} has been deleted.`,
    });
  };

  const handleDocumentStatusChange = (document: Document, status: Document['status']) => {
    updateDocument(document.id, { status });
    toast({
      title: "Status Updated",
      description: `${document.name} status changed to ${status.replace('_', ' ')}`,
    });
  };

  const handleUseTemplate = (template: any) => {
    const newDocument = createFromTemplate(template.id, {});
    if (newDocument) {
      toast({
        title: "Document Created",
        description: `New document created from ${template.name} template`,
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating documents report...",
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
      addText('Documents Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Summary Stats
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Summary Statistics', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total Documents: ${stats.totalDocuments}`, margin, yPosition);
      yPosition += 6;
      addText(`Pending Signatures: ${stats.pendingSignatures}`, margin, yPosition);
      yPosition += 6;
      addText(`Signed This Month: ${stats.signedThisMonth}`, margin, yPosition);
      yPosition += 6;
      addText(`Drafts: ${stats.drafts}`, margin, yPosition);
      yPosition += 6;
      addText(`Expiring Soon: ${stats.expiringSoon}`, margin, yPosition);
      yPosition += 15;

      // Documents Table
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Documents List', margin, yPosition);
      yPosition += 10;

      // Table Headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      addText('Name', margin, yPosition);
      addText('Type', margin + 60, yPosition);
      addText('Status', margin + 100, yPosition);
      addText('Size', margin + 140, yPosition);
      addText('Created', margin + 170, yPosition);
      yPosition += 8;

      // Table Content
      doc.setFont('helvetica', 'normal');
      filteredDocuments.forEach((document, index) => {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = margin;
        }

        addText(document.name.substring(0, 25), margin, yPosition);
        addText(document.type, margin + 60, yPosition);
        addText(document.status.replace('_', ' '), margin + 100, yPosition);
        addText(formatFileSize(document.file_size), margin + 140, yPosition);
        addText(format(new Date(document.created_at), 'MMM d'), margin + 170, yPosition);
        yPosition += 6;
      });

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      const fileName = `documents_${new Date().toISOString().split('T')[0]}.pdf`;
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

  const getStatusBadgeVariant = (status: Document["status"]) => {
    switch (status) {
      case "draft": return "outline";
      case "pending_signature": return "secondary";
      case "signed": return "default";
      case "archived": return "outline";
      case "expired": return "destructive";
      default: return "outline";
    }
  };

  const getStatusIcon = (status: Document["status"]) => {
    switch (status) {
      case "draft": return <Edit className="h-3 w-3" />;
      case "pending_signature": return <Clock className="h-3 w-3" />;
      case "signed": return <CheckCircle className="h-3 w-3" />;
      case "archived": return <Archive className="h-3 w-3" />;
      case "expired": return <AlertCircle className="h-3 w-3" />;
      default: return <FileText className="h-3 w-3" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <div className="text-muted-foreground">Loading documents...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Failed to load documents
          </h3>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo title="Documents | DealHaven CRM" description="Document management with templates, e-signature, and real-time collaboration." canonicalPath="/app/documents" />
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Document Management</h1>
          <p className="text-muted-foreground">
            Manage contracts, templates, and legal documents with e-signature workflow
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPDF}
            disabled={isExporting}
          >
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
          <UploadDocumentButton onUpload={handleDocumentUpload} />
          <DocumentUploadModal
            onUpload={handleDocumentUpload}
            trigger={
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Document
              </Button>
            }
          />
        </div>
      </div>

      {/* Animated Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mb-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Documents</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                  >
                    {stats.totalDocuments}
                  </motion.p>
                  {formatPercentageChange(stats.totalDocumentsChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <FileText className="h-4 w-4 text-blue-600" />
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
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-amber-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pending Signatures</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    {stats.pendingSignatures}
                  </motion.p>
                  {formatPercentageChange(stats.pendingSignaturesChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-orange-600" />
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
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Signed This Month</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    {stats.signedThisMonth}
                  </motion.p>
                  {formatPercentageChange(stats.signedThisMonthChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-600" />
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
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-violet-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Drafts</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                  >
                    {stats.drafts}
                  </motion.p>
                  {formatPercentageChange(stats.draftsChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Edit className="h-4 w-4 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.4 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-pink-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Expiring Soon</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                  >
                    {stats.expiringSoon}
                  </motion.p>
                  {formatPercentageChange(stats.expiringSoonChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Documents and Templates */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="documents" className="space-y-4">
            <TabsList>
              <TabsTrigger value="documents" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Documents ({documents.length})
              </TabsTrigger>
              <TabsTrigger value="templates" className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Templates ({templates.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="documents" className="space-y-4">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.3, delay: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Documents
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <DocumentFilters
                      documents={documents}
                      filters={filters}
                      onFiltersChange={setFilters}
                    />
                    
                    <div className="space-y-2">
                      <AnimatePresence mode="popLayout">
                        {filteredDocuments.map((document, index) => (
                          <motion.div
                            key={document.id}
                            layout
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.2, delay: index * 0.05 }}
                            whileHover={{ scale: 1.01, backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                            className="p-4 border rounded-lg transition-all duration-200"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <div className="p-2 rounded-lg bg-gray-100">
                                    <FileText className="h-4 w-4 text-gray-600" />
                                  </div>
                                  <div>
                                    <h3 className="font-semibold">{document.name}</h3>
                                    {document.description && (
                                      <p className="text-sm text-muted-foreground line-clamp-1">
                                        {document.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-2 mb-3">
                                  <Badge variant="outline">
                                    {document.type}
                                  </Badge>
                                  <Badge variant={getStatusBadgeVariant(document.status)}>
                                    <div className="flex items-center gap-1">
                                      {getStatusIcon(document.status)}
                                      {document.status.replace('_', ' ')}
                                    </div>
                                  </Badge>
                                  {document.tags.map(tag => (
                                    <Badge key={tag} variant="secondary" className="text-xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-2">
                                    <Users className="h-4 w-4" />
                                    {document.uploaded_by}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    {document.file_extension.toUpperCase()} • {formatFileSize(document.file_size)}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    {format(new Date(document.created_at), 'MMM d, yyyy')}
                                  </div>
                                </div>
                              </div>
                              <DocumentActionsMenu
                                document={document}
                                onEdit={handleDocumentEdit}
                                onDelete={handleDocumentDelete}
                                onStatusChange={handleDocumentStatusChange}
                              />
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {filteredDocuments.length === 0 && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-center py-12"
                        >
                          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">
                            No documents found
                          </h3>
                          <p className="text-muted-foreground mb-4">
                            {Object.keys(filters).length > 0
                              ? 'Try adjusting your filters to find what you\'re looking for.'
                              : 'Upload your first document to get started.'
                            }
                          </p>
                          <UploadDocumentButton onUpload={handleDocumentUpload} />
                        </motion.div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            <TabsContent value="templates" className="space-y-4">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.3, delay: 0.2 }}
              >
                <TemplateManager
                  templates={templates}
                  onUseTemplate={handleUseTemplate}
                />
              </motion.div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Activity Feed */}
        <div className="space-y-6">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.4 }}
          >
            <ActivityFeed activities={activities} />
          </motion.div>
        </div>
      </div>
    </>
  );
}
