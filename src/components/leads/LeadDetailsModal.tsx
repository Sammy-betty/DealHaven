// Lead Details Modal Component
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
import { Lead } from '@/hooks/useLeads';
import { 
  User, 
  Mail, 
  Phone, 
  TrendingUp, 
  DollarSign, 
  Calendar,
  FileText,
  ExternalLink,
  Edit
} from 'lucide-react';

interface LeadDetailsModalProps {
  lead: Lead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (lead: Lead) => void;
}

const getScoreBadgeVariant = (score: string) => {
  switch (score?.toLowerCase()) {
    case 'hot': return 'destructive';
    case 'warm': return 'default';
    case 'cold': return 'secondary';
    default: return 'secondary';
  }
};

const getScoreEmoji = (score: string) => {
  switch (score?.toLowerCase()) {
    case 'hot': return '🔥';
    case 'warm': return '🟡';
    case 'cold': return '❄️';
    default: return '⚪';
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'new': return 'outline';
    case 'contacted': return 'secondary';
    case 'qualified': return 'default';
    case 'converted': return 'destructive';
    case 'lost': return 'secondary';
    default: return 'outline';
  }
};

export function LeadDetailsModal({ lead, open, onOpenChange, onEdit }: LeadDetailsModalProps) {
  if (!lead) return null;

  const handleEdit = () => {
    onEdit?.(lead);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Lead Details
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
          {/* Lead Header */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-start justify-between"
          >
            <div>
              <h2 className="text-2xl font-bold">{lead.name}</h2>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant={getScoreBadgeVariant(lead.score)}>
                  {getScoreEmoji(lead.score)} {lead.score.toUpperCase()}
                </Badge>
                <Badge variant={getStatusBadgeVariant(lead.status)}>
                  {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                </Badge>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">
                ${lead.estimated_value.toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">Estimated Value</div>
            </div>
          </motion.div>

          {/* Contact Information */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Contact Information
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Email:</span>
                    <a 
                      href={`mailto:${lead.email}`}
                      className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                    >
                      {lead.email}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {lead.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Phone:</span>
                      <a 
                        href={`tel:${lead.phone}`}
                        className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                      >
                        {lead.phone}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                  {lead.source && (
                    <div className="flex items-center gap-3">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Source:</span>
                      <span>{lead.source}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Lead Metrics */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Lead Metrics
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">Score</span>
                    </div>
                    <div className="text-lg font-bold">
                      {getScoreEmoji(lead.score)} {lead.score.toUpperCase()}
                    </div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Est. Value</span>
                    </div>
                    <div className="text-lg font-bold">
                      ${lead.estimated_value.toLocaleString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Notes */}
          {lead.notes && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.3 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Notes
                  </h3>
                  <div className="text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                    {lead.notes}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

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
                      <div className="font-medium">Lead Created</div>
                      <div className="text-sm text-muted-foreground">
                        Initial lead entry in system
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(lead.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                    <div>
                      <div className="font-medium">Last Updated</div>
                      <div className="text-sm text-muted-foreground">
                        Most recent modification
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(lead.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.5 }}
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
                onClick={() => window.location.href = `mailto:${lead.email}`}
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Email
              </Button>
            </motion.div>
            {lead.phone && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1"
              >
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.location.href = `tel:${lead.phone}`}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Call Lead
                </Button>
              </motion.div>
            )}
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

