// Client Details Modal Component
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
import { Client } from '@/hooks/useClients';
import { 
  User, 
  Mail, 
  Phone, 
  Building, 
  DollarSign, 
  Calendar,
  FileText,
  ExternalLink,
  Edit,
  MapPin,
  Target,
  Tag,
  UserCheck
} from 'lucide-react';

interface ClientDetailsModalProps {
  client: Client | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (client: Client) => void;
}

const getTypeBadgeVariant = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'buyer': return 'default';
    case 'seller': return 'secondary';
    case 'both': return 'outline';
    case 'investor': return 'destructive';
    case 'renter': return 'outline';
    default: return 'outline';
  }
};

const getTypeEmoji = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'buyer': return '🏠';
    case 'seller': return '💰';
    case 'both': return '🔄';
    case 'investor': return '📈';
    case 'renter': return '🏢';
    default: return '👤';
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'active': return 'default';
    case 'potential': return 'secondary';
    case 'inactive': return 'outline';
    case 'closed': return 'destructive';
    default: return 'outline';
  }
};

export function ClientDetailsModal({ client, open, onOpenChange, onEdit }: ClientDetailsModalProps) {
  if (!client) return null;

  const handleEdit = () => {
    onEdit?.(client);
    onOpenChange(false);
  };

  const formatBudget = () => {
    if (client.budget_min && client.budget_max) {
      return `$${client.budget_min.toLocaleString()} - $${client.budget_max.toLocaleString()}`;
    } else if (client.budget_min) {
      return `Min: $${client.budget_min.toLocaleString()}`;
    } else if (client.budget_max) {
      return `Max: $${client.budget_max.toLocaleString()}`;
    }
    return 'Not specified';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Client Details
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
          {/* Client Header */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-start justify-between"
          >
            <div>
              <h2 className="text-2xl font-bold">{client.name}</h2>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant={getTypeBadgeVariant(client.type)}>
                  {getTypeEmoji(client.type)} {client.type.toUpperCase()}
                </Badge>
                <Badge variant={getStatusBadgeVariant(client.status)}>
                  {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                </Badge>
              </div>
            </div>
            {(client.budget_min || client.budget_max) && (
              <div className="text-right">
                <div className="text-2xl font-bold text-green-600">
                  {formatBudget()}
                </div>
                <div className="text-sm text-muted-foreground">Budget Range</div>
              </div>
            )}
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
                      href={`mailto:${client.email}`}
                      className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                    >
                      {client.email}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {client.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Phone:</span>
                      <a 
                        href={`tel:${client.phone}`}
                        className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                      >
                        {client.phone}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                  {client.source && (
                    <div className="flex items-center gap-3">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Source:</span>
                      <span>{client.source}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Address Information */}
          {(client.address || client.city || client.state) && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Address
                  </h3>
                  <div className="text-sm leading-relaxed">
                    {client.address && <div>{client.address}</div>}
                    <div>
                      {[client.city, client.state, client.zip_code].filter(Boolean).join(', ')}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Client Management */}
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
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <UserCheck className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">Assigned Agent</span>
                    </div>
                    <div className="text-lg font-bold">
                      {client.assigned_agent || 'Unassigned'}
                    </div>
                  </div>
                  {client.last_contact && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Last Contact</span>
                      </div>
                      <div className="text-lg font-bold">
                        {new Date(client.last_contact).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Preferences */}
          {(client.preferred_locations && client.preferred_locations.length > 0) || 
           (client.property_preferences && client.property_preferences.length > 0) && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.4 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Preferences
                  </h3>
                  <div className="space-y-4">
                    {client.preferred_locations && client.preferred_locations.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Preferred Locations</h4>
                        <div className="flex flex-wrap gap-2">
                          {client.preferred_locations.map((location, index) => (
                            <Badge key={index} variant="outline">
                              {location}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {client.property_preferences && client.property_preferences.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">Property Preferences</h4>
                        <div className="flex flex-wrap gap-2">
                          {client.property_preferences.map((pref, index) => (
                            <Badge key={index} variant="outline">
                              {pref}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Tags */}
          {client.tags && client.tags.length > 0 && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.5 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Tags
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {client.tags.map((tag, index) => (
                      <Badge key={index} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Notes */}
          {client.notes && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.6 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Notes
                  </h3>
                  <div className="text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                    {client.notes}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Timeline */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.7 }}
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
                      <div className="font-medium">Client Created</div>
                      <div className="text-sm text-muted-foreground">
                        Initial client entry in system
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(client.created_at).toLocaleDateString()}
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
                      {new Date(client.updated_at).toLocaleDateString()}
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
            transition={{ duration: 0.3, delay: 0.8 }}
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
                onClick={() => window.location.href = `mailto:${client.email}`}
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Email
              </Button>
            </motion.div>
            {client.phone && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1"
              >
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.location.href = `tel:${client.phone}`}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Call Client
                </Button>
              </motion.div>
            )}
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

