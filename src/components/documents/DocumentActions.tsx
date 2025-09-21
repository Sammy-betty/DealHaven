import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { 
  Eye, Download, Share, Edit, PenTool, Archive, Trash2, 
  MoreHorizontal, Copy, Send, FileCheck 
} from "lucide-react";
import { Document } from "@/hooks/useDocuments";

interface DocumentActionsProps {
  document: Document;
  onUpdateStatus: (documentId: string, status: Document["status"]) => void;
  onDelete?: (documentId: string) => void;
}

export function DocumentActions({ document, onUpdateStatus, onDelete }: DocumentActionsProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const handleView = () => {
    setPreviewOpen(true);
  };

  const handleDownload = () => {
    // Simulate download
    toast.success(`Downloaded ${document.name}`);
    // In real implementation: window.open(document.file_path)
  };

  const handleShare = () => {
    setShareOpen(true);
  };

  const handleEdit = () => {
    toast.info("Opening document editor...");
    // In real implementation: open document editor
  };

  const handleSign = () => {
    onUpdateStatus(document.id, "signed");
    toast.success("Document signed successfully!");
  };

  const handleSendForSignature = () => {
    onUpdateStatus(document.id, "pending_signature");
    toast.success("Document sent for signature!");
  };

  const handleArchive = () => {
    onUpdateStatus(document.id, "archived");
    toast.success("Document archived");
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(document.id);
      toast.success("Document deleted");
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/documents/${document.id}`);
    toast.success("Link copied to clipboard");
  };

  const canSign = document.status === "pending_signature";
  const canSendForSignature = document.status === "draft";
  const canEdit = document.status === "draft";

  return (
    <>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" onClick={handleView}>
          <Eye className="h-3 w-3" />
        </Button>
        
        <Button variant="outline" size="sm" onClick={handleDownload}>
          <Download className="h-3 w-3" />
        </Button>
        
        {canSign && (
          <Button variant="outline" size="sm" onClick={handleSign}>
            <PenTool className="h-3 w-3" />
          </Button>
        )}
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <MoreHorizontal className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleShare}>
              <Share className="h-4 w-4 mr-2" />
              Share
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={handleCopyLink}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Link
            </DropdownMenuItem>
            
            {canEdit && (
              <DropdownMenuItem onClick={handleEdit}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
            )}
            
            {canSendForSignature && (
              <DropdownMenuItem onClick={handleSendForSignature}>
                <Send className="h-4 w-4 mr-2" />
                Send for Signature
              </DropdownMenuItem>
            )}
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem onClick={handleArchive}>
              <Archive className="h-4 w-4 mr-2" />
              Archive
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={handleDelete} className="text-destructive">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Document Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-[800px] sm:max-h-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5" />
              {document.name}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center h-96 bg-muted rounded-lg">
            <div className="text-center text-muted-foreground">
              <FileCheck className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">Document Preview</p>
              <p className="text-sm">
                {document.file_extension.toUpperCase()} • {document.file_size ? `${(document.file_size / 1024).toFixed(1)} KB` : 'Unknown size'}
              </p>
              <p className="text-xs mt-2 text-muted-foreground">
                In a real implementation, this would show the document content
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share className="h-5 w-5" />
              Share Document
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Share Link</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={`${window.location.origin}/documents/${document.id}`}
                  readOnly
                  className="flex-1 px-3 py-2 border rounded-md text-sm bg-muted"
                />
                <Button variant="outline" size="sm" onClick={handleCopyLink}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Send via Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Enter email address"
                  className="flex-1 px-3 py-2 border rounded-md text-sm"
                />
                <Button size="sm">
                  <Send className="h-4 w-4 mr-2" />
                  Send
                </Button>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShareOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
