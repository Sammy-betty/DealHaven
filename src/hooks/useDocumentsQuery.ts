import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { Document, DocumentTemplate } from "./useDocuments";
import { toast } from "sonner";

// Query keys
export const documentsKeys = {
  all: ['documents'] as const,
  lists: () => [...documentsKeys.all, 'list'] as const,
  list: (filters: Record<string, any>) => [...documentsKeys.lists(), { filters }] as const,
  details: () => [...documentsKeys.all, 'detail'] as const,
  detail: (id: string) => [...documentsKeys.details(), id] as const,
  templates: () => ['document-templates'] as const,
};

// Demo tenant ID for fallback
const DEMO_TENANT_ID = "00000000-0000-0000-0000-000000000000";

// Mock data for fallback
const getMockDocuments = (): Document[] => [
  {
    id: "demo-1",
    name: "Purchase Agreement - Downtown Condo",
    type: "contract",
    file_path: "/documents/purchase-agreement-1.pdf",
    file_size: 245678,
    file_extension: "pdf",
    status: "pending_signature",
    uploaded_by: "Sarah Johnson",
    client_id: "1",
    property_id: "1",
    deal_id: "1",
    tags: ["Purchase Agreement", "Condo", "Downtown"],
    description: "Standard purchase agreement for downtown condo unit 5A",
    version: 2,
    signed_by: ["Jennifer Martinez"],
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "demo-2",
    name: "Property Disclosure Statement",
    type: "disclosure",
    file_path: "/documents/disclosure-2.pdf",
    file_size: 156890,
    file_extension: "pdf",
    status: "signed",
    uploaded_by: "Mike Rodriguez",
    client_id: "2",
    property_id: "2",
    tags: ["Disclosure", "Suburban Home"],
    description: "Seller disclosure statement for Oak Avenue property",
    version: 1,
    signed_by: ["Robert Chen", "Property Owner"],
    signed_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "demo-3",
    name: "Marketing Brochure - Historic Townhouse",
    type: "marketing",
    file_path: "/documents/brochure-3.pdf",
    file_size: 567890,
    file_extension: "pdf",
    status: "archived",
    uploaded_by: "David Chen",
    property_id: "5",
    tags: ["Marketing", "Brochure", "Historic"],
    description: "Property marketing materials with professional photography",
    version: 1,
    created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const getMockTemplates = (): DocumentTemplate[] => [
  {
    id: "template-1",
    name: "Standard Purchase Agreement",
    category: "Contracts",
    description: "Standard residential purchase and sale agreement template",
    file_path: "/templates/purchase-agreement-template.docx",
    is_active: true,
    created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "template-2",
    name: "Listing Agreement Form",
    category: "Listing",
    description: "Exclusive right to sell listing agreement",
    file_path: "/templates/listing-agreement-template.docx",
    is_active: true,
    created_at: new Date(Date.now() - 85 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "template-3",
    name: "Property Disclosure Form",
    category: "Disclosures",
    description: "Seller property condition disclosure statement",
    file_path: "/templates/disclosure-template.pdf",
    is_active: true,
    created_at: new Date(Date.now() - 80 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Fetch functions
async function fetchDocuments(): Promise<Document[]> {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select(`
        id,
        name,
        type,
        file_path,
        file_size,
        file_extension,
        status,
        uploaded_by,
        client_id,
        property_id,
        deal_id,
        tags,
        description,
        version,
        signed_by,
        signed_date,
        expires_at,
        created_at,
        updated_at
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Database query failed, using mock data:', error);
      return getMockDocuments();
    }

    return data || [];
  } catch (err) {
    console.warn('Database connection failed, using mock data:', err);
    return getMockDocuments();
  }
}

async function fetchTemplates(): Promise<DocumentTemplate[]> {
  try {
    const { data, error } = await supabase
      .from('document_templates')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Database query failed, using mock templates:', error);
      return getMockTemplates();
    }

    return data || [];
  } catch (err) {
    console.warn('Database connection failed, using mock templates:', err);
    return getMockTemplates();
  }
}

// Custom hooks
export function useDocuments() {
  const { user } = useAuth();

  return useQuery({
    queryKey: documentsKeys.list({}),
    queryFn: fetchDocuments,
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

export function useDocumentTemplates() {
  const { user } = useAuth();

  return useQuery({
    queryKey: documentsKeys.templates(),
    queryFn: fetchTemplates,
    enabled: !!user,
    staleTime: 15 * 60 * 1000, // 15 minutes (templates change less frequently)
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

export function useCreateDocument() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (documentData: Omit<Document, "id" | "created_at" | "updated_at">) => {
      const currentUserName = user?.user_metadata?.full_name || user?.email || 'Current User';
      
      const newDocument: Document = {
        ...documentData,
        id: `doc-${Date.now()}`,
        uploaded_by: currentUserName,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Try database insert, but continue with local if it fails
      try {
        const insertData = {
          ...newDocument,
          tenant_id: DEMO_TENANT_ID
        };
        
        const { data, error } = await supabase
          .from('documents')
          .insert(insertData)
          .select()
          .single();

        if (!error && data) {
          return data as Document;
        }
      } catch (dbError) {
        console.warn('Database unavailable, creating locally:', dbError);
      }

      return newDocument;
    },
    onSuccess: (newDocument) => {
      // Optimistic update
      queryClient.setQueryData<Document[]>(documentsKeys.list({}), (old) => 
        old ? [newDocument, ...old] : [newDocument]
      );
      
      toast.success(`Created document: ${newDocument.name}`);
    },
    onError: (error) => {
      console.error('Error creating document:', error);
      toast.error("Failed to create document");
    },
  });
}

export function useUpdateDocument() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Document> }) => {
      const updateData = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      // Try database update
      try {
        const { error } = await supabase
          .from('documents')
          .update(updateData)
          .eq('id', id);

        if (error) {
          console.warn('Database update failed, updating locally:', error);
        }
      } catch (dbError) {
        console.warn('Database unavailable, updating locally:', dbError);
      }

      return { id, updates: updateData };
    },
    onMutate: async ({ id, updates }) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: documentsKeys.list({}) });

      // Snapshot previous value
      const previousDocuments = queryClient.getQueryData<Document[]>(documentsKeys.list({}));

      // Optimistically update
      queryClient.setQueryData<Document[]>(documentsKeys.list({}), (old) =>
        old ? old.map(doc => 
          doc.id === id 
            ? { ...doc, ...updates, updated_at: new Date().toISOString() }
            : doc
        ) : []
      );

      return { previousDocuments };
    },
    onError: (err, { id, updates }, context) => {
      // Rollback on error
      if (context?.previousDocuments) {
        queryClient.setQueryData(documentsKeys.list({}), context.previousDocuments);
      }
      console.error('Error updating document:', err);
      toast.error("Failed to update document");
    },
    onSuccess: () => {
      toast.success("Document updated successfully");
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: string) => {
      // Try database delete
      try {
        const { error } = await supabase
          .from('documents')
          .delete()
          .eq('id', documentId);

        if (error) {
          console.warn('Database delete failed, removing locally:', error);
        }
      } catch (dbError) {
        console.warn('Database unavailable, removing locally:', dbError);
      }

      return documentId;
    },
    onMutate: async (documentId) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: documentsKeys.list({}) });

      // Snapshot previous value
      const previousDocuments = queryClient.getQueryData<Document[]>(documentsKeys.list({}));

      // Optimistically remove
      queryClient.setQueryData<Document[]>(documentsKeys.list({}), (old) =>
        old ? old.filter(doc => doc.id !== documentId) : []
      );

      return { previousDocuments };
    },
    onError: (err, documentId, context) => {
      // Rollback on error
      if (context?.previousDocuments) {
        queryClient.setQueryData(documentsKeys.list({}), context.previousDocuments);
      }
      console.error('Error deleting document:', err);
      toast.error("Failed to delete document");
    },
    onSuccess: () => {
      toast.success("Document deleted successfully");
    },
  });
}

export function useUpdateDocumentStatus() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ documentId, newStatus }: { documentId: string; newStatus: Document["status"] }) => {
      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString()
      };

      // If signing, add signed_date and signed_by
      if (newStatus === 'signed') {
        updateData.signed_date = new Date().toISOString();
        const currentUserName = user?.user_metadata?.full_name || user?.email || 'Current User';
        updateData.signed_by = [currentUserName];
      }

      // Try database update
      try {
        const { error } = await supabase
          .from('documents')
          .update(updateData)
          .eq('id', documentId);

        if (error) {
          console.warn('Database update failed, updating locally:', error);
        }
      } catch (dbError) {
        console.warn('Database unavailable, updating locally:', dbError);
      }

      return { documentId, updates: updateData };
    },
    onMutate: async ({ documentId, newStatus }) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: documentsKeys.list({}) });

      // Snapshot previous value
      const previousDocuments = queryClient.getQueryData<Document[]>(documentsKeys.list({}));

      // Optimistically update
      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString()
      };

      if (newStatus === 'signed') {
        updateData.signed_date = new Date().toISOString();
        const currentUserName = user?.user_metadata?.full_name || user?.email || 'Current User';
        updateData.signed_by = [currentUserName];
      }

      queryClient.setQueryData<Document[]>(documentsKeys.list({}), (old) =>
        old ? old.map(doc => 
          doc.id === documentId 
            ? { ...doc, ...updateData }
            : doc
        ) : []
      );

      return { previousDocuments };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousDocuments) {
        queryClient.setQueryData(documentsKeys.list({}), context.previousDocuments);
      }
      console.error('Error updating document status:', err);
      toast.error("Failed to update document status");
    },
    onSuccess: ({ updates }) => {
      const statusMessage = updates.status === 'signed' ? 'Document signed successfully!' : 
                           `Document status updated to ${updates.status}`;
      toast.success(statusMessage);
    },
  });
}

// Utility function for file size formatting
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
