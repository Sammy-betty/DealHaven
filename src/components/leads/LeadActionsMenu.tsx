// Lead Actions Menu Component
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Lead } from '@/hooks/useLeads';
import { 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Share, 
  Download,
  Mail,
  Phone,
  MessageSquare
} from 'lucide-react';

interface LeadActionsMenuProps {
  lead: Lead;
  onView: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function LeadActionsMenu({ 
  lead, 
  onView, 
  onEdit, 
  size = 'sm',
  variant = 'ghost' 
}: LeadActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const shareData = {
        title: `Lead: ${lead.name}`,
        text: `${lead.name} - ${lead.score.toUpperCase()} lead with estimated value of $${lead.estimated_value.toLocaleString()}`,
        url: `${window.location.origin}/app/leads/${lead.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Lead information has been shared.",
        });
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Lead information copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share lead information.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating lead report...",
      });

      // Dynamic import for PDF generation
      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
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

      // PDF Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      addText('Lead Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Lead Information
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      addText(lead.name, margin, yPosition);
      yPosition += 15;

      // Contact Information
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Contact Information:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Email: ${lead.email}`, margin + 10, yPosition);
      yPosition += 6;
      
      if (lead.phone) {
        addText(`Phone: ${lead.phone}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Lead Details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Lead Details:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Score: ${lead.score.toUpperCase()}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Status: ${lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Estimated Value: $${lead.estimated_value.toLocaleString()}`, margin + 10, yPosition);
      yPosition += 6;

      if (lead.source) {
        addText(`Source: ${lead.source}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Notes
      if (lead.notes) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Notes:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        const splitNotes = doc.splitTextToSize(lead.notes, pageWidth - margin * 2 - 20);
        doc.text(splitNotes, margin + 10, yPosition);
        yPosition += splitNotes.length * 5;
      }

      yPosition += 10;

      // Timestamps
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      addText(`Created: ${new Date(lead.created_at).toLocaleDateString()}`, margin, yPosition);
      addText(`Updated: ${new Date(lead.updated_at).toLocaleDateString()}`, pageWidth - margin - 80, yPosition);

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      // Save PDF
      const fileName = `lead_${lead.name.replace(/[^a-zA-Z0-9]/g, '_')}_report.pdf`;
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

  const handleEmail = () => {
    window.location.href = `mailto:${lead.email}?subject=Follow up regarding your inquiry`;
  };

  const handleCall = () => {
    if (lead.phone) {
      window.location.href = `tel:${lead.phone}`;
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            variant={variant}
            size={size}
            className="h-8 w-8 p-0 transition-all duration-200 hover:bg-gray-100"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Open menu</span>
          </Button>
        </motion.div>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem
          onClick={() => onView(lead)}
          className="cursor-pointer"
        >
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>
        
        <DropdownMenuItem
          onClick={() => onEdit(lead)}
          className="cursor-pointer"
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Lead
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleEmail}
          className="cursor-pointer"
        >
          <Mail className="mr-2 h-4 w-4" />
          Send Email
        </DropdownMenuItem>

        {lead.phone && (
          <DropdownMenuItem
            onClick={handleCall}
            className="cursor-pointer"
          >
            <Phone className="mr-2 h-4 w-4" />
            Call Lead
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleShare}
          className="cursor-pointer"
        >
          <Share className="mr-2 h-4 w-4" />
          Share Lead
        </DropdownMenuItem>
        
        <DropdownMenuItem
          onClick={handleExportPDF}
          className="cursor-pointer"
          disabled={isExporting}
        >
          <Download className="mr-2 h-4 w-4" />
          {isExporting ? 'Generating PDF...' : 'Export PDF'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
