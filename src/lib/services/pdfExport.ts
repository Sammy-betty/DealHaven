// PDF Export Service for Real Estate Brochures
import { Property } from '@/hooks/useProperties';
import { generateQRCodeUrl } from './sharing';

export interface BrandingConfig {
  companyName: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  website: string;
  phone: string;
  email: string;
  address: string;
}

export interface PDFExportOptions {
  branding?: BrandingConfig;
  includeQRCode?: boolean;
  includeMap?: boolean;
  includeImageGallery?: boolean;
  customFooter?: string;
  pageOrientation?: 'portrait' | 'landscape';
}

// Default branding configuration
const DEFAULT_BRANDING: BrandingConfig = {
  companyName: 'DealHaven CRM',
  primaryColor: '#2563eb',
  secondaryColor: '#64748b',
  website: 'https://dealhaven.com',
  phone: '(555) 123-4567',
  email: 'info@dealhaven.com',
  address: '123 Business St, Suite 100, Seattle, WA 98101'
};

export class PDFExportService {
  private static branding: BrandingConfig = DEFAULT_BRANDING;

  // Set custom branding
  static setBranding(branding: Partial<BrandingConfig>) {
    this.branding = { ...DEFAULT_BRANDING, ...branding };
  }

  // Generate property brochure PDF
  static async generatePropertyBrochure(
    property: Property, 
    options: PDFExportOptions = {}
  ): Promise<Blob> {
    const {
      branding = this.branding,
      includeQRCode = true,
      includeMap = true,
      includeImageGallery = true,
      customFooter,
      pageOrientation = 'portrait'
    } = options;

    // Create HTML template for PDF generation
    const htmlContent = this.generateHTMLTemplate(property, {
      branding,
      includeQRCode,
      includeMap,
      includeImageGallery,
      customFooter,
      pageOrientation
    });

    // In a real implementation, you would use a PDF generation library
    // like puppeteer, jsPDF, or a server-side service
    // For now, we'll create a mock PDF blob
    return this.createMockPDF(htmlContent, property);
  }

  // Generate HTML template for PDF
  private static generateHTMLTemplate(
    property: Property, 
    options: Required<PDFExportOptions>
  ): string {
    const { branding, includeQRCode, includeMap, includeImageGallery } = options;
    
    const address = property.addressLine2 
      ? `${property.addressLine1}, ${property.addressLine2}`
      : property.addressLine1;
    
    const fullAddress = `${address}, ${property.city}, ${property.stateOrRegion} ${property.postalCode || ''}`.trim();
    
    const priceFormatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(property.price);

    const qrCodeUrl = includeQRCode ? generateQRCodeUrl(property, 150) : '';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${property.title} - Property Brochure</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            background: white;
        }
        
        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid ${branding.primaryColor};
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        
        .company-info {
            flex: 1;
        }
        
        .company-name {
            font-size: 24px;
            font-weight: bold;
            color: ${branding.primaryColor};
            margin-bottom: 5px;
        }
        
        .company-tagline {
            color: ${branding.secondaryColor};
            font-size: 14px;
        }
        
        .logo {
            max-height: 60px;
            max-width: 150px;
        }
        
        .hero-section {
            margin-bottom: 30px;
        }
        
        .property-title {
            font-size: 32px;
            font-weight: bold;
            color: ${branding.primaryColor};
            margin-bottom: 10px;
            line-height: 1.2;
        }
        
        .property-address {
            font-size: 18px;
            color: ${branding.secondaryColor};
            margin-bottom: 15px;
        }
        
        .price-badge {
            background: ${branding.primaryColor};
            color: white;
            padding: 15px 25px;
            font-size: 28px;
            font-weight: bold;
            border-radius: 8px;
            display: inline-block;
            margin-bottom: 20px;
        }
        
