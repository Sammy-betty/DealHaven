// Appointment Actions Menu Component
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
import { Appointment } from '@/hooks/useAppointments';
import { 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Share, 
  Download,
  Calendar,
  Phone,
  Mail,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface AppointmentActionsMenuProps {
  appointment: Appointment;
  onView: (appointment: Appointment) => void;
  onEdit: (appointment: Appointment) => void;
  onStatusChange?: (appointment: Appointment, status: Appointment['status']) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function AppointmentActionsMenu({ 
  appointment, 
  onView, 
  onEdit,
  onStatusChange,
  size = 'sm',
  variant = 'ghost' 
}: AppointmentActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const appointmentDate = new Date(appointment.start_time).toLocaleDateString();
      const appointmentTime = new Date(appointment.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      const shareData = {
        title: `Appointment: ${appointment.title}`,
        text: `${appointment.title} with ${appointment.client_name}\nDate: ${appointmentDate} at ${appointmentTime}\nLocation: ${appointment.location || appointment.property_address || 'TBD'}`,
        url: `${window.location.origin}/app/calendar/${appointment.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Appointment information has been shared.",
        });
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Appointment information copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share appointment information.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating appointment details...",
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
      addText('Appointment Details', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Appointment Information
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      addText(appointment.title, margin, yPosition);
      yPosition += 15;

      // Basic Details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Appointment Information:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Client: ${appointment.client_name}`, margin + 10, yPosition);
      yPosition += 6;
      
      if (appointment.client_phone) {
        addText(`Phone: ${appointment.client_phone}`, margin + 10, yPosition);
        yPosition += 6;
      }
      
      if (appointment.client_email) {
        addText(`Email: ${appointment.client_email}`, margin + 10, yPosition);
        yPosition += 6;
      }

      addText(`Type: ${appointment.appointment_type.charAt(0).toUpperCase() + appointment.appointment_type.slice(1)}`, margin + 10, yPosition);
      yPosition += 6;
      
      addText(`Status: ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}`, margin + 10, yPosition);
      yPosition += 6;

      if (appointment.assigned_agent) {
        addText(`Assigned Agent: ${appointment.assigned_agent}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Date and Time
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Schedule:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      const startDate = new Date(appointment.start_time);
      const endDate = new Date(appointment.end_time);
      
      addText(`Date: ${startDate.toLocaleDateString()}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Start Time: ${startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`End Time: ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, margin + 10, yPosition);
      yPosition += 6;
      
      if (appointment.duration) {
        addText(`Duration: ${appointment.duration} minutes`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 5;

      // Location
      if (appointment.location || appointment.property_address) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Location:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        if (appointment.location) {
          addText(`Location: ${appointment.location}`, margin + 10, yPosition);
          yPosition += 6;
        }
        if (appointment.property_address) {
          addText(`Property: ${appointment.property_address}`, margin + 10, yPosition);
          yPosition += 6;
        }
        yPosition += 5;
      }

      // Related Information
      if (appointment.related_property || appointment.related_client) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Related Information:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        if (appointment.related_property) {
          addText(`Related Property: ${appointment.related_property}`, margin + 10, yPosition);
          yPosition += 6;
        }
        if (appointment.related_client) {
          addText(`Related Client: ${appointment.related_client}`, margin + 10, yPosition);
          yPosition += 6;
        }
        yPosition += 5;
      }

      // Notes
      if (appointment.notes) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        addText('Notes:', margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        const splitNotes = doc.splitTextToSize(appointment.notes, pageWidth - margin * 2 - 20);
        doc.text(splitNotes, margin + 10, yPosition);
        yPosition += splitNotes.length * 5;
      }

      yPosition += 10;

      // Timestamps
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      addText(`Created: ${new Date(appointment.created_at).toLocaleDateString()}`, margin, yPosition);
      addText(`Updated: ${new Date(appointment.updated_at).toLocaleDateString()}`, pageWidth - margin - 80, yPosition);

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      // Save PDF
      const fileName = `appointment_${appointment.title.replace(/[^a-zA-Z0-9]/g, '_')}_details.pdf`;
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

  const handleAddToCalendar = () => {
    const startDate = new Date(appointment.start_time);
    const endDate = new Date(appointment.end_time);
    
    const eventTitle = appointment.title;
    const eventDetails = `${appointment.title} with ${appointment.client_name}\n\nType: ${appointment.appointment_type}\nStatus: ${appointment.status}${appointment.notes ? `\n\nNotes: ${appointment.notes}` : ''}`;
    const location = appointment.location || appointment.property_address || '';
    
    // Create calendar URL (works with most calendar apps)
    const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventTitle)}&details=${encodeURIComponent(eventDetails)}&location=${encodeURIComponent(location)}&dates=${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z/${endDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
    
    window.open(calendarUrl, '_blank');
    
    toast({
      title: "Calendar Event",
      description: "Opening calendar to add appointment.",
    });
  };

  const handleCall = () => {
    if (appointment.client_phone) {
      window.location.href = `tel:${appointment.client_phone}`;
    } else {
      toast({
        title: "No Phone Number",
        description: "Client phone number not available.",
        variant: "destructive",
      });
    }
  };

  const handleEmail = () => {
    if (appointment.client_email) {
      const subject = `Regarding your appointment: ${appointment.title}`;
      const body = `Hi ${appointment.client_name},\n\nI wanted to follow up regarding your ${appointment.appointment_type} appointment scheduled for ${new Date(appointment.start_time).toLocaleDateString()} at ${new Date(appointment.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.\n\nPlease let me know if you have any questions.\n\nBest regards`;
      window.location.href = `mailto:${appointment.client_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    } else {
      toast({
        title: "No Email Address",
        description: "Client email address not available.",
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = (newStatus: Appointment['status']) => {
    if (onStatusChange) {
      onStatusChange(appointment, newStatus);
      toast({
        title: "Status Updated",
        description: `Appointment status changed to ${newStatus}`,
      });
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
          onClick={() => onView(appointment)}
          className="cursor-pointer"
        >
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>
        
        <DropdownMenuItem
          onClick={() => onEdit(appointment)}
          className="cursor-pointer"
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Appointment
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {appointment.status === 'scheduled' && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('confirmed')}
            className="cursor-pointer"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Mark Confirmed
          </DropdownMenuItem>
        )}

        {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('completed')}
            className="cursor-pointer"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Mark Completed
          </DropdownMenuItem>
        )}

        {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('cancelled')}
            className="cursor-pointer"
          >
            <XCircle className="mr-2 h-4 w-4" />
            Cancel Appointment
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleAddToCalendar}
          className="cursor-pointer"
        >
          <Calendar className="mr-2 h-4 w-4" />
          Add to Calendar
        </DropdownMenuItem>

        {appointment.client_phone && (
          <DropdownMenuItem
            onClick={handleCall}
            className="cursor-pointer"
          >
            <Phone className="mr-2 h-4 w-4" />
            Call Client
          </DropdownMenuItem>
        )}

        {appointment.client_email && (
          <DropdownMenuItem
            onClick={handleEmail}
            className="cursor-pointer"
          >
            <Mail className="mr-2 h-4 w-4" />
            Email Client
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleShare}
          className="cursor-pointer"
        >
          <Share className="mr-2 h-4 w-4" />
          Share Appointment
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
