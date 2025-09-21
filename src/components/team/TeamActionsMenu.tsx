// Team Actions Menu Component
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
import { TeamMember } from '@/hooks/useTeam';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  MoreHorizontal, 
  Edit, 
  Share, 
  Download,
  UserX,
  Mail,
  Phone,
  Shield,
  UserCheck,
  Clock,
  AlertTriangle
} from 'lucide-react';

interface TeamActionsMenuProps {
  member: TeamMember;
  onEdit: (member: TeamMember) => void;
  onDelete?: (member: TeamMember) => void;
  onStatusChange?: (member: TeamMember, status: TeamMember['status']) => void;
  size?: 'sm' | 'default';
  variant?: 'ghost' | 'outline' | 'default';
}

export function TeamActionsMenu({ 
  member, 
  onEdit,
  onDelete,
  onStatusChange,
  size = 'sm',
  variant = 'ghost' 
}: TeamActionsMenuProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    try {
      const shareData = {
        title: `Team Member: ${member.name}`,
        text: `${member.name} - ${member.role.charAt(0).toUpperCase() + member.role.slice(1)}\nEmail: ${member.email}\nStatus: ${member.status}\nDeals: ${member.deals_count} | Clients: ${member.clients_count}`,
        url: `${window.location.origin}/app/team/member/${member.id}`,
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast({
          title: "Shared Successfully",
          description: "Team member profile has been shared.",
        });
      } else {
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}\n${shareData.url}`
        );
        toast({
          title: "Link Copied",
          description: "Team member profile copied to clipboard.",
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast({
        title: "Share Failed",
        description: "Could not share team member profile.",
        variant: "destructive",
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating team member profile...",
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
      addText('Team Member Profile', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Member Name and Role
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      addText(member.name, margin, yPosition);
      yPosition += 8;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(`${member.role.charAt(0).toUpperCase() + member.role.slice(1)} - ${member.status.charAt(0).toUpperCase() + member.status.slice(1)}`, margin, yPosition);
      yPosition += 15;

      // Contact Information
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Contact Information', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Email: ${member.email}`, margin + 10, yPosition);
      yPosition += 6;
      
      if (member.phone) {
        addText(`Phone: ${member.phone}`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (member.location) {
        addText(`Location: ${member.location}`, margin + 10, yPosition);
        yPosition += 6;
      }

      if (member.department) {
        addText(`Department: ${member.department}`, margin + 10, yPosition);
        yPosition += 6;
      }

      yPosition += 10;

      // Performance Metrics
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Performance Metrics', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Active Deals: ${member.deals_count}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Total Clients: ${member.clients_count}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Revenue Generated: $${member.revenue_generated.toLocaleString()}`, margin + 10, yPosition);
      yPosition += 6;

      // Activity Information
      yPosition += 10;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Activity Information', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Joined: ${new Date(member.joined_date).toLocaleDateString()}`, margin + 10, yPosition);
      yPosition += 6;
      addText(`Last Active: ${new Date(member.last_active).toLocaleDateString()}`, margin + 10, yPosition);
      yPosition += 6;

      // Permissions
      if (member.permissions && member.permissions.length > 0) {
        yPosition += 10;
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        addText('Permissions', margin, yPosition);
        yPosition += 10;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        member.permissions.forEach(permission => {
          addText(`• ${permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`, margin + 10, yPosition);
          yPosition += 5;
        });
      }

      // Bio
      if (member.bio) {
        yPosition += 10;
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        addText('Bio', margin, yPosition);
        yPosition += 10;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const splitBio = doc.splitTextToSize(member.bio, pageWidth - margin * 2 - 20);
        doc.text(splitBio, margin + 10, yPosition);
        yPosition += splitBio.length * 5;
      }

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      const fileName = `team_member_${member.name.replace(/[^a-zA-Z0-9]/g, '_')}_profile.pdf`;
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

  const handleStatusChange = (newStatus: TeamMember['status']) => {
    if (onStatusChange) {
      onStatusChange(member, newStatus);
      toast({
        title: "Status Updated",
        description: `${member.name}'s status changed to ${newStatus}`,
      });
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(member);
      toast({
        title: "Member Removed",
        description: `${member.name} has been removed from the team.`,
      });
    }
    setShowDeleteDialog(false);
  };

  const handleEmail = () => {
    const subject = `DealHaven CRM - Team Communication`;
    const body = `Hi ${member.name},\n\nI wanted to reach out regarding team coordination.\n\nBest regards`;
    window.location.href = `mailto:${member.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCall = () => {
    if (member.phone) {
      window.location.href = `tel:${member.phone}`;
    } else {
      toast({
        title: "No Phone Number",
        description: "Phone number not available for this team member.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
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
            onClick={() => onEdit(member)}
            className="cursor-pointer"
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit Member
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {member.status === 'pending' && onStatusChange && (
            <DropdownMenuItem
              onClick={() => handleStatusChange('active')}
              className="cursor-pointer"
            >
              <UserCheck className="mr-2 h-4 w-4" />
              Activate Member
            </DropdownMenuItem>
          )}

          {member.status === 'active' && onStatusChange && (
            <DropdownMenuItem
              onClick={() => handleStatusChange('inactive')}
              className="cursor-pointer"
            >
              <Clock className="mr-2 h-4 w-4" />
              Deactivate Member
            </DropdownMenuItem>
          )}

          {member.status === 'inactive' && onStatusChange && (
            <DropdownMenuItem
              onClick={() => handleStatusChange('active')}
              className="cursor-pointer"
            >
              <UserCheck className="mr-2 h-4 w-4" />
              Reactivate Member
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleEmail}
            className="cursor-pointer"
          >
            <Mail className="mr-2 h-4 w-4" />
            Email Member
          </DropdownMenuItem>

          {member.phone && (
            <DropdownMenuItem
              onClick={handleCall}
              className="cursor-pointer"
            >
              <Phone className="mr-2 h-4 w-4" />
              Call Member
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleShare}
            className="cursor-pointer"
          >
            <Share className="mr-2 h-4 w-4" />
            Share Profile
          </DropdownMenuItem>
          
          <DropdownMenuItem
            onClick={handleExportPDF}
            className="cursor-pointer"
            disabled={isExporting}
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? 'Generating PDF...' : 'Export Profile'}
          </DropdownMenuItem>

          {member.role !== 'owner' && onDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setShowDeleteDialog(true)}
                className="cursor-pointer text-red-600 focus:text-red-600"
              >
                <UserX className="mr-2 h-4 w-4" />
                Remove Member
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Remove Team Member
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove <strong>{member.name}</strong> from the team? 
              This action cannot be undone and will revoke their access to the system immediately.
              {member.deals_count > 0 && (
                <>
                  <br /><br />
                  <span className="text-orange-600">
                    ⚠️ This member has {member.deals_count} active deals and {member.clients_count} clients. 
                    Consider reassigning their work before removal.
                  </span>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Remove Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
