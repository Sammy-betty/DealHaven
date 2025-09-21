// Lazy PDF Export functionality
import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Download, FileText, Loader2 } from 'lucide-react';

interface LazyPDFExportProps {
  data: any;
  filename?: string;
  title?: string;
  children?: React.ReactNode;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
  disabled?: boolean;
}

export function LazyPDFExport({ 
  data, 
  filename = 'export', 
  title = 'Export PDF',
  children,
  variant = "outline",
  size = "sm",
  disabled = false
}: LazyPDFExportProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = useCallback(async () => {
    try {
      setIsExporting(true);
      
      toast({
        title: "Generating PDF",
        description: "Please wait while we prepare your document...",
      });

      // Dynamically import jsPDF and html2canvas only when needed
      const [{ jsPDF }, html2canvas] = await Promise.all([
        import('jspdf'),
        import('html2canvas').then(module => module.default)
      ]);

      // Create PDF with basic layout
      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      // Add title
      pdf.setFontSize(20);
      pdf.text(title, pageWidth / 2, 30, { align: 'center' });
      
      // Add timestamp
      pdf.setFontSize(10);
      pdf.text(`Generated on: ${new Date().toLocaleString()}`, 20, 50);
      
      let yPosition = 70;

      // Add data content
      if (typeof data === 'object' && data !== null) {
        pdf.setFontSize(12);
        
        if (Array.isArray(data)) {
          // Handle array data (tables, lists)
          data.forEach((item, index) => {
            if (yPosition > pageHeight - 40) {
              pdf.addPage();
              yPosition = 30;
            }
            
            if (typeof item === 'object' && item !== null) {
              pdf.setFontSize(14);
              pdf.text(`Item ${index + 1}:`, 20, yPosition);
              yPosition += 15;
              
              pdf.setFontSize(10);
              Object.entries(item).forEach(([key, value]) => {
                if (yPosition > pageHeight - 30) {
                  pdf.addPage();
                  yPosition = 30;
                }
                pdf.text(`${key}: ${String(value)}`, 25, yPosition);
                yPosition += 10;
              });
              yPosition += 5;
            } else {
              pdf.text(`${index + 1}. ${String(item)}`, 20, yPosition);
              yPosition += 12;
            }
          });
        } else {
          // Handle object data
          Object.entries(data).forEach(([key, value]) => {
            if (yPosition > pageHeight - 30) {
              pdf.addPage();
              yPosition = 30;
            }
            pdf.text(`${key}: ${String(value)}`, 20, yPosition);
            yPosition += 12;
          });
        }
      } else {
        // Handle string or primitive data
        pdf.text(String(data), 20, yPosition);
      }

      // Save the PDF
      pdf.save(`${filename}-${new Date().toISOString().split('T')[0]}.pdf`);
      
      toast({
        title: "Export Complete",
        description: "PDF has been downloaded successfully.",
      });
      
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  }, [data, filename, title, toast]);

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleExport}
      disabled={disabled || isExporting}
    >
      {isExporting ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Download className="h-4 w-4 mr-2" />
      )}
      {isExporting ? 'Exporting...' : (children || 'Export PDF')}
    </Button>
  );
}

// Hook for programmatic PDF export
export function useLazyPDFExport() {
  const { toast } = useToast();
  
  const exportToPDF = useCallback(async (data: any, options: {
    filename?: string;
    title?: string;
    orientation?: 'portrait' | 'landscape';
  } = {}) => {
    try {
      const { filename = 'export', title = 'Export', orientation = 'portrait' } = options;
      
      // Dynamically import jsPDF only when needed
      const { jsPDF } = await import('jspdf');
      
      const pdf = new jsPDF({ orientation });
      const pageWidth = pdf.internal.pageSize.getWidth();
      
      // Add title
      pdf.setFontSize(16);
      pdf.text(title, pageWidth / 2, 30, { align: 'center' });
      
      // Add content (simplified for performance)
      pdf.setFontSize(12);
      pdf.text(JSON.stringify(data, null, 2), 20, 50);
      
      // Save
      pdf.save(`${filename}-${Date.now()}.pdf`);
      
      return { success: true };
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF.",
        variant: "destructive",
      });
      return { success: false, error };
    }
  }, [toast]);

  return { exportToPDF };
}
