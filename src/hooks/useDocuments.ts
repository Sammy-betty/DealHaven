import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { useClients } from "./useClients";
import { useLeads } from "./useLeads";
import { useDeals } from "./useDeals";
import { useFinance } from "./useFinance";
import { useTeam } from "./useTeam";

export interface Document {
  id: string;
  name: string;
  description?: string;
  type: "contract" | "listing" | "disclosure" | "inspection" | "financial" | "legal" | "marketing" | "other";
  status: "draft" | "pending_signature" | "signed" | "archived" | "expired";
  file_url?: string;
  file_size: number;
  file_extension: string;
  version: number;
  uploaded_by: string;
  uploaded_by_id: string;
  related_module: "deal" | "client" | "lead" | "finance" | "property" | null;
  related_id?: string;
  signers?: DocumentSigner[];
  signed_date?: string;
  expires_at?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface DocumentSigner {
  id: string;
  name: string;
  email: string;
  signed_at?: string;
  signed_ip?: string;
  status: "pending" | "signed" | "declined";
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  category: "contract" | "listing" | "disclosure" | "inspection" | "financial" | "legal" | "marketing" | "other";
  content: string;
  fields: TemplateField[];
  is_active: boolean;
  usage_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TemplateField {
  id: string;
  name: string;
  type: "text" | "date" | "number" | "signature" | "checkbox";
  placeholder?: string;
  required: boolean;
  default_value?: string;
}

export interface DocumentActivity {
  id: string;
  document_id: string;
  document_name: string;
  action: "created" | "uploaded" | "signed" | "archived" | "shared" | "template_used";
  user_name: string;
  user_id: string;
  details?: string;
  timestamp: string;
}

export interface DocumentStats {
  totalDocuments: number;
  pendingSignatures: number;
  signedThisMonth: number;
  drafts: number;
  expiringSoon: number;
  totalDocumentsChange: number;
  pendingSignaturesChange: number;
  signedThisMonthChange: number;
  draftsChange: number;
  expiringSoonChange: number;
  avgSigningTime: number;
  completionRate: number;
  totalTemplates: number;
  activeTemplates: number;
}

export interface DocumentsState {
  documents: Document[];
  templates: DocumentTemplate[];
  activities: DocumentActivity[];
  stats: DocumentStats;
  loading: boolean;
  error: string | null;
}

export function useDocuments() {
  const [state, setState] = useState<DocumentsState>({
    documents: [],
    templates: [],
    activities: [],
    stats: {
      totalDocuments: 0,
      pendingSignatures: 0,
      signedThisMonth: 0,
      drafts: 0,
      expiringSoon: 0,
      totalDocumentsChange: 0,
      pendingSignaturesChange: 0,
      signedThisMonthChange: 0,
      draftsChange: 0,
      expiringSoonChange: 0,
      avgSigningTime: 0,
      completionRate: 0,
      totalTemplates: 0,
      activeTemplates: 0,
    },
    loading: true,
    error: null,
  });

  const { user } = useAuth();
  const clients = useClients();
  const leads = useLeads();
  const deals = useDeals();
  const finance = useFinance();
  const team = useTeam();

  useEffect(() => {
    const loadDocumentsData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const now = new Date();
        
        // Mock document templates
        const mockTemplates: DocumentTemplate[] = [
          {
            id: "template-1",
            name: "Purchase Agreement",
            description: "Standard real estate purchase agreement template",
            category: "contract",
            content: "Purchase Agreement Template Content...",
            fields: [
              { id: "buyer_name", name: "Buyer Name", type: "text", required: true, placeholder: "Enter buyer name" },
              { id: "seller_name", name: "Seller Name", type: "text", required: true, placeholder: "Enter seller name" },
              { id: "purchase_price", name: "Purchase Price", type: "number", required: true, placeholder: "Enter amount" },
              { id: "closing_date", name: "Closing Date", type: "date", required: true },
              { id: "buyer_signature", name: "Buyer Signature", type: "signature", required: true },
              { id: "seller_signature", name: "Seller Signature", type: "signature", required: true },
            ],
            is_active: true,
            usage_count: 45,
            created_by: "System",
            created_at: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "template-2",
            name: "Listing Agreement",
            description: "Exclusive listing agreement for properties",
            category: "listing",
            content: "Listing Agreement Template Content...",
            fields: [
              { id: "owner_name", name: "Property Owner", type: "text", required: true },
              { id: "property_address", name: "Property Address", type: "text", required: true },
              { id: "listing_price", name: "Listing Price", type: "number", required: true },
              { id: "commission_rate", name: "Commission Rate", type: "number", required: true, default_value: "6" },
              { id: "listing_period", name: "Listing Period", type: "date", required: true },
              { id: "owner_signature", name: "Owner Signature", type: "signature", required: true },
            ],
            is_active: true,
            usage_count: 32,
            created_by: "System",
            created_at: new Date(now.getTime() - 80 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "template-3",
            name: "Property Disclosure",
            description: "Seller property disclosure statement",
            category: "disclosure",
            content: "Property Disclosure Template Content...",
            fields: [
              { id: "property_address", name: "Property Address", type: "text", required: true },
              { id: "known_defects", name: "Known Defects", type: "checkbox", required: false },
              { id: "recent_repairs", name: "Recent Repairs", type: "text", required: false },
              { id: "disclosure_date", name: "Disclosure Date", type: "date", required: true },
              { id: "seller_signature", name: "Seller Signature", type: "signature", required: true },
            ],
            is_active: true,
            usage_count: 28,
            created_by: "System",
            created_at: new Date(now.getTime() - 70 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "template-4",
            name: "Commission Agreement",
            description: "Agent commission agreement template",
            category: "financial",
            content: "Commission Agreement Template Content...",
            fields: [
              { id: "agent_name", name: "Agent Name", type: "text", required: true },
              { id: "deal_amount", name: "Deal Amount", type: "number", required: true },
              { id: "commission_rate", name: "Commission Rate", type: "number", required: true },
              { id: "payment_terms", name: "Payment Terms", type: "text", required: true },
              { id: "agent_signature", name: "Agent Signature", type: "signature", required: true },
            ],
            is_active: true,
            usage_count: 18,
            created_by: "System",
            created_at: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "template-5",
            name: "Inspection Report",
            description: "Property inspection checklist and report",
            category: "inspection",
            content: "Inspection Report Template Content...",
            fields: [
              { id: "inspector_name", name: "Inspector Name", type: "text", required: true },
              { id: "inspection_date", name: "Inspection Date", type: "date", required: true },
              { id: "property_condition", name: "Property Condition", type: "text", required: true },
              { id: "recommendations", name: "Recommendations", type: "text", required: false },
              { id: "inspector_signature", name: "Inspector Signature", type: "signature", required: true },
            ],
            is_active: true,
            usage_count: 22,
            created_by: "System",
            created_at: new Date(now.getTime() - 50 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock documents (simplified for initial load)
        const mockDocuments: Document[] = [
          {
            id: "doc-1",
            name: "Purchase Agreement - 123 Oak Street",
            description: "Purchase agreement for the Oak Street property deal",
            type: "contract",
            status: "signed",
            file_size: 2456789,
            file_extension: "pdf",
            version: 3,
            uploaded_by: "Sarah Johnson",
            uploaded_by_id: "user-1",
            related_module: "deal",
            related_id: "deal-1",
            signers: [
              {
                id: "signer-1",
                name: "John Smith",
                email: "john.smith@email.com",
                signed_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                status: "signed"
              }
            ],
            signed_date: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            tags: ["high-priority", "closed-deal"],
            created_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          },
          // Add more documents...
        ];

        // Calculate stats
        const stats: DocumentStats = {
          totalDocuments: 8,
          pendingSignatures: 2,
          signedThisMonth: 3,
          drafts: 1,
          expiringSoon: 2,
          totalDocumentsChange: 12.5,
          pendingSignaturesChange: -8.3,
          signedThisMonthChange: 25.7,
          draftsChange: -15.2,
          expiringSoonChange: 5.1,
          avgSigningTime: 2.3,
          completionRate: 87.5,
          totalTemplates: mockTemplates.length,
          activeTemplates: mockTemplates.filter(t => t.is_active).length,
        };

        setState({
          documents: mockDocuments,
          templates: mockTemplates,
          activities: [],
          stats,
          loading: false,
          error: null,
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load documents data'
        }));
      }
    };

    loadDocumentsData();
  }, [user]);

  const addDocument = (newDocument: Omit<Document, 'id' | 'created_at' | 'updated_at'>) => {
    const document: Document = {
      ...newDocument,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => ({
      ...prev,
      documents: [document, ...prev.documents]
    }));

    return document;
  };

  const updateDocument = (id: string, updates: Partial<Document>) => {
    setState(prev => ({
      ...prev,
      documents: prev.documents.map(doc => 
        doc.id === id 
          ? { ...doc, ...updates, updated_at: new Date().toISOString() }
          : doc
      )
    }));
  };

  const deleteDocument = (id: string) => {
    setState(prev => ({
      ...prev,
      documents: prev.documents.filter(doc => doc.id !== id)
    }));
  };

  const createFromTemplate = (templateId: string, data: Record<string, any>) => {
    const template = state.templates.find(t => t.id === templateId);
    if (!template) return null;

    const document: Document = {
      id: Date.now().toString(),
      name: `${template.name} - ${new Date().toLocaleDateString()}`,
      description: `Created from ${template.name} template`,
      type: template.category,
      status: "draft",
      file_size: 0,
      file_extension: "pdf",
      version: 1,
      uploaded_by: user?.name || "Unknown",
      uploaded_by_id: user?.id || "unknown",
      related_module: null,
      tags: ["from-template"],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      documents: [document, ...prev.documents],
      templates: prev.templates.map(t => 
        t.id === templateId 
          ? { ...t, usage_count: t.usage_count + 1 }
          : t
      )
    }));

    return document;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return {
    ...state,
    addDocument,
    updateDocument,
    deleteDocument,
    createFromTemplate,
    formatFileSize,
    clients,
    leads,
    deals,
    finance,
    team,
  };
}
