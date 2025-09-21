// Property sharing service with Web Share API and social fallbacks
import { Property } from '@/hooks/useProperties';

export interface ShareOptions {
  title: string;
  text: string;
  url: string;
}

export interface SocialShareUrls {
  facebook: string;
  twitter: string;
  linkedin: string;
  whatsapp: string;
  email: string;
}

/**
 * Share property using Web Share API or fallback to clipboard
 */
export async function shareProperty(property: Property): Promise<{ success: boolean; method: string; error?: string }> {
  const shareData = generateShareData(property);

  // Try Web Share API first (available on mobile and some desktop browsers)
  if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
    try {
      await navigator.share(shareData);
      return { success: true, method: 'native' };
    } catch (error: any) {
      // User cancelled or other error
      if (error.name === 'AbortError') {
        return { success: false, method: 'native', error: 'User cancelled' };
      }
      console.warn('Native sharing failed:', error);
      // Fall through to clipboard fallback
    }
  }

  // Fallback to clipboard
  try {
    await copyToClipboard(shareData.url);
    return { success: true, method: 'clipboard' };
  } catch (error) {
    console.error('Clipboard sharing failed:', error);
    return { success: false, method: 'clipboard', error: 'Failed to copy to clipboard' };
  }
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    // Modern clipboard API
    await navigator.clipboard.writeText(text);
  } else {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      document.execCommand('copy');
    } finally {
      document.body.removeChild(textArea);
    }
  }
}

/**
 * Generate share data for a property
 */
export function generateShareData(property: Property): ShareOptions {
  const propertyUrl = `${window.location.origin}/app/listings/${property.id}`;
  const address = property.addressLine2 
    ? `${property.addressLine1}, ${property.addressLine2}, ${property.city}, ${property.stateOrRegion}`
    : `${property.addressLine1}, ${property.city}, ${property.stateOrRegion}`;

  return {
    title: property.title,
    text: `Check out this ${property.property_type} for ${property.listing_type === 'rent' ? 'rent' : 'sale'}: ${property.title} - $${property.price.toLocaleString()}${property.listing_type === 'rent' ? '/month' : ''} | ${address}`,
    url: propertyUrl
  };
}

/**
 * Generate social media share URLs
 */
export function generateSocialShareUrls(property: Property): SocialShareUrls {
  const shareData = generateShareData(property);
  const encodedUrl = encodeURIComponent(shareData.url);
  const encodedTitle = encodeURIComponent(shareData.title);
  const encodedText = encodeURIComponent(shareData.text);

  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedText}%0A%0A${shareData.url}`
  };
}

/**
 * Open social share in new window
 */
export function openSocialShare(url: string, platform: string): void {
  const width = 600;
  const height = 400;
  const left = (window.innerWidth - width) / 2;
  const top = (window.innerHeight - height) / 2;

  window.open(
    url,
    `share-${platform}`,
    `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
  );
}

/**
 * Check if Web Share API is supported
 */
export function isNativeShareSupported(): boolean {
  return 'share' in navigator && 'canShare' in navigator;
}

/**
 * Generate QR code URL for property
 */
export function generateQRCodeUrl(property: Property, size: number = 200): string {
  const shareData = generateShareData(property);
  // Using QR Server API (free service)
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(shareData.url)}`;
}

/**
 * Share property via email with template
 */
export function shareViaEmail(property: Property, recipientEmail: string = ''): void {
  const shareData = generateShareData(property);
  const address = property.addressLine2 
    ? `${property.addressLine1}, ${property.addressLine2}`
    : property.addressLine1;

  const emailBody = `Hi,

I wanted to share this property listing with you:

${property.title}
${address}
${property.city}, ${property.stateOrRegion} ${property.postalCode || ''}

Price: $${property.price.toLocaleString()}${property.listing_type === 'rent' ? '/month' : ''}
Type: ${property.property_type.charAt(0).toUpperCase() + property.property_type.slice(1)}
Status: ${property.status.charAt(0).toUpperCase() + property.status.slice(1)}
${property.bedrooms ? `Bedrooms: ${property.bedrooms}` : ''}
${property.bathrooms ? `Bathrooms: ${property.bathrooms}` : ''}
${property.sqft ? `Square Feet: ${property.sqft.toLocaleString()}` : ''}

${property.description ? `Description: ${property.description}` : ''}

View full details: ${shareData.url}

Best regards`;

  const mailtoUrl = `mailto:${recipientEmail}?subject=${encodeURIComponent(shareData.title)}&body=${encodeURIComponent(emailBody)}`;
  window.location.href = mailtoUrl;
}

/**
 * Generate shareable property summary for PDF/print
 */
export function generatePropertySummary(property: Property): string {
  const address = property.addressLine2 
    ? `${property.addressLine1}, ${property.addressLine2}, ${property.city}, ${property.stateOrRegion} ${property.postalCode || ''}`
    : `${property.addressLine1}, ${property.city}, ${property.stateOrRegion} ${property.postalCode || ''}`;

  return `
${property.title}
${address}

Price: $${property.price.toLocaleString()}${property.listing_type === 'rent' ? '/month' : ''}
Type: ${property.property_type.charAt(0).toUpperCase() + property.property_type.slice(1)}
Status: ${property.status.charAt(0).toUpperCase() + property.status.slice(1)}
${property.bedrooms ? `Bedrooms: ${property.bedrooms}` : ''}
${property.bathrooms ? `Bathrooms: ${property.bathrooms}` : ''}
${property.sqft ? `Square Feet: ${property.sqft.toLocaleString()}` : ''}
${property.lot_size ? `Lot Size: ${property.lot_size.toLocaleString()} sq ft` : ''}
${property.year_built ? `Year Built: ${property.year_built}` : ''}

${property.description ? `Description:\n${property.description}` : ''}

${property.features && property.features.length > 0 ? `Features:\n${property.features.map(f => `• ${f}`).join('\n')}` : ''}

Listing Agent: ${property.listing_agent}
Listed: ${new Date(property.listing_date).toLocaleDateString()}
${property.mls_number ? `MLS #: ${property.mls_number}` : ''}
`.trim();
}