        .quick-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
            gap: 15px;
            margin-bottom: 30px;
        }
        
        .stat-item {
            text-align: center;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid ${branding.primaryColor};
        }
        
        .stat-value {
            font-size: 24px;
            font-weight: bold;
            color: ${branding.primaryColor};
        }
        
        .stat-label {
            font-size: 12px;
            color: ${branding.secondaryColor};
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .main-content {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }
        
        .description-section h3 {
            color: ${branding.primaryColor};
            font-size: 20px;
            margin-bottom: 15px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 5px;
        }
        
        .description {
            font-size: 16px;
            line-height: 1.8;
            margin-bottom: 25px;
        }
        
        .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 8px;
        }
        
        .feature-item {
            background: #f1f5f9;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 14px;
            border-left: 3px solid ${branding.primaryColor};
        }
        
        .sidebar {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            height: fit-content;
        }
        
        .qr-section {
            text-align: center;
            margin-bottom: 25px;
        }
        
        .qr-code {
            max-width: 120px;
            margin: 10px auto;
            border: 1px solid #e5e7eb;
            border-radius: 4px;
        }
        
        .property-details {
            margin-bottom: 25px;
        }
        
        .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        
        .detail-row:last-child {
            border-bottom: none;
        }
        
        .detail-label {
            font-weight: 600;
            color: ${branding.secondaryColor};
        }
        
        .detail-value {
            font-weight: bold;
            color: #333;
        }
        
        .image-gallery {
            margin: 30px 0;
        }
        
        .gallery-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 10px;
        }
        
        .gallery-image {
            width: 100%;
            height: 150px;
            object-fit: cover;
            border-radius: 4px;
            border: 1px solid #e5e7eb;
        }
        
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid ${branding.primaryColor};
            background: #f8f9fa;
            padding: 25px;
            border-radius: 8px;
        }
        
        .agent-info {
            display: grid;
            grid-template-columns: auto 1fr auto;
            gap: 20px;
            align-items: center;
        }
        
        .agent-details h4 {
            color: ${branding.primaryColor};
            font-size: 18px;
            margin-bottom: 5px;
        }
        
        .contact-info {
            text-align: right;
            font-size: 14px;
            color: ${branding.secondaryColor};
        }
        
        .contact-info div {
            margin-bottom: 3px;
        }
        
        .disclaimer {
            font-size: 10px;
            color: #666;
            text-align: center;
            margin-top: 20px;
            line-height: 1.4;
        }
        
        @media print {
            .container {
                max-width: none;
                padding: 15px;
            }
            
            body {
                print-color-adjust: exact;
                -webkit-print-color-adjust: exact;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <header class="header">
            <div class="company-info">
                <div class="company-name">${branding.companyName}</div>
                <div class="company-tagline">Premium Real Estate Services</div>
            </div>
            ${branding.logo ? `<img src="${branding.logo}" alt="${branding.companyName}" class="logo">` : ''}
        </header>
        
        <!-- Hero Section -->
        <section class="hero-section">
            <h1 class="property-title">${property.title}</h1>
            <div class="property-address">${fullAddress}</div>
            <div class="price-badge">${priceFormatted}${property.listing_type === 'rent' ? '/month' : ''}</div>
        </section>
        
        <!-- Quick Stats -->
        <section class="quick-stats">
            ${property.bedrooms ? `
            <div class="stat-item">
                <div class="stat-value">${property.bedrooms}</div>
                <div class="stat-label">Bedrooms</div>
            </div>
            ` : ''}
            ${property.bathrooms ? `
            <div class="stat-item">
                <div class="stat-value">${property.bathrooms}</div>
                <div class="stat-label">Bathrooms</div>
            </div>
            ` : ''}
            ${property.sqft || property.square_feet ? `
            <div class="stat-item">
                <div class="stat-value">${(property.sqft || property.square_feet || 0).toLocaleString()}</div>
                <div class="stat-label">Square Feet</div>
            </div>
            ` : ''}
            ${property.lot_size ? `
            <div class="stat-item">
                <div class="stat-value">${property.lot_size.toLocaleString()}</div>
                <div class="stat-label">Lot Size</div>
            </div>
            ` : ''}
            ${property.year_built ? `
            <div class="stat-item">
                <div class="stat-value">${property.year_built}</div>
                <div class="stat-label">Year Built</div>
            </div>
            ` : ''}
        </section>
        
        <!-- Main Content -->
        <div class="main-content">
            <div class="description-section">
                ${property.description ? `
                <h3>Property Description</h3>
                <div class="description">${property.description}</div>
                ` : ''}
                
                ${property.features && property.features.length > 0 ? `
                <h3>Features & Amenities</h3>
                <div class="features-grid">
                    ${property.features.map(feature => `<div class="feature-item">${feature}</div>`).join('')}
                </div>
                ` : ''}
            </div>
            
            <div class="sidebar">
                ${includeQRCode ? `
                <div class="qr-section">
                    <h4 style="color: ${branding.primaryColor}; margin-bottom: 10px;">View Online</h4>
                    <img src="${qrCodeUrl}" alt="QR Code" class="qr-code">
                    <div style="font-size: 12px; color: ${branding.secondaryColor};">Scan for more details</div>
                </div>
                ` : ''}
                
                <div class="property-details">
                    <h4 style="color: ${branding.primaryColor}; margin-bottom: 15px;">Property Details</h4>
                    <div class="detail-row">
                        <span class="detail-label">Property Type:</span>
                        <span class="detail-value">${property.property_type.charAt(0).toUpperCase() + property.property_type.slice(1)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Status:</span>
                        <span class="detail-value">${property.status.charAt(0).toUpperCase() + property.status.slice(1)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Listing Type:</span>
                        <span class="detail-value">${property.listing_type.charAt(0).toUpperCase() + property.listing_type.slice(1)}</span>
                    </div>
                    ${property.mls_number ? `
                    <div class="detail-row">
                        <span class="detail-label">MLS #:</span>
                        <span class="detail-value">${property.mls_number}</span>
                    </div>
                    ` : ''}
                    <div class="detail-row">
                        <span class="detail-label">Listed:</span>
                        <span class="detail-value">${new Date(property.listing_date).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        </div>
        
        ${includeImageGallery && property.images && property.images.length > 0 ? `
        <!-- Image Gallery -->
        <section class="image-gallery">
            <h3 style="color: ${branding.primaryColor}; margin-bottom: 15px;">Property Images</h3>
            <div class="gallery-grid">
                ${property.images.slice(0, 6).map(image => `
                    <img src="${image}" alt="${property.title}" class="gallery-image">
                `).join('')}
            </div>
        </section>
        ` : ''}
        
        <!-- Footer -->
        <footer class="footer">
            <div class="agent-info">
                <div style="width: 60px; height: 60px; background: ${branding.primaryColor}; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 24px; font-weight: bold;">
                    ${property.listing_agent.split(' ').map(n => n[0]).join('')}
                </div>
                <div class="agent-details">
                    <h4>${property.listing_agent}</h4>
                    <div style="color: ${branding.secondaryColor};">Licensed Real Estate Professional</div>
                </div>
                <div class="contact-info">
                    <div><strong>${branding.phone}</strong></div>
                    <div>${branding.email}</div>
                    <div>${branding.website}</div>
                </div>
            </div>
            
            <div class="disclaimer">
                This information is deemed reliable but not guaranteed. All measurements and calculations are approximate. 
                Buyers should verify all information to their satisfaction. ${branding.companyName} - ${branding.address}
                <br><br>
                ${options.customFooter || `Generated on ${new Date().toLocaleDateString()} | ${branding.companyName} © ${new Date().getFullYear()}`}
            </div>
        </footer>
    </div>
</body>
</html>`;
  }

  // Create mock PDF blob (in real implementation, use PDF generation library)
  private static async createMockPDF(htmlContent: string, property: Property): Promise<Blob> {
    // In a real implementation, you would:
    // 1. Use puppeteer to render HTML to PDF
    // 2. Use jsPDF for client-side PDF generation
    // 3. Send HTML to a server-side PDF service
    
    // For demonstration, create a PDF-like blob with the HTML content
    const pdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length ${htmlContent.length + 100}
>>
stream
BT
/F1 12 Tf
100 700 Td
(Property Brochure: ${property.title}) Tj
0 -20 Td
(${property.addressLine1 || property.address}) Tj
0 -20 Td
(Price: $${property.price.toLocaleString()}) Tj
ET
endstream
endobj

xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000206 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
${400 + htmlContent.length}
%%EOF`;

    return new Blob([pdfContent], { type: 'application/pdf' });
  }

  // Generate property comparison PDF
  static async generateComparisonReport(properties: Property[]): Promise<Blob> {
    if (properties.length === 0) {
      throw new Error('No properties provided for comparison');
    }

    // Similar to single property brochure but with comparison layout
    const htmlContent = this.generateComparisonTemplate(properties);
    return this.createMockPDF(htmlContent, properties[0]);
  }

  private static generateComparisonTemplate(properties: Property[]): string {
    // Simplified comparison template
    return `
<!DOCTYPE html>
<html>
<head>
    <title>Property Comparison Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .comparison-table { width: 100%; border-collapse: collapse; }
        .comparison-table th, .comparison-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
        .comparison-table th { background-color: ${this.branding.primaryColor}; color: white; }
        .property-header { background-color: #f5f5f5; font-weight: bold; }
    </style>
</head>
<body>
    <h1>Property Comparison Report</h1>
    <table class="comparison-table">
        <thead>
            <tr>
                <th>Property</th>
                ${properties.map((p, i) => `<th>Property ${i + 1}</th>`).join('')}
            </tr>
        </thead>
        <tbody>
            <tr>
                <td class="property-header">Title</td>
                ${properties.map(p => `<td>${p.title}</td>`).join('')}
            </tr>
            <tr>
                <td class="property-header">Price</td>
                ${properties.map(p => `<td>$${p.price.toLocaleString()}</td>`).join('')}
            </tr>
            <tr>
                <td class="property-header">Bedrooms</td>
                ${properties.map(p => `<td>${p.bedrooms || 'N/A'}</td>`).join('')}
            </tr>
            <tr>
                <td class="property-header">Bathrooms</td>
                ${properties.map(p => `<td>${p.bathrooms || 'N/A'}</td>`).join('')}
            </tr>
            <tr>
                <td class="property-header">Square Feet</td>
                ${properties.map(p => `<td>${(p.sqft || p.square_feet || 0).toLocaleString()}</td>`).join('')}
            </tr>
        </tbody>
    </table>
</body>
</html>`;
  }
}

// Utility functions for PDF generation
export function downloadPDF(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export async function printPDF(blob: Blob) {
  const url = window.URL.createObjectURL(blob);
  const printWindow = window.open(url, '_blank');
  
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
      printWindow.onafterprint = () => {
        printWindow.close();
        window.URL.revokeObjectURL(url);
      };
    };
  }
}

