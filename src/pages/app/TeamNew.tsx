import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useTeam, TeamMember } from "@/hooks/useTeam";
import { TeamMemberModal, AddTeamMemberButton } from "@/components/team/TeamMemberModal";
import { TeamActionsMenu } from "@/components/team/TeamActionsMenu";
import { TeamFilters, TeamFilterState } from "@/components/team/TeamFilters";
import {
  Users,
  Star,
  Calendar,
  Shield,
  Crown,
  User,
  Download,
  Activity,
  Zap,
  Target,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Mail,
  Phone,
  MapPin
} from "lucide-react";
import "@/styles/gradients.css";
import { format } from "date-fns";

export default function Team() {
  const { 
    members, 
    stats, 
    loading, 
    error,
    addMember,
    updateMember,
    deleteMember
  } = useTeam();
  
  const [filters, setFilters] = useState<TeamFilterState>({});
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [editMember, setEditMember] = useState<TeamMember | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter and sort members based on filters
  const filteredMembers = useMemo(() => {
    let filtered = members.filter(member => {
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        if (!member.name.toLowerCase().includes(searchLower) &&
            !member.email.toLowerCase().includes(searchLower) &&
            !member.role.toLowerCase().includes(searchLower) &&
            !(member.department?.toLowerCase().includes(searchLower))) {
          return false;
        }
      }

      if (filters.role && filters.role !== 'all' && member.role !== filters.role) {
        return false;
      }

      if (filters.status && filters.status !== 'all' && member.status !== filters.status) {
        return false;
      }

      if (filters.department && member.department !== filters.department) {
        return false;
      }

      return true;
    });

    // Apply sorting
    if (filters.sortBy) {
      filtered.sort((a, b) => {
        let aValue: any = a[filters.sortBy!];
        let bValue: any = b[filters.sortBy!];

        // Handle date sorting
        if (filters.sortBy === 'joined_date' || filters.sortBy === 'last_active') {
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
        }

        // Handle string sorting
        if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        const order = filters.sortOrder === 'desc' ? -1 : 1;

        if (aValue < bValue) return -1 * order;
        if (aValue > bValue) return 1 * order;
        return 0;
      });
    }

    return filtered;
  }, [members, filters]);

  const handleMemberAdded = (memberData: Omit<TeamMember, 'id' | 'created_at' | 'updated_at'>) => {
    addMember(memberData);
  };

  const handleMemberUpdated = (memberData: Omit<TeamMember, 'id' | 'created_at' | 'updated_at'>) => {
    if (editMember) {
      updateMember(editMember.id, memberData);
      setEditMember(null);
      setEditModalOpen(false);
    }
  };

  const handleMemberEdit = (member: TeamMember) => {
    setEditMember(member);
    setEditModalOpen(true);
  };

  const handleMemberDelete = (member: TeamMember) => {
    deleteMember(member.id);
  };

  const handleMemberStatusChange = (member: TeamMember, status: TeamMember['status']) => {
    updateMember(member.id, { status });
  };

  const handleExportTeamPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating team roster report...",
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
      addText('Team Roster Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Summary Stats
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Team Summary', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total Members: ${stats.totalMembers}`, margin, yPosition);
      yPosition += 6;
      addText(`Active Agents: ${stats.activeAgents}`, margin, yPosition);
      yPosition += 6;
      addText(`Administrators: ${stats.administrators}`, margin, yPosition);
      yPosition += 6;
      addText(`Pending Invites: ${stats.pendingInvites}`, margin, yPosition);
      yPosition += 15;

      // Performance Summary
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Performance Overview', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total Deals: ${filteredMembers.reduce((sum, m) => sum + m.deals_count, 0)}`, margin, yPosition);
      yPosition += 6;
      addText(`Total Clients: ${filteredMembers.reduce((sum, m) => sum + m.clients_count, 0)}`, margin, yPosition);
      yPosition += 6;
      addText(`Total Revenue: $${(filteredMembers.reduce((sum, m) => sum + m.revenue_generated, 0) / 1000000).toFixed(1)}M`, margin, yPosition);
      yPosition += 15;

      // Team Members Table
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Team Members', margin, yPosition);
      yPosition += 10;

      // Table Headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      addText('Name', margin, yPosition);
      addText('Role', margin + 50, yPosition);
      addText('Status', margin + 80, yPosition);
      addText('Deals', margin + 110, yPosition);
      addText('Clients', margin + 135, yPosition);
      addText('Revenue', margin + 165, yPosition);
      yPosition += 8;

      // Table Content
      doc.setFont('helvetica', 'normal');
      filteredMembers.forEach((member, index) => {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = margin;
        }

        addText(member.name.substring(0, 18), margin, yPosition);
        addText(member.role, margin + 50, yPosition);
        addText(member.status, margin + 80, yPosition);
        addText(member.deals_count.toString(), margin + 110, yPosition);
        addText(member.clients_count.toString(), margin + 135, yPosition);
        addText(`$${(member.revenue_generated / 1000000).toFixed(1)}M`, margin + 165, yPosition);
        yPosition += 6;
      });

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      const fileName = `team_roster_${new Date().toISOString().split('T')[0]}.pdf`;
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

  const getRoleBadgeVariant = (role: TeamMember["role"]) => {
    switch (role) {
      case "owner": return "destructive";
      case "admin": return "default";
      case "agent": return "secondary";
      case "assistant": return "outline";
      default: return "outline";
    }
  };

  const getStatusBadgeVariant = (status: TeamMember["status"]) => {
    switch (status) {
      case "active": return "default";
      case "inactive": return "outline";
      case "pending": return "secondary";
      default: return "outline";
    }
  };

  const getRoleIcon = (role: TeamMember["role"]) => {
    switch (role) {
      case "owner": return <Crown className="h-3 w-3" />;
      case "admin": return <Shield className="h-3 w-3" />;
      case "agent": return <Star className="h-3 w-3" />;
      case "assistant": return <User className="h-3 w-3" />;
      default: return <User className="h-3 w-3" />;
    }
  };

  const formatPercentageChange = (change: number) => {
    const isPositive = change >= 0;
    const icon = isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />;
    const color = isPositive ? "text-green-600" : "text-red-600";
    
    return (
      <div className={`flex items-center gap-1 text-xs ${color}`}>
        {icon}
        {Math.abs(change).toFixed(1)}%
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading team data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">Error loading team data: {error}</div>
      </div>
    );
  }

  return (
    <>
      <Seo title="Team | DealHaven CRM" description="Manage users, roles and permissions for your organization." canonicalPath="/app/team" />
      
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Team Management</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportTeamPDF}
            disabled={isExporting}
          >
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? 'Exporting...' : 'Export Team'}
          </Button>
          <AddTeamMemberButton onSave={handleMemberAdded} />
        </div>
      </div>

      {/* Animated Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Members</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                  >
                    {stats.totalMembers}
                  </motion.p>
                  {formatPercentageChange(stats.totalMembersChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Users className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Agents</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    {stats.activeAgents}
                  </motion.p>
                  {formatPercentageChange(stats.activeAgentsChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <Star className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-amber-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pending Invites</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    {stats.pendingInvites}
                  </motion.p>
                  {formatPercentageChange(stats.pendingInvitesChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-violet-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Administrators</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                  >
                    {stats.administrators}
                  </motion.p>
                  {formatPercentageChange(stats.administratorsChange)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Shield className="h-4 w-4 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Team Members Table */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Team Members</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <TeamFilters
              members={members}
              filters={filters}
              onFiltersChange={setFilters}
            />
            
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Team Member</TableHead>
                    <TableHead>Role & Status</TableHead>
                    <TableHead>Performance</TableHead>
                    <TableHead>Activity</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {filteredMembers.map((member, index) => (
                      <motion.tr
                        key={member.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2, delay: index * 0.05 }}
                        whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                        className="border-b transition-colors"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={member.avatar} alt={member.name} />
                              <AvatarFallback>
                                {member.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{member.name}</div>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {member.email}
                              </div>
                              {member.phone && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Phone className="h-3 w-3" />
                                  {member.phone}
                                </div>
                              )}
                              {member.location && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <MapPin className="h-3 w-3" />
                                  {member.location}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-2">
                            <Badge variant={getRoleBadgeVariant(member.role)} className="text-xs">
                              <div className="flex items-center gap-1">
                                {getRoleIcon(member.role)}
                                {member.role}
                              </div>
                            </Badge>
                            <Badge variant={getStatusBadgeVariant(member.status)} className="text-xs">
                              {member.status}
                            </Badge>
                            {member.department && (
                              <div className="text-xs text-muted-foreground">{member.department}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="text-sm">
                              <span className="font-medium">{member.deals_count}</span> deals
                            </div>
                            <div className="text-sm">
                              <span className="font-medium">{member.clients_count}</span> clients
                            </div>
                            <div className="text-xs text-muted-foreground">
                              ${(member.revenue_generated / 1000000).toFixed(1)}M revenue
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="text-sm">
                              Joined: {format(new Date(member.joined_date), "MMM d, yyyy")}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Last active: {format(new Date(member.last_active), "MMM d, h:mm a")}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <TeamActionsMenu
                            member={member}
                            onEdit={handleMemberEdit}
                            onDelete={handleMemberDelete}
                            onStatusChange={handleMemberStatusChange}
                          />
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Role Permissions Info */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.5 }}
        className="mt-6"
      >
        <Card>
          <CardHeader>
            <CardTitle>Role Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-red-50 rounded-lg">
                  <Crown className="h-5 w-5 text-red-600" />
                  <div>
                    <div className="font-medium text-red-900">Owner</div>
                    <div className="text-sm text-red-700">
                      Full access to all features, settings, billing, and team management
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <div>
                    <div className="font-medium text-blue-900">Administrator</div>
                    <div className="text-sm text-blue-700">
                      Manage team, settings, integrations, and all business data
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                  <Star className="h-5 w-5 text-green-600" />
                  <div>
                    <div className="font-medium text-green-900">Agent</div>
                    <div className="text-sm text-green-700">
                      Manage own clients, deals, properties, and appointments
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  <User className="h-5 w-5 text-gray-600" />
                  <div>
                    <div className="font-medium text-gray-900">Assistant</div>
                    <div className="text-sm text-gray-700">
                      Limited access to support agent activities and assigned data
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit Modal */}
      <TeamMemberModal
        member={editMember}
        onSave={handleMemberUpdated}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
      />
    </>
  );
}
