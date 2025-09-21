// Deal Actions Menu Component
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
import { Deal } from '@/hooks/useDeals';
import { 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Share, 
  Download,
  Mail,
  Phone,
  Calendar
} from 'lucide-react';

interface DealActionsMenuProps {
  deal: Deal;
  onView: (deal: Deal) => void;
  onEdit: (deal: Deal) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function DealActionsMenu({ 
  deal, 
  onView, 
  onEdit, 
  size = 'sm',
  variant = 'ghost' 
}: DealActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const shareData = {
        title: `Deal: ${deal.name}`,
        text: `${deal.name} - ${deal.stage.toUpperCase()} stage with value: $${deal.value.toLocaleString()}`,
        url: `${window.location.origin}/app/deals/${deal.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Deal information has been shared.",
        });
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Deal information copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share deal information.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating deal summary...",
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
      addText('Deal Summary', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Deal Information
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      addText(deal.name, margin, yPosition);
      yPosition += 15;

      // Deal Details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Deal Details:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Client/Lead: ${deal.lead}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Value: $${deal.value.toLocaleString()}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Stage: ${deal.stage.charAt(0).toUpperCase() + deal.stage.slice(1).replace('-', ' ')}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Status: ${deal.status.charAt(0).toUpperCase() + deal.status.slice(1).replace('-', ' ')}`, margin + 10, yPosition);
      yPosition += 6;

      if (deal.probability !== undefined) {
        addText(`Probability: ${deal.probability}%`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (deal.assigned_agent) {
        addText(`Assigned Agent: ${deal.assigned_agent}`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (deal.source) {
        addText(`Source: ${deal.source}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Timeline
      if (deal.close_date) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Timeline:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        addText(`Expected Close Date: ${new Date(deal.close_date).toLocaleDateString()}`, margin + 10, yPosition);
        yPosition += 10;
      }

      // Notes
      if (deal.notes) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Notes:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        const splitNotes = doc.splitTextToSize(deal.notes, pageWidth - margin * 2 - 20);
        doc.text(splitNotes, margin + 10, yPosition);
        yPosition += splitNotes.length * 5;
      }

      yPosition += 10;

      // Stage Progress
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Deal Progress:', margin, yPosition);
      yPosition += 8;

      const stages = ['lead', 'qualified', 'proposal', 'negotiation', 'closed-won'];
      const currentStageIndex = stages.indexOf(deal.stage);
      
      doc.setFontSize(10);
      stages.forEach((stage, index) => {
        const stageLabel = stage.charAt(0).toUpperCase() + stage.slice(1).replace('-', ' ');
        const status = index <= currentStageIndex ? '✓' : '○';
        const textStyle = index <= currentStageIndex ? 'bold' : 'normal';
        
        doc.setFont('helvetica', textStyle);
        addText(`${status} ${stageLabel}`, margin + 10, yPosition);
        yPosition += 6;
      });

      yPosition += 10;

      // Timestamps
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      addText(`Created: ${new Date(deal.created_at).toLocaleDateString()}`, margin, yPosition);
      addText(`Updated: ${new Date(deal.updated_at).toLocaleDateString()}`, pageWidth - margin - 80, yPosition);

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      // Save PDF
      const fileName = `deal_${deal.name.replace(/[^a-zA-Z0-9]/g, '_')}_summary.pdf`;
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

  const handleScheduleMeeting = () => {
    // Generate calendar event
    const startDate = new Date();
    startDate.setHours(startDate.getHours() + 1); // 1 hour from now
    const endDate = new Date(startDate);
    endDate.setHours(endDate.getHours() + 1); // 1 hour duration

    const eventTitle = `Meeting: ${deal.name}`;
    const eventDetails = `Deal discussion for ${deal.name} (${deal.lead})\nValue: $${deal.value.toLocaleString()}\nStage: ${deal.stage}`;
    
    // Create calendar URL (works with most calendar apps)
    const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventTitle)}&details=${encodeURIComponent(eventDetails)}&dates=${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z/${endDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
    
    window.open(calendarUrl, '_blank');
    
    toast({
      title: "Calendar Event",
      description: "Opening calendar to schedule meeting.",
    });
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
          onClick={() => onView(deal)}
          className="cursor-pointer"
        >
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>
        
        <DropdownMenuItem
          onClick={() => onEdit(deal)}
          className="cursor-pointer"
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Deal
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleScheduleMeeting}
          className="cursor-pointer"
        >
          <Calendar className="mr-2 h-4 w-4" />
          Schedule Meeting
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleShare}
          className="cursor-pointer"
        >
          <Share className="mr-2 h-4 w-4" />
          Share Deal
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
