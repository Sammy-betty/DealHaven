import React, { useState, Suspense } from "react";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Seo } from "@/components/seo/Seo";
import { VirtualizedTable, VirtualizedColumn } from "@/components/primitives/VirtualizedTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useDocuments,
  useDocumentTemplates,
  useCreateDocument,
  useUpdateDocument,
  useDeleteDocument,
  useUpdateDocumentStatus,
  formatFileSize
} from "@/hooks/useDocumentsQuery";
import { Document, DocumentTemplate } from "@/hooks/useDocuments";
import { NewDocumentDialog } from "@/components/documents/NewDocumentDialog";
import { UploadDocumentDialog } from "@/components/documents/UploadDocumentDialog";
import { DocumentActions } from "@/components/documents/DocumentActions";
import { TemplateActions } from "@/components/documents/TemplateActions";
import { DocumentQuickEditDrawer } from "@/components/documents/DocumentQuickEditDrawer";
import { DocumentPageSkeleton } from "@/components/documents/DocumentSkeleton";
import { queryClient } from "@/lib/queryClient";
import { 
  AdminOnly, 
  ManagerOrAdmin, 
  AgentOrAbove, 
  AccountantOrAbove,
  useUserRole 
} from "@/components/auth/RoleGuard";
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Archive, 
  Edit, 
  TrendingUp, 
  Plus, 
  Upload,
  MoreHorizontal,
  Eye,
  Settings
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

