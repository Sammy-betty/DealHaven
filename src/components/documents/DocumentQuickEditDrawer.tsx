import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Document } from "@/hooks/useDocuments";
import { FileText, Calendar, Clock, CheckCircle, X, Edit } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { AgentOrAbove } from "@/components/auth/RoleGuard";

const documentEditSchema = z.object({
  name: z.string().min(1, "Document name is required"),
  type: z.enum(["contract", "listing", "disclosure", "inspection", "financial", "legal", "marketing", "rental", "other"]),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  status: z.enum(["draft", "pending_signature", "signed", "archived", "expired"]),
  expires_at: z.string().optional(),
});

type DocumentEditForm = z.infer<typeof documentEditSchema>;

interface DocumentQuickEditDrawerProps {
  document: Document | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (documentId: string, updates: Partial<Document>) => Promise<void>;
}

export function DocumentQuickEditDrawer({
  document,
  open,
  onOpenChange,
  onUpdate,
}: DocumentQuickEditDrawerProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newTag, setNewTag] = useState("");

  const form = useForm<DocumentEditForm>({
    resolver: zodResolver(documentEditSchema),
    defaultValues: {
      name: document?.name || "",
      type: document?.type || "contract",
      description: document?.description || "",
      tags: document?.tags || [],
      status: document?.status || "draft",
      expires_at: document?.expires_at ? document.expires_at.split('T')[0] : "",
    },
  });

  // Reset form when document changes
  React.useEffect(() => {
    if (document) {
      form.reset({
        name: document.name,
        type: document.type,
        description: document.description || "",
        tags: document.tags || [],
        status: document.status,
        expires_at: document.expires_at ? document.expires_at.split('T')[0] : "",
      });
    }
  }, [document, form]);

  const onSubmit = async (data: DocumentEditForm) => {
    if (!document) return;

    setIsSubmitting(true);
    try {
      const updates: Partial<Document> = {
        name: data.name,
        type: data.type,
        description: data.description,
        tags: data.tags,
        status: data.status,
        expires_at: data.expires_at ? new Date(data.expires_at).toISOString() : undefined,
      };

      await onUpdate(document.id, updates);
      toast.success("Document updated successfully");
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating document:", error);
      toast.error("Failed to update document");
    } finally {
      setIsSubmitting(false);
    }
  };

  const addTag = () => {
    if (newTag.trim() && !form.getValues("tags").includes(newTag.trim())) {
      const currentTags = form.getValues("tags");
      form.setValue("tags", [...currentTags, newTag.trim()]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    const currentTags = form.getValues("tags");
    form.setValue("tags", currentTags.filter(tag => tag !== tagToRemove));
  };

  const getStatusIcon = (status: Document["status"]) => {
    switch (status) {
      case "draft": return <Edit className="h-4 w-4 text-gray-500" />;
      case "pending_signature": return <Clock className="h-4 w-4 text-orange-500" />;
      case "signed": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "archived": return <FileText className="h-4 w-4 text-blue-500" />;
      case "expired": return <X className="h-4 w-4 text-red-500" />;
    }
  };

  if (!document) return null;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh] p-0">
        <DrawerHeader className="p-6 pb-4">
          <div className="flex items-start gap-3">
            <FileText className="h-6 w-6 text-muted-foreground mt-1" />
            <div className="flex-1 min-w-0">
              <DrawerTitle className="text-left text-xl">
                Quick Edit Document
              </DrawerTitle>
              <DrawerDescription className="text-left mt-1">
                Make quick changes to document details and metadata
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <div className="px-6 pb-6 space-y-6 overflow-y-auto">
          {/* Document Overview */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="font-medium">{document.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>Created {format(new Date(document.created_at), "MMM d, yyyy")}</span>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(document.status)}
                <span className="capitalize">{document.status.replace('_', ' ')}</span>
              </div>
            </div>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Document Name</Label>
                <Input
                  id="name"
                  {...form.register("name")}
                  placeholder="Enter document name"
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select
                    value={form.watch("type")}
                    onValueChange={(value: Document["type"]) => form.setValue("type", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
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
                </div>

                <AgentOrAbove>
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={form.watch("status")}
                      onValueChange={(value: Document["status"]) => form.setValue("status", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="pending_signature">Pending Signature</SelectItem>
                        <SelectItem value="signed">Signed</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                        <SelectItem value="expired">Expired</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </AgentOrAbove>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register("description")}
                  placeholder="Brief description of the document"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expires_at">Expiration Date</Label>
                <Input
                  id="expires_at"
                  type="date"
                  {...form.register("expires_at")}
                />
              </div>
            </div>

            {/* Tags Management */}
            <div className="space-y-3">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Add a tag..."
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  Add
                </Button>
              </div>
              {form.watch("tags").length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.watch("tags").map((tag, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => removeTag(tag)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        <DrawerFooter className="flex-row justify-end gap-2 p-6 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <AgentOrAbove>
            <Button
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </AgentOrAbove>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
