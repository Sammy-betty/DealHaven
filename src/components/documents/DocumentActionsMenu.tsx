import { useState } from "react";
import { motion } from "framer-motion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Document } from "@/hooks/useDocuments";
import {
  MoreVertical,
  Eye,
  Edit,
  Download,
  Share,
  PenTool,
  Archive,
  Trash2,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

interface DocumentActionsMenuProps {
  document: Document;
  onEdit?: (document: Document) => void;
  onDelete?: (document: Document) => void;
  onStatusChange?: (document: Document, status: Document['status']) => void;
  onDownload?: (document: Document) => void;
  onShare?: (document: Document) => void;
  onView?: (document: Document) => void;
  className?: string;
}

export function DocumentActionsMenu({
  document,
  onEdit,
  onDelete,
  onStatusChange,
  onDownload,
  onShare,
  onView,
  className,
}: DocumentActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const handleView = () => {
    if (onView) {
      onView(document);
    } else {
      // Default view action - could open in new tab or modal
      toast({
        title: "Opening Document",
        description: `Opening ${document.name}`,
      });
    }
    setIsOpen(false);
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(document);
    } else {
      toast({
        title: "Edit Document",
        description: `Opening editor for ${document.name}`,
      });
    }
    setIsOpen(false);
  };

  const handleDownload = async () => {
    try {
      if (onDownload) {
        onDownload(document);
      } else {
        // Simulate download
        toast({
          title: "Downloading",
          description: `Downloading ${document.name}`,
        });
        
        // In a real implementation, this would trigger an actual download
        // For now, we'll simulate it
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        toast({
          title: "Download Complete",
          description: `${document.name} downloaded successfully`,
        });
      }
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Could not download the document",
        variant: "destructive",
      });
    }
    setIsOpen(false);
  };

  const handleShare = async () => {
    try {
      if (onShare) {
        onShare(document);
        setIsOpen(false);
        return;
      }

      // Check if Web Share API is available
      if (navigator.share) {
        await navigator.share({
          title: document.name,
          text: document.description || `Document: ${document.name}`,
          url: window.location.href, // In real app, this would be the document URL
        });
        
        toast({
          title: "Shared Successfully",
          description: `${document.name} has been shared`,
        });
      } else {
        // Fallback to copying link
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link Copied",
          description: "Document link copied to clipboard",
        });
      }
    } catch (error) {
      // Fallback if sharing fails
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link Copied",
          description: "Document link copied to clipboard",
        });
      } catch (clipboardError) {
        toast({
          title: "Share Failed",
          description: "Could not share the document",
          variant: "destructive",
        });
      }
    }
    setIsOpen(false);
  };

  const handleStatusChange = (newStatus: Document['status']) => {
    if (onStatusChange) {
      onStatusChange(document, newStatus);
    } else {
      toast({
        title: "Status Updated",
        description: `Document status changed to ${newStatus.replace('_', ' ')}`,
      });
    }
    setIsOpen(false);
  };

  const handleSendForSignature = () => {
    if (document.status === 'draft') {
      handleStatusChange('pending_signature');
      toast({
        title: "Sent for Signature",
        description: `${document.name} has been sent for signature`,
      });
    } else {
      toast({
        title: "Cannot Send",
        description: "Only draft documents can be sent for signature",
        variant: "destructive",
      });
    }
    setIsOpen(false);
  };

  const handleEmailDocument = () => {
    // In a real implementation, this would open an email client or modal
    toast({
      title: "Opening Email",
      description: `Composing email with ${document.name}`,
    });
    setIsOpen(false);
  };

  const handleArchive = () => {
    if (document.status !== 'archived') {
      handleStatusChange('archived');
      toast({
        title: "Document Archived",
        description: `${document.name} has been archived`,
      });
    }
    setIsOpen(false);
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(document);
    } else {
      toast({
        title: "Delete Document",
        description: `${document.name} would be deleted`,
        variant: "destructive",
      });
    }
    setIsOpen(false);
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(document.id);
      toast({
        title: "ID Copied",
        description: "Document ID copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Could not copy document ID",
        variant: "destructive",
      });
    }
    setIsOpen(false);
  };

  const getStatusIcon = (status: Document['status']) => {
    switch (status) {
      case 'draft':
        return <Edit className="h-4 w-4" />;
      case 'pending_signature':
        return <Clock className="h-4 w-4" />;
      case 'signed':
        return <CheckCircle className="h-4 w-4" />;
      case 'archived':
        return <Archive className="h-4 w-4" />;
      case 'expired':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const canSendForSignature = document.status === 'draft';
  const canArchive = document.status !== 'archived';
  const canEdit = document.status === 'draft' || document.status === 'pending_signature';

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            variant="ghost"
            size="sm"
            className={`h-8 w-8 p-0 transition-all duration-200 ${className}`}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </motion.div>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-56">
        {/* View & Edit Actions */}
        <DropdownMenuItem onClick={handleView} className="cursor-pointer">
          <Eye className="h-4 w-4 mr-2" />
          View Document
        </DropdownMenuItem>
        
        {canEdit && (
          <DropdownMenuItem onClick={handleEdit} className="cursor-pointer">
            <Edit className="h-4 w-4 mr-2" />
            Edit Document
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={handleDownload} className="cursor-pointer">
          <Download className="h-4 w-4 mr-2" />
          Download
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Status Actions */}
        {canSendForSignature && (
          <DropdownMenuItem onClick={handleSendForSignature} className="cursor-pointer">
            <PenTool className="h-4 w-4 mr-2" />
            Send for Signature
          </DropdownMenuItem>
        )}

        {document.status === 'pending_signature' && (
          <>
            <DropdownMenuItem 
              onClick={() => handleStatusChange('signed')} 
              className="cursor-pointer text-green-600"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark as Signed
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => handleStatusChange('expired')} 
              className="cursor-pointer text-red-600"
            >
              <AlertCircle className="h-4 w-4 mr-2" />
              Mark as Expired
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        {/* Communication Actions */}
        <DropdownMenuItem onClick={handleShare} className="cursor-pointer">
          <Share className="h-4 w-4 mr-2" />
          Share Document
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleEmailDocument} className="cursor-pointer">
          <Mail className="h-4 w-4 mr-2" />
          Email Document
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Management Actions */}
        {canArchive && (
          <DropdownMenuItem onClick={handleArchive} className="cursor-pointer">
            <Archive className="h-4 w-4 mr-2" />
            Archive Document
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={handleCopyId} className="cursor-pointer">
          <Copy className="h-4 w-4 mr-2" />
          Copy Document ID
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <a
            href={`/app/documents/${document.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Open in New Tab
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Status Change Submenu */}
        <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
          Change Status
        </div>
        
        {['draft', 'pending_signature', 'signed', 'archived', 'expired'].map((status) => {
          if (status === document.status) return null;
          
          const statusTyped = status as Document['status'];
          const icon = getStatusIcon(statusTyped);
          const label = status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
          
          return (
            <DropdownMenuItem
              key={status}
              onClick={() => handleStatusChange(statusTyped)}
              className="cursor-pointer pl-4"
            >
              {icon}
              <span className="ml-2">{label}</span>
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        {/* Danger Zone */}
        <DropdownMenuItem 
          onClick={handleDelete} 
          className="cursor-pointer text-red-600 focus:text-red-600"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Document
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
