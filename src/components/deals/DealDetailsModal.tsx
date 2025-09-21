// Deal Details Modal Component
import React from 'react';
import { motion } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Deal } from '@/hooks/useDeals';
import { 
  Handshake, 
  User, 
  DollarSign, 
  Target, 
  Calendar,
  FileText,
  Edit,
  UserCheck,
  TrendingUp,
  Percent,
  ExternalLink
} from 'lucide-react';

interface DealDetailsModalProps {
  deal: Deal | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (deal: Deal) => void;
}

const getStageBadgeVariant = (stage: string) => {
  switch (stage?.toLowerCase()) {
    case 'lead': return 'outline';
    case 'qualified': return 'secondary';
    case 'proposal': return 'default';
    case 'negotiation': return 'destructive';
    case 'closed-won': return 'default';
    case 'closed-lost': return 'secondary';
    default: return 'outline';
  }
};

const getStageEmoji = (stage: string) => {
  switch (stage?.toLowerCase()) {
    case 'lead': return '🔍';
    case 'qualified': return '✅';
    case 'proposal': return '📋';
    case 'negotiation': return '💬';
    case 'closed-won': return '🎉';
    case 'closed-lost': return '❌';
    default: return '📋';
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'active': return 'default';
    case 'on-hold': return 'secondary';
    case 'completed': return 'destructive';
    case 'cancelled': return 'outline';
    default: return 'outline';
  }
};

export function DealDetailsModal({ deal, open, onOpenChange, onEdit }: DealDetailsModalProps) {
  if (!deal) return null;

  const handleEdit = () => {
    onEdit?.(deal);
    onOpenChange(false);
  };

  const formatStage = (stage: string) => {
    return stage.charAt(0).toUpperCase() + stage.slice(1).replace('-', ' ');
  };

  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ');
  };

  const getStageProgress = () => {
    const stages = ['lead', 'qualified', 'proposal', 'negotiation', 'closed-won'];
    const currentIndex = stages.indexOf(deal.stage);
    return currentIndex >= 0 ? ((currentIndex + 1) / stages.length) * 100 : 0;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Handshake className="h-5 w-5" />
              Deal Details
            </div>
            {onEdit && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEdit}
                  className="flex items-center gap-2"
                >
                  <Edit className="h-4 w-4" />
                  Edit
                </Button>
              </motion.div>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Deal Header */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-start justify-between"
          >
            <div>
              <h2 className="text-2xl font-bold">{deal.name}</h2>
              <p className="text-lg text-muted-foreground">{deal.lead}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant={getStageBadgeVariant(deal.stage)}>
                  {getStageEmoji(deal.stage)} {formatStage(deal.stage)}
                </Badge>
                <Badge variant={getStatusBadgeVariant(deal.status)}>
                  {formatStatus(deal.status)}
                </Badge>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">
                ${deal.value.toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">Deal Value</div>
            </div>
          </motion.div>

          {/* Deal Progress */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Deal Progress
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Stage Progress</span>
                    <span className="text-sm text-muted-foreground">{Math.round(getStageProgress())}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${getStageProgress()}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-xs">
                    {['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed'].map((stage, index) => {
                      const stages = ['lead', 'qualified', 'proposal', 'negotiation', 'closed-won'];
                      const currentIndex = stages.indexOf(deal.stage);
                      const isActive = index <= currentIndex;
                      return (
                        <div key={stage} className={`text-center p-1 rounded ${isActive ? 'bg-blue-100 text-blue-800' : 'text-gray-500'}`}>
                          {stage}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Deal Metrics */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Deal Metrics
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Value</span>
                    </div>
                    <div className="text-lg font-bold">
                      ${deal.value.toLocaleString()}
                    </div>
                  </div>
                  {deal.probability !== undefined && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Percent className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium">Probability</span>
                      </div>
                      <div className="text-lg font-bold">
                        {deal.probability}%
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Management Information */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.3 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <UserCheck className="h-4 w-4" />
                  Management
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Assigned Agent</div>
                    <div className="text-lg">{deal.assigned_agent || 'Unassigned'}</div>
                  </div>
                  {deal.source && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Source</div>
                      <div className="text-lg">{deal.source}</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Timeline */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.4 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Timeline
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium">Deal Created</div>
                      <div className="text-sm text-muted-foreground">
                        Initial deal entry in pipeline
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(deal.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  
                  {deal.close_date && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                      <div>
                        <div className="font-medium">Expected Close Date</div>
                        <div className="text-sm text-muted-foreground">
                          Target completion date
                        </div>
                      </div>
                      <div className="text-sm font-medium">
                        {new Date(deal.close_date).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border-l-4 border-green-500">
                    <div>
                      <div className="font-medium">Last Updated</div>
                      <div className="text-sm text-muted-foreground">
                        Most recent modification
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(deal.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Notes */}
          {deal.notes && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.5 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Notes
                  </h3>
                  <div className="text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                    {deal.notes}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Quick Actions */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            className="flex gap-3 pt-4 border-t"
          >
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1"
            >
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Meeting: ${deal.name}`)}&details=${encodeURIComponent(`Deal discussion for ${deal.name} (${deal.lead})`)}`;
                  window.open(calendarUrl, '_blank');
                }}
              >
                <Calendar className="h-4 w-4 mr-2" />
                Schedule Meeting
              </Button>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1"
            >
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  const subject = `Follow up on ${deal.name}`;
                  const body = `Hi,\n\nI wanted to follow up on our ${deal.name} opportunity. Please let me know if you have any questions.\n\nBest regards`;
                  window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                }}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Send Follow-up
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

