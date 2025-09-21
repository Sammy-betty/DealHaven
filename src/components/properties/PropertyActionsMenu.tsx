// Property actions menu (three-dots) with View, Edit, Share, Export
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { Property } from '@/hooks/useProperties';
import { shareProperty, generateSocialShareUrls, openSocialShare } from '@/lib/services/sharing';
import { 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Share, 
  Download,
  ExternalLink,
  Facebook,
  Twitter,
  Linkedin,
  MessageCircle,
  Mail,
  Copy,
  FileText
} from 'lucide-react';

interface PropertyActionsMenuProps {
  property: Property;
  onView: (property: Property) => void;
  onEdit: (property: Property) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function PropertyActionsMenu({ 
  property, 
  onView, 
  onEdit,
  size = 'sm',
  variant = 'ghost'
}: PropertyActionsMenuProps) {
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const { toast } = useToast();

  const handleView = () => {
    onView(property);
  };

  const handleEdit = () => {
    onEdit(property);
  };

  const handleShare = async () => {
    try {
      const result = await shareProperty(property);
      
      if (result.success) {
        if (result.method === 'native') {
          toast({
            title: "Shared Successfully",
            description: "Property link shared via native sharing.",
          });
        } else {
          toast({
            title: "Link Copied",
            description: "Property link copied to clipboard.",
          });
        }
      } else {
        if (result.method === 'native' && result.error === 'User cancelled') {
          // Don't show error for user cancellation
          return;
        }
        throw new Error(result.error || 'Sharing failed');
      }
    } catch (error) {
      console.error('Sharing error:', error);
      toast({
        title: "Sharing Failed",
        description: "Could not share property link. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSocialShare = (platform: string) => {
    try {
      const socialUrls = generateSocialShareUrls(property);
      
      switch (platform) {
        case 'facebook':
          openSocialShare(socialUrls.facebook, 'facebook');
          break;
        case 'twitter':
          openSocialShare(socialUrls.twitter, 'twitter');
          break;
        case 'linkedin':
          openSocialShare(socialUrls.linkedin, 'linkedin');
          break;
        case 'whatsapp':
          window.open(socialUrls.whatsapp, '_blank');
          break;
        case 'email':
          window.location.href = socialUrls.email;
          break;
      }

      toast({
        title: "Opening Share",
        description: `Opening ${platform} share dialog...`,
      });
    } catch (error) {
      console.error('Social sharing error:', error);
      toast({
        title: "Share Failed",
        description: `Could not open ${platform} sharing.`,
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      toast({
        title: "Generating PDF",
        description: "Creating property brochure...",
      });

      // Use the new PDF export service
      const { PDFExportService, downloadPDF } = await import('@/lib/services/pdfExport');
      
      const pdfBlob = await PDFExportService.generatePropertyBrochure(property, {
        includeQRCode: true,
        includeMap: true,
        includeImageGallery: true,
        pageOrientation: 'portrait'
      });

      const filename = `Property_${property.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
      downloadPDF(pdfBlob, filename);

      toast({
        title: "PDF Generated",
        description: "Property brochure downloaded successfully.",
      });
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleViewOnline = () => {
    const url = `${window.location.origin}/app/listings/${property.id}`;
    window.open(url, '_blank');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className="h-8 w-8 p-0"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Property actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Property Actions</DropdownMenuLabel>
        
        <DropdownMenuItem onClick={handleView}>
          <Eye className="h-4 w-4 mr-2" />
          View Details
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={handleEdit}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Property
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleViewOnline}>
          <ExternalLink className="h-4 w-4 mr-2" />
          Open in New Tab
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* Share Options */}
        <DropdownMenu open={isShareMenuOpen} onOpenChange={setIsShareMenuOpen}>
          <DropdownMenuTrigger asChild>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <Share className="h-4 w-4 mr-2" />
              Share Property
              <span className="ml-auto">›</span>
            </DropdownMenuItem>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="left" className="w-48">
            <DropdownMenuLabel>Share Options</DropdownMenuLabel>
            
            <DropdownMenuItem onClick={handleShare}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Link
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem onClick={() => handleSocialShare('facebook')}>
              <Facebook className="h-4 w-4 mr-2" />
              Facebook
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSocialShare('twitter')}>
              <Twitter className="h-4 w-4 mr-2" />
              Twitter
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSocialShare('linkedin')}>
              <Linkedin className="h-4 w-4 mr-2" />
              LinkedIn
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSocialShare('whatsapp')}>
              <MessageCircle className="h-4 w-4 mr-2" />
              WhatsApp
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSocialShare('email')}>
              <Mail className="h-4 w-4 mr-2" />
              Email
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenuSeparator />

        {/* Export Options */}
        <DropdownMenuItem onClick={handleExportPDF}>
          <Download className="h-4 w-4 mr-2" />
          Export PDF Brochure
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => {
          // Generate text summary and copy to clipboard
          import('@/lib/services/sharing').then(({ generatePropertySummary, copyToClipboard }) => {
            const summary = generatePropertySummary(property);
            copyToClipboard(summary).then(() => {
              toast({
                title: "Summary Copied",
                description: "Property summary copied to clipboard.",
              });
            }).catch(() => {
              toast({
                title: "Copy Failed",
                description: "Could not copy summary to clipboard.",
                variant: "destructive",
              });
            });
          });
        }}>
          <FileText className="h-4 w-4 mr-2" />
          Copy Summary
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
