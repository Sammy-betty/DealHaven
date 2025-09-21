// Dynamic PDF Export Utilities - Lazy Loaded
export interface PDFExportOptions {
  filename?: string;
  title?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
  margins?: { top: number; right: number; bottom: number; left: number };
}

// Dynamically import jsPDF only when needed
export async function createPDF(options: PDFExportOptions = {}) {
  const { jsPDF } = await import('jspdf');
  
  const pdf = new jsPDF({
    orientation: options.orientation || 'portrait',
    unit: 'mm',
    format: options.format || 'a4'
  });

  return pdf;
}

// Export data as PDF table
export async function exportTableToPDF(
  data: any[],
  columns: { key: string; title: string; width?: number }[],
  options: PDFExportOptions = {}
) {
  const pdf = await createPDF(options);
  
  // Add title if provided
  if (options.title) {
    pdf.setFontSize(16);
    pdf.text(options.title, 20, 20);
  }

  // Calculate table position
  const startY = options.title ? 35 : 20;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margins = options.margins || { top: 20, right: 20, bottom: 20, left: 20 };
  
  // Table configuration
  const tableWidth = pageWidth - margins.left - margins.right;
  const colWidths = columns.map(col => col.width || (tableWidth / columns.length));
  
  let currentY = startY;
  const rowHeight = 8;
  
  // Draw headers
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  
  let currentX = margins.left;
  columns.forEach((col, index) => {
    pdf.rect(currentX, currentY, colWidths[index], rowHeight);
    pdf.text(col.title, currentX + 2, currentY + 5);
    currentX += colWidths[index];
  });
  
  currentY += rowHeight;
  
  // Draw data rows
  pdf.setFont('helvetica', 'normal');
  
  data.forEach((row, rowIndex) => {
    // Check if we need a new page
    if (currentY + rowHeight > pageHeight - margins.bottom) {
      pdf.addPage();
      currentY = margins.top;
    }
    
    currentX = margins.left;
    columns.forEach((col, colIndex) => {
      const cellValue = String(row[col.key] || '');
      pdf.rect(currentX, currentY, colWidths[colIndex], rowHeight);
      
      // Truncate text if too long
      const maxChars = Math.floor(colWidths[colIndex] / 2);
      const displayText = cellValue.length > maxChars 
        ? cellValue.substring(0, maxChars - 3) + '...'
        : cellValue;
      
      pdf.text(displayText, currentX + 2, currentY + 5);
      currentX += colWidths[colIndex];
    });
    
    currentY += rowHeight;
  });

  return pdf;
}

// Export chart/image to PDF
export async function exportChartToPDF(
  chartElement: HTMLElement,
  options: PDFExportOptions = {}
) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas')
  ]);

  const canvas = await html2canvas(chartElement, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff'
  });

  const pdf = new jsPDF({
    orientation: options.orientation || 'landscape',
    unit: 'mm',
    format: options.format || 'a4'
  });

  const imgData = canvas.toDataURL('image/png');
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  
  // Calculate image dimensions to fit page
  const imgWidth = pdfWidth - 20; // 10mm margin on each side
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  
  // Add title if provided
  if (options.title) {
    pdf.setFontSize(16);
    pdf.text(options.title, 10, 15);
    pdf.addImage(imgData, 'PNG', 10, 25, imgWidth, Math.min(imgHeight, pdfHeight - 35));
  } else {
    pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, Math.min(imgHeight, pdfHeight - 20));
  }

  return pdf;
}

// Export conversation/messages to PDF
export async function exportConversationToPDF(
  conversation: any,
  messages: any[],
  options: PDFExportOptions = {}
) {
  const pdf = await createPDF(options);
  
  // Add header
  pdf.setFontSize(16);
  pdf.text('Conversation Export', 20, 20);
  
  pdf.setFontSize(10);
  pdf.text(`Participants: ${conversation.participant_names.join(', ')}`, 20, 30);
  pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 37);
  
  let currentY = 50;
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margins = { top: 20, bottom: 20 };
  
  messages.forEach((message) => {
    // Check if we need a new page
    if (currentY > pageHeight - margins.bottom - 20) {
      pdf.addPage();
      currentY = margins.top;
    }
    
    // Message header
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${message.sender_name} - ${new Date(message.timestamp).toLocaleString()}`, 20, currentY);
    
    currentY += 7;
    
    // Message content
    pdf.setFont('helvetica', 'normal');
    const lines = pdf.splitTextToSize(message.content, 170);
    pdf.text(lines, 20, currentY);
    
    currentY += lines.length * 5 + 5;
    
    // Attachments
    if (message.attachments && message.attachments.length > 0) {
      pdf.setFont('helvetica', 'italic');
      message.attachments.forEach((attachment: any) => {
        pdf.text(`📎 ${attachment.name}`, 25, currentY);
        currentY += 5;
      });
    }
    
    currentY += 5;
  });

  return pdf;
}

// Save PDF with dynamic name
export async function savePDF(pdf: any, filename?: string) {
  const finalFilename = filename || `export-${new Date().toISOString().split('T')[0]}.pdf`;
  pdf.save(finalFilename);
}

// Comprehensive export function for different data types
export async function exportToPDF(
  data: any,
  type: 'table' | 'chart' | 'conversation' | 'custom',
  options: PDFExportOptions & { 
    columns?: any[];
    chartElement?: HTMLElement;
    messages?: any[];
    customRenderer?: (pdf: any, data: any) => void;
  } = {}
) {
  try {
    let pdf;

    switch (type) {
      case 'table':
        if (!options.columns) {
          throw new Error('Columns required for table export');
        }
        pdf = await exportTableToPDF(data, options.columns, options);
        break;
        
      case 'chart':
        if (!options.chartElement) {
          throw new Error('Chart element required for chart export');
        }
        pdf = await exportChartToPDF(options.chartElement, options);
        break;
        
      case 'conversation':
        if (!options.messages) {
          throw new Error('Messages required for conversation export');
        }
        pdf = await exportConversationToPDF(data, options.messages, options);
        break;
        
      case 'custom':
        if (!options.customRenderer) {
          throw new Error('Custom renderer required for custom export');
        }
        pdf = await createPDF(options);
        options.customRenderer(pdf, data);
        break;
        
      default:
        throw new Error(`Unknown export type: ${type}`);
    }

    await savePDF(pdf, options.filename);
    return true;
  } catch (error) {
    console.error('PDF export failed:', error);
    throw error;
  }
}
