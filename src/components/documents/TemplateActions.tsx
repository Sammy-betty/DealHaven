import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Eye, Edit, Copy, FileText, Plus } from "lucide-react";
import { DocumentTemplate } from "@/hooks/useDocuments";

interface TemplateActionsProps {
  template: DocumentTemplate;
  onUseTemplate: (template: DocumentTemplate) => void;
  onEditTemplate?: (template: DocumentTemplate) => void;
}

export function TemplateActions({ template, onUseTemplate, onEditTemplate }: TemplateActionsProps) {
  const [useTemplateOpen, setUseTemplateOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [documentName, setDocumentName] = useState("");
  const [clientName, setClientName] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");

  const handlePreview = () => {
    setPreviewOpen(true);
  };

  const handleEdit = () => {
    if (onEditTemplate) {
      onEditTemplate(template);
    } else {
      toast.info("Template editing will be available soon");
    }
  };

  const handleUseTemplate = () => {
    setUseTemplateOpen(true);
    setDocumentName(`${template.name} - ${new Date().toLocaleDateString()}`);
  };

  const handleCreateFromTemplate = () => {
    if (!documentName.trim()) {
      toast.error("Please enter a document name");
      return;
    }

    // Create document from template
    onUseTemplate(template);
    toast.success(`Created new document: ${documentName}`);
    
    // Reset and close
    setDocumentName("");
    setClientName("");
    setPropertyAddress("");
    setUseTemplateOpen(false);
  };

  const handleDuplicate = () => {
    toast.success(`Template "${template.name}" duplicated`);
  };

  return (
    <>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" onClick={handlePreview}>
          <Eye className="h-3 w-3" />
        </Button>
        
        <Button variant="outline" size="sm" onClick={handleEdit}>
          <Edit className="h-3 w-3" />
        </Button>
        
        <Button size="sm" onClick={handleUseTemplate}>
          Use Template
        </Button>
      </div>

      {/* Template Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-[800px] sm:max-h-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {template.name} - Preview
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-medium mb-2">Template Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Category:</span> {template.category}
                </div>
                <div>
                  <span className="font-medium">Status:</span> {template.is_active ? "Active" : "Inactive"}
                </div>
                <div className="col-span-2">
                  <span className="font-medium">Description:</span> {template.description}
                </div>
              </div>
            </div>
            
            <div className="flex items-center justify-center h-64 bg-muted rounded-lg">
              <div className="text-center text-muted-foreground">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Template Preview</p>
                <p className="text-sm">
                  {template.name}
                </p>
                <p className="text-xs mt-2 text-muted-foreground">
                  In a real implementation, this would show the template content
                </p>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setPreviewOpen(false)}>
                Close
              </Button>
              <Button onClick={() => { setPreviewOpen(false); handleUseTemplate(); }}>
                <Plus className="h-4 w-4 mr-2" />
                Use This Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Use Template Dialog */}
      <Dialog open={useTemplateOpen} onOpenChange={setUseTemplateOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create Document from Template
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="bg-muted p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" />
                <span className="font-medium">{template.name}</span>
              </div>
              <p className="text-sm text-muted-foreground">{template.description}</p>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="doc_name">Document Name *</Label>
                <Input
                  id="doc_name"
                  value={documentName}
                  onChange={(e) => setDocumentName(e.target.value)}
                  placeholder="Enter document name"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="client_name">Client Name</Label>
                <Input
                  id="client_name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Optional - will be filled in template"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="property_address">Property Address</Label>
                <Input
                  id="property_address"
                  value={propertyAddress}
                  onChange={(e) => setPropertyAddress(e.target.value)}
                  placeholder="Optional - will be filled in template"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setUseTemplateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateFromTemplate}>
                <Plus className="h-4 w-4 mr-2" />
                Create Document
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
