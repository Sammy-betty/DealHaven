// Finance Actions Menu Components for Commissions and Invoices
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
import { Commission, Invoice } from '@/hooks/useFinance';
import { 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Share, 
  Download,
  CheckCircle,
  XCircle,
  Mail,
  DollarSign,
  AlertTriangle,
  Copy
} from 'lucide-react';

interface CommissionActionsMenuProps {
  commission: Commission;
  onEdit: (commission: Commission) => void;
  onStatusChange?: (commission: Commission, status: Commission['status']) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

interface InvoiceActionsMenuProps {
  invoice: Invoice;
  onEdit: (invoice: Invoice) => void;
  onStatusChange?: (invoice: Invoice, status: Invoice['status']) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function CommissionActionsMenu({ 
  commission, 
  onEdit,
  onStatusChange,
  size = 'sm',
  variant = 'ghost' 
}: CommissionActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const shareData = {
        title: `Commission: ${commission.deal_title}`,
        text: `Commission for ${commission.deal_title}\nClient: ${commission.client_name}\nAmount: $${commission.commission_amount.toLocaleString()}\nStatus: ${commission.status}`,
        url: `${window.location.origin}/app/finance/commission/${commission.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Commission information has been shared.",
        });
      } else {
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Commission information copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share commission information.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating commission details...",
      });

      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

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
      addText('Commission Details', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Commission Information
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      addText(commission.deal_title, margin, yPosition);
      yPosition += 15;

      // Details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText('Commission Information:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      addText(`Client: ${commission.client_name}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Agent: ${commission.agent_name}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Sale Price: $${commission.sale_price.toLocaleString()}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Commission Rate: ${(commission.commission_rate * 100).toFixed(2)}%`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Commission Amount: $${commission.commission_amount.toLocaleString()}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Status: ${commission.status.charAt(0).toUpperCase() + commission.status.slice(1)}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Due Date: ${new Date(commission.due_date).toLocaleDateString()}`, margin + 10, yPosition);
      yPosition += 6;

      if (commission.paid_date) {
        addText(`Paid Date: ${new Date(commission.paid_date).toLocaleDateString()}`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (commission.property_address) {
        yPosition += 5;
        addText(`Property: ${commission.property_address}`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (commission.notes) {
        yPosition += 10;
        doc.setFontSize(12);
        addText('Notes:', margin, yPosition);
        yPosition += 8;
        doc.setFontSize(10);
        const splitNotes = doc.splitTextToSize(commission.notes, pageWidth - margin * 2 - 20);
        doc.text(splitNotes, margin + 10, yPosition);
        yPosition += splitNotes.length * 5;
      }

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      const fileName = `commission_${commission.deal_title.replace(/[^a-zA-Z0-9]/g, '_')}_details.pdf`;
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

  const handleStatusChange = (newStatus: Commission['status']) => {
    if (onStatusChange) {
      onStatusChange(commission, newStatus);
      toast({
        title: "Status Updated",
        description: `Commission status changed to ${newStatus}`,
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
          onClick={() => onEdit(commission)}
          className="cursor-pointer"
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Commission
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {commission.status === 'pending' && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('paid')}
            className="cursor-pointer"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Mark as Paid
          </DropdownMenuItem>
        )}

        {commission.status === 'disputed' && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('paid')}
            className="cursor-pointer"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Resolve & Mark Paid
          </DropdownMenuItem>
        )}

        {(commission.status === 'pending') && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('disputed')}
            className="cursor-pointer"
          >
            <AlertTriangle className="mr-2 h-4 w-4" />
            Mark as Disputed
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleShare}
          className="cursor-pointer"
        >
          <Share className="mr-2 h-4 w-4" />
          Share Commission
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

export function InvoiceActionsMenu({ 
  invoice, 
  onEdit,
  onStatusChange,
  size = 'sm',
  variant = 'ghost' 
}: InvoiceActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const shareData = {
        title: `Invoice: ${invoice.invoice_number}`,
        text: `Invoice ${invoice.invoice_number}\nClient: ${invoice.client_name}\nAmount: $${invoice.total_amount.toLocaleString()}\nStatus: ${invoice.status}`,
        url: `${window.location.origin}/app/finance/invoice/${invoice.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Invoice information has been shared.",
        });
      } else {
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Invoice information copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share invoice information.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating invoice PDF...",
      });

      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          doc.text(String(text || ''), x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          doc.text('Error displaying text', x, y, options);
        }
      };

      // PDF Header
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      addText('INVOICE', margin, yPosition);
      addText(invoice.invoice_number, pageWidth - margin, yPosition, { align: 'right' });
      yPosition += 20;

      // Client Information
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Bill To:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(invoice.client_name, margin, yPosition);
      yPosition += 6;
      if (invoice.client_email) {
        addText(invoice.client_email, margin, yPosition);
        yPosition += 6;
      }

      // Invoice Details
      yPosition += 10;
      doc.setFontSize(12);
      addText(`Issue Date: ${new Date(invoice.issue_date).toLocaleDateString()}`, margin, yPosition);
      addText(`Due Date: ${new Date(invoice.due_date).toLocaleDateString()}`, pageWidth - margin - 80, yPosition);
      yPosition += 6;
      addText(`Payment Terms: ${invoice.payment_terms}`, margin, yPosition);
      addText(`Status: ${invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}`, pageWidth - margin - 80, yPosition);
      yPosition += 15;

      // Service Description
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Description of Services:', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const splitDescription = doc.splitTextToSize(invoice.description, pageWidth - margin * 2);
      doc.text(splitDescription, margin, yPosition);
      yPosition += splitDescription.length * 5 + 10;

      // Financial Summary
      const summaryStartY = yPosition;
      doc.setFontSize(12);
      addText('Amount:', pageWidth - margin - 100, yPosition);
      addText(`$${invoice.amount.toFixed(2)}`, pageWidth - margin, yPosition, { align: 'right' });
      yPosition += 8;

      if (invoice.tax_amount && invoice.tax_amount > 0) {
        addText('Tax:', pageWidth - margin - 100, yPosition);
        addText(`$${invoice.tax_amount.toFixed(2)}`, pageWidth - margin, yPosition, { align: 'right' });
        yPosition += 8;
      }

      // Total
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Total:', pageWidth - margin - 100, yPosition);
      addText(`$${invoice.total_amount.toFixed(2)}`, pageWidth - margin, yPosition, { align: 'right' });

      // Notes
      if (invoice.notes) {
        yPosition += 20;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        addText('Notes:', margin, yPosition);
        yPosition += 8;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const splitNotes = doc.splitTextToSize(invoice.notes, pageWidth - margin * 2);
        doc.text(splitNotes, margin, yPosition);
      }

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      const fileName = `invoice_${invoice.invoice_number.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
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

  const handleStatusChange = (newStatus: Invoice['status']) => {
    if (onStatusChange) {
      onStatusChange(invoice, newStatus);
      toast({
        title: "Status Updated",
        description: `Invoice status changed to ${newStatus}`,
      });
    }
  };

  const handleSendEmail = () => {
    if (invoice.client_email) {
      const subject = `Invoice ${invoice.invoice_number} - ${invoice.client_name}`;
      const body = `Dear ${invoice.client_name},\n\nPlease find attached invoice ${invoice.invoice_number} for the amount of $${invoice.total_amount.toFixed(2)}.\n\nDue Date: ${new Date(invoice.due_date).toLocaleDateString()}\nPayment Terms: ${invoice.payment_terms}\n\nDescription: ${invoice.description}\n\nPlease let me know if you have any questions.\n\nBest regards`;
      window.location.href = `mailto:${invoice.client_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    } else {
      toast({
        title: "No Email Address",
        description: "Client email address not available.",
        variant: "destructive",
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
          onClick={() => onEdit(invoice)}
          className="cursor-pointer"
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Invoice
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {invoice.status === 'draft' && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('sent')}
            className="cursor-pointer"
          >
            <Mail className="mr-2 h-4 w-4" />
            Mark as Sent
          </DropdownMenuItem>
        )}

        {(invoice.status === 'sent' || invoice.status === 'overdue') && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('paid')}
            className="cursor-pointer"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Mark as Paid
          </DropdownMenuItem>
        )}

        {invoice.status === 'sent' && new Date(invoice.due_date) < new Date() && (
          <DropdownMenuItem
            onClick={() => handleStatusChange('overdue')}
            className="cursor-pointer"
          >
            <AlertTriangle className="mr-2 h-4 w-4" />
            Mark as Overdue
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        {invoice.client_email && (
          <DropdownMenuItem
            onClick={handleSendEmail}
            className="cursor-pointer"
          >
            <Mail className="mr-2 h-4 w-4" />
            Email Client
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          onClick={handleShare}
          className="cursor-pointer"
        >
          <Share className="mr-2 h-4 w-4" />
          Share Invoice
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