function DocumentsContent() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [quickEditOpen, setQuickEditOpen] = useState(false);

  const userRole = useUserRole();
  
  // TanStack Query hooks
  const { data: documents = [], isLoading: documentsLoading, error: documentsError } = useDocuments();
  const { data: templates = [], isLoading: templatesLoading } = useDocumentTemplates();
  
  // Mutations
  const createDocumentMutation = useCreateDocument();
  const updateDocumentMutation = useUpdateDocument();
  const deleteDocumentMutation = useDeleteDocument();
  const updateStatusMutation = useUpdateDocumentStatus();

  const isLoading = documentsLoading || templatesLoading;

  // Event handlers with optimistic updates
  const handleCreateDocument = async (documentData: Omit<Document, "id" | "created_at" | "updated_at">) => {
    createDocumentMutation.mutate(documentData);
  };

  const handleUploadDocument = async (documentData: Omit<Document, "id" | "created_at" | "updated_at">) => {
    createDocumentMutation.mutate(documentData);
  };

  const handleUpdateDocument = async (documentId: string, updates: Partial<Document>) => {
    updateDocumentMutation.mutate({ id: documentId, updates });
  };

  const handleDeleteDocument = async (documentId: string) => {
    deleteDocumentMutation.mutate(documentId);
  };

  const handleUpdateStatus = async (documentId: string, status: Document["status"]) => {
    updateStatusMutation.mutate({ documentId, newStatus: status });
  };

  const handleUseTemplate = (template: DocumentTemplate) => {
    toast.success(`Creating document from template: ${template.name}`);
  };

  const handleEditTemplate = (template: DocumentTemplate) => {
    toast.info(`Opening template editor for: ${template.name}`);
  };

  const handleQuickEdit = (document: Document) => {
    setSelectedDocument(document);
    setQuickEditOpen(true);
  };

  // Status and type badge helpers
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

  const getTypeBadgeVariant = (type: Document["type"]) => {
    switch (type) {
      case "contract": return "default";
      case "listing": return "secondary";
      case "disclosure": return "outline";
      case "inspection": return "destructive";
      case "financial": return "secondary";
      case "legal": return "outline";
      case "marketing": return "default";
      default: return "outline";
    }
  };

  // Filter documents
  const filteredDocuments = documents.filter(doc => {
    const statusMatch = statusFilter === "all" || doc.status === statusFilter;
    const typeMatch = typeFilter === "all" || doc.type === typeFilter;
    return statusMatch && typeMatch;
  });

  // Virtualized table columns for documents
  const documentColumns: VirtualizedColumn<Document>[] = [
    {
      key: "name",
      header: "Document",
      width: 350,
      sortable: true,
      render: (doc) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <div className="font-medium truncate">{doc.name}</div>
          </div>
          {doc.description && (
            <div className="text-xs text-muted-foreground line-clamp-1">
              {doc.description}
            </div>
          )}
          <div className="flex items-center gap-2">
            <Badge variant={getTypeBadgeVariant(doc.type)} className="text-xs">
              {doc.type}
            </Badge>
            <Badge variant={getStatusBadgeVariant(doc.status)} className="text-xs">
              <div className="flex items-center gap-1">
                {getStatusIcon(doc.status)}
                {doc.status.replace('_', ' ')}
              </div>
            </Badge>
          </div>
        </div>
      )
    },
    {
      key: "file_info",
      header: "File Info",
      width: 120,
      render: (doc) => (
        <div className="space-y-1">
          <div className="text-sm">
            {doc.file_extension.toUpperCase()} • {formatFileSize(doc.file_size)}
          </div>
          <div className="text-xs text-muted-foreground">
            v{doc.version}
          </div>
        </div>
      )
    },
    {
      key: "uploaded_by",
      header: "Uploaded By",
      width: 140,
      sortable: true,
      render: (doc) => <div className="truncate">{doc.uploaded_by}</div>
    },
    {
      key: "dates",
      header: "Important Dates",
      width: 160,
      sortable: true,
      render: (doc) => (
        <div className="space-y-1">
          <div className="text-sm">
            Created: {format(new Date(doc.created_at), "MMM d, yyyy")}
          </div>
          {doc.signed_date && (
            <div className="text-xs text-green-600">
              Signed: {format(new Date(doc.signed_date), "MMM d, yyyy")}
            </div>
          )}
          {doc.expires_at && (
            <div className="text-xs text-orange-600">
              Expires: {format(new Date(doc.expires_at), "MMM d, yyyy")}
            </div>
          )}
        </div>
      )
    },
    {
      key: "actions",
      header: "Actions",
      width: 200,
      render: (doc) => (
        <div className="flex items-center gap-1">
          <AgentOrAbove>
            <Button 
              variant="outline" 
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleQuickEdit(doc);
              }}
            >
              <Settings className="h-3 w-3" />
            </Button>
          </AgentOrAbove>
          
          <DocumentActions
            document={doc}
            onUpdateStatus={(docId, status) => handleUpdateStatus(docId, status)}
            onDelete={userRole.canDelete ? handleDeleteDocument : undefined}
          />
        </div>
      )
    }
  ];

  // Template columns
  const templateColumns: VirtualizedColumn<DocumentTemplate>[] = [
    {
      key: "name",
      header: "Template",
      render: (template) => (
        <div className="space-y-1">
          <div className="font-medium">{template.name}</div>
          <div className="text-xs text-muted-foreground">
            {template.description}
          </div>
          <Badge variant="outline" className="text-xs">
            {template.category}
          </Badge>
        </div>
      )
    },
    {
      key: "status",
      header: "Status",
      width: 100,
      render: (template) => (
        <Badge variant={template.is_active ? "default" : "outline"}>
          {template.is_active ? "Active" : "Inactive"}
        </Badge>
      )
    },
    {
      key: "created_at",
      header: "Created",
      width: 120,
      sortable: true,
      render: (template) => format(new Date(template.created_at), "MMM d, yyyy")
    },
    {
      key: "actions",
      header: "Actions",
      width: 160,
      render: (template) => (
        <TemplateActions
          template={template}
          onUseTemplate={handleUseTemplate}
          onEditTemplate={userRole.canEdit ? handleEditTemplate : undefined}
        />
      )
    }
  ];

  if (isLoading) {
    return <DocumentPageSkeleton />;
  }

  return (
    <>
      <Seo 
        title="Documents & Signing | DealHaven CRM" 
        description="Advanced document management with e-signature, versioning, and audit trail." 
        canonicalPath="/app/documents" 
      />
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Document Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage contracts, listings, and legal documents with e-signature workflow
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AgentOrAbove>
            <UploadDocumentDialog onUploadDocument={handleUploadDocument} />
            <NewDocumentDialog onCreateDocument={handleCreateDocument} />
          </AgentOrAbove>
        </div>
      </div>

      <Tabs defaultValue="documents" className="space-y-4">
        <TabsList>
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Documents ({documents.length})
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <Edit className="h-4 w-4" />
            Templates ({templates.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-4">
          {/* Document Filters */}
          <div className="flex items-center gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="pending_signature">Pending Signature</SelectItem>
                <SelectItem value="signed">Signed</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="contract">Contract</SelectItem>
                <SelectItem value="listing">Listing</SelectItem>
                <SelectItem value="disclosure">Disclosure</SelectItem>
                <SelectItem value="inspection">Inspection</SelectItem>
                <SelectItem value="financial">Financial</SelectItem>
                <SelectItem value="legal">Legal</SelectItem>
                <SelectItem value="marketing">Marketing</SelectItem>
                <SelectItem value="rental">Rental</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>

            <div className="text-sm text-muted-foreground">
              {filteredDocuments.length} documents
            </div>
          </div>

          {/* Virtualized Documents Table */}
          <VirtualizedTable
            data={filteredDocuments}
            columns={documentColumns}
            searchable
            searchPlaceholder="Search documents..."
            onRowClick={userRole.canEdit ? handleQuickEdit : undefined}
            getRowId={(doc) => doc.id}
            estimateSize={85}
          />
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          {/* Template Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-500" />
                  <div>
                    <div className="text-sm font-medium">Total Templates</div>
                    <div className="text-2xl font-bold">{templates.length}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div>
                    <div className="text-sm font-medium">Active Templates</div>
                    <div className="text-2xl font-bold">
                      {templates.filter(t => t.is_active).length}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-500" />
                  <div>
                    <div className="text-sm font-medium">Most Used</div>
                    <div className="text-sm font-bold truncate">
                      {templates.find(t => t.category === "Contracts")?.name || "Purchase Agreement"}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Virtualized Templates Table */}
          <VirtualizedTable
            data={templates}
            columns={templateColumns}
            searchable
            searchPlaceholder="Search templates..."
            getRowId={(template) => template.id}
            estimateSize={70}
          />
        </TabsContent>
      </Tabs>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mt-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-500" />
              <div>
                <div className="text-sm font-medium">Pending Signatures</div>
                <div className="text-2xl font-bold">
                  {documents.filter(d => d.status === "pending_signature").length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <div>
                <div className="text-sm font-medium">Signed This Month</div>
                <div className="text-2xl font-bold">
                  {documents.filter(d => d.status === "signed").length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Edit className="h-4 w-4 text-blue-500" />
              <div>
                <div className="text-sm font-medium">Drafts</div>
                <div className="text-2xl font-bold">
                  {documents.filter(d => d.status === "draft").length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <div>
                <div className="text-sm font-medium">Expiring Soon</div>
                <div className="text-2xl font-bold">
                  {documents.filter(d => 
                    d.expires_at && 
                    new Date(d.expires_at) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                  ).length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Edit Drawer */}
      <DocumentQuickEditDrawer
        document={selectedDocument}
        open={quickEditOpen}
        onOpenChange={setQuickEditOpen}
        onUpdate={handleUpdateDocument}
      />
    </>
  );
}

// Main component with QueryClient provider
export default function DocumentsAdvanced() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<DocumentPageSkeleton />}>
        <DocumentsContent />
      </Suspense>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
