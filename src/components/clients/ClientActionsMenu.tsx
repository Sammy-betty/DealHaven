// Client Actions Menu Component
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
import { Client } from '@/hooks/useClients';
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

interface ClientActionsMenuProps {
  client: Client;
  onView: (client: Client) => void;
  onEdit: (client: Client) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function ClientActionsMenu({ 
  client, 
  onView, 
  onEdit, 
  size = 'sm',
  variant = 'ghost' 
}: ClientActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const shareData = {
        title: `Client: ${client.name}`,
        text: `${client.name} - ${client.type.toUpperCase()} client with status: ${client.status}`,
        url: `${window.location.origin}/app/clients/${client.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Client information has been shared.",
        });
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Client information copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share client information.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating client profile...",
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
      addText('Client Profile', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Client Information
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      addText(client.name, margin, yPosition);
      yPosition += 15;

      // Contact Information
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Contact Information:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Email: ${client.email}`, margin + 10, yPosition);
      yPosition += 6;
      
      if (client.phone) {
        addText(`Phone: ${client.phone}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Client Details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Client Details:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Type: ${client.type.charAt(0).toUpperCase() + client.type.slice(1)}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Status: ${client.status.charAt(0).toUpperCase() + client.status.slice(1)}`, margin + 10, yPosition);
      yPosition += 6;

      // Budget information
      if (client.budget_min || client.budget_max) {
        let budgetText = 'Budget: ';
        if (client.budget_min && client.budget_max) {
          budgetText += `$${client.budget_min.toLocaleString()} - $${client.budget_max.toLocaleString()}`;
        } else if (client.budget_min) {
          budgetText += `Min: $${client.budget_min.toLocaleString()}`;
        } else if (client.budget_max) {
          budgetText += `Max: $${client.budget_max.toLocaleString()}`;
        }
        addText(budgetText, margin + 10, yPosition);
        yPosition += 6;
      }

      if (client.assigned_agent) {
        addText(`Assigned Agent: ${client.assigned_agent}`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (client.source) {
        addText(`Source: ${client.source}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Last Contact
      if (client.last_contact) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Last Contact:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        addText(new Date(client.last_contact).toLocaleDateString(), margin + 10, yPosition);
        yPosition += 10;
      }

      // Notes
      if (client.notes) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Notes:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        const splitNotes = doc.splitTextToSize(client.notes, pageWidth - margin * 2 - 20);
        doc.text(splitNotes, margin + 10, yPosition);
        yPosition += splitNotes.length * 5;
      }

      yPosition += 10;

      // Preferences
      if (client.preferred_locations && client.preferred_locations.length > 0) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Preferred Locations:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        addText(client.preferred_locations.join(', '), margin + 10, yPosition);
        yPosition += 10;
      }

      if (client.property_preferences && client.property_preferences.length > 0) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Property Preferences:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        addText(client.property_preferences.join(', '), margin + 10, yPosition);
        yPosition += 10;
      }

      // Timestamps
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      addText(`Created: ${new Date(client.created_at).toLocaleDateString()}`, margin, yPosition);
      addText(`Updated: ${new Date(client.updated_at).toLocaleDateString()}`, pageWidth - margin - 80, yPosition);

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      // Save PDF
      const fileName = `client_${client.name.replace(/[^a-zA-Z0-9]/g, '_')}_profile.pdf`;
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
    window.location.href = `mailto:${client.email}?subject=Follow up regarding your real estate needs`;
  };

  const handleCall = () => {
    if (client.phone) {
      window.location.href = `tel:${client.phone}`;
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
          onClick={() => onView(client)}
          className="cursor-pointer"
        >
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>
        
        <DropdownMenuItem
          onClick={() => onEdit(client)}
          className="cursor-pointer"
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Client
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleEmail}
          className="cursor-pointer"
        >
          <Mail className="mr-2 h-4 w-4" />
          Send Email
        </DropdownMenuItem>

        {client.phone && (
          <DropdownMenuItem
            onClick={handleCall}
            className="cursor-pointer"
          >
            <Phone className="mr-2 h-4 w-4" />
            Call Client
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleShare}
          className="cursor-pointer"
        >
          <Share className="mr-2 h-4 w-4" />
          Share Client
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
