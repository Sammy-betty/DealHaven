// Appointment Details Modal Component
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
import { Appointment } from '@/hooks/useAppointments';
import { 
  Calendar, 
  User, 
  Phone, 
  Mail, 
  MapPin,
  Clock,
  Edit,
  UserCheck,
  Building,
  FileText,
  ExternalLink
} from 'lucide-react';

interface AppointmentDetailsModalProps {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (appointment: Appointment) => void;
}

const getTypeBadgeVariant = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'showing': return 'default';
    case 'consultation': return 'secondary';
    case 'meeting': return 'outline';
    case 'inspection': return 'destructive';
    case 'closing': return 'default';
    case 'other': return 'outline';
    default: return 'outline';
  }
};

const getTypeEmoji = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'showing': return '🏠';
    case 'consultation': return '💬';
    case 'meeting': return '🤝';
    case 'inspection': return '🔍';
    case 'closing': return '📋';
    case 'other': return '📝';
    default: return '📅';
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'scheduled': return 'outline';
    case 'confirmed': return 'default';
    case 'completed': return 'secondary';
    case 'cancelled': return 'destructive';
    case 'no-show': return 'destructive';
    default: return 'outline';
  }
};

const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'scheduled': return 'text-yellow-600';
    case 'confirmed': return 'text-blue-600';
    case 'completed': return 'text-green-600';
    case 'cancelled': return 'text-red-600';
    case 'no-show': return 'text-red-600';
    default: return 'text-gray-600';
  }
};

export function AppointmentDetailsModal({ appointment, open, onOpenChange, onEdit }: AppointmentDetailsModalProps) {
  if (!appointment) return null;

  const handleEdit = () => {
    onEdit?.(appointment);
    onOpenChange(false);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDuration = () => {
    if (appointment.duration) {
      return `${appointment.duration} minutes`;
    }
    const start = new Date(appointment.start_time);
    const end = new Date(appointment.end_time);
    const durationMs = end.getTime() - start.getTime();
    const durationMinutes = Math.round(durationMs / (1000 * 60));
    return `${durationMinutes} minutes`;
  };

  const isUpcoming = () => {
    return new Date(appointment.start_time) > new Date();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Appointment Details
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
          {/* Appointment Header */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-start justify-between"
          >
            <div>
              <h2 className="text-2xl font-bold">{appointment.title}</h2>
              <p className="text-lg text-muted-foreground">{appointment.client_name}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant={getTypeBadgeVariant(appointment.appointment_type)}>
                  {getTypeEmoji(appointment.appointment_type)} {appointment.appointment_type.toUpperCase()}
                </Badge>
                <Badge variant={getStatusBadgeVariant(appointment.status)} className={getStatusColor(appointment.status)}>
                  {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('-', ' ')}
                </Badge>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-lg font-bold ${isUpcoming() ? 'text-blue-600' : 'text-gray-600'}`}>
                {isUpcoming() ? 'Upcoming' : 'Past'}
              </div>
              <div className="text-sm text-muted-foreground">{getDuration()}</div>
            </div>
          </motion.div>

          {/* Date & Time Information */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Schedule
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium">Date</span>
                      </div>
                      <div className="text-lg font-bold">
                        {formatDate(appointment.start_time)}
                      </div>
                    </div>
                    <div className="p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Time</span>
                      </div>
                      <div className="text-lg font-bold">
                        {formatTime(appointment.start_time)} - {formatTime(appointment.end_time)}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Client Information */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Client Information
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="font-medium text-lg">{appointment.client_name}</div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {appointment.client_phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Phone:</span>
                        <a 
                          href={`tel:${appointment.client_phone}`}
                          className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                        >
                          {appointment.client_phone}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                    {appointment.client_email && (
                      <div className="flex items-center gap-3">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Email:</span>
                        <a 
                          href={`mailto:${appointment.client_email}`}
                          className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                        >
                          {appointment.client_email}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Location Information */}
          {(appointment.location || appointment.property_address) && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.3 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location
                  </h3>
                  <div className="space-y-2">
                    {appointment.location && (
                      <div>
                        <span className="font-medium">Meeting Location:</span>
                        <div className="text-lg">{appointment.location}</div>
                      </div>
                    )}
                    {appointment.property_address && (
                      <div>
                        <span className="font-medium">Property Address:</span>
                        <div className="text-lg">{appointment.property_address}</div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Management Information */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.4 }}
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
                    <div className="text-lg">{appointment.assigned_agent || 'Unassigned'}</div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Appointment Type</div>
                    <div className="text-lg capitalize">
                      {getTypeEmoji(appointment.appointment_type)} {appointment.appointment_type}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Related Information */}
          {(appointment.related_property || appointment.related_client) && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.5 }}
            >
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Related Information
                  </h3>
                  <div className="space-y-3">
                    {appointment.related_property && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Related Property</div>
                        <div className="text-lg">{appointment.related_property}</div>
                      </div>
                    )}
                    {appointment.related_client && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Related Client</div>
                        <div className="text-lg">{appointment.related_client}</div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Notes */}
          {appointment.notes && (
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
                    {appointment.notes}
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
                      <div className="font-medium">Appointment Created</div>
                      <div className="text-sm text-muted-foreground">
                        Initial appointment entry
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(appointment.created_at).toLocaleDateString()}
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
                      {new Date(appointment.updated_at).toLocaleDateString()}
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
            {appointment.client_phone && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1"
              >
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.location.href = `tel:${appointment.client_phone}`}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Call Client
                </Button>
              </motion.div>
            )}
            
            {appointment.client_email && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1"
              >
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const subject = `Regarding your appointment: ${appointment.title}`;
                    const body = `Hi ${appointment.client_name},\n\nI wanted to follow up regarding your ${appointment.appointment_type} appointment.\n\nBest regards`;
                    window.location.href = `mailto:${appointment.client_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                  }}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Email Client
                </Button>
              </motion.div>
            )}
            
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1"
            >
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  const startDate = new Date(appointment.start_time);
                  const endDate = new Date(appointment.end_time);
                  const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(appointment.title)}&details=${encodeURIComponent(`${appointment.title} with ${appointment.client_name}`)}&dates=${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z/${endDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
                  window.open(calendarUrl, '_blank');
                }}
              >
                <Calendar className="h-4 w-4 mr-2" />
                Add to Calendar
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

