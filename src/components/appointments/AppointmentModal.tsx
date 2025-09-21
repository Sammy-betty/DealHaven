// Add/Edit Appointment Modal Component
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Appointment } from '@/hooks/useAppointments';
import { 
  Plus, 
  Calendar, 
  User, 
  Clock, 
  MapPin, 
  UserCheck, 
  FileText, 
  Loader2,
  Building,
  Phone
} from 'lucide-react';

// Form validation schema
const appointmentFormSchema = z.object({
  title: z.string().min(2, 'Appointment title must be at least 2 characters'),
  client_name: z.string().min(2, 'Client name is required'),
  client_phone: z.string().optional(),
  client_email: z.string().email('Please enter a valid email address').optional().or(z.literal('')),
  appointment_type: z.enum(['showing', 'consultation', 'meeting', 'inspection', 'closing', 'other'], {
    required_error: 'Please select an appointment type',
  }),
  start_date: z.string().min(1, 'Start date is required'),
  start_time: z.string().min(1, 'Start time is required'),
  duration: z.number().min(15, 'Duration must be at least 15 minutes'),
  location: z.string().optional(),
  property_address: z.string().optional(),
  assigned_agent: z.string().optional(),
  related_property: z.string().optional(),
  related_client: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'], {
    required_error: 'Please select a status',
  }),
});

type AppointmentFormData = z.infer<typeof appointmentFormSchema>;

interface AppointmentModalProps {
  appointment?: Appointment; // For editing
  onSave: (appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const APPOINTMENT_TYPE_OPTIONS = [
  { value: 'showing', label: '🏠 Property Showing', description: 'Show property to clients' },
  { value: 'consultation', label: '💬 Consultation', description: 'Client consultation meeting' },
  { value: 'meeting', label: '🤝 Meeting', description: 'General business meeting' },
  { value: 'inspection', label: '🔍 Inspection', description: 'Property inspection' },
  { value: 'closing', label: '📋 Closing', description: 'Final closing meeting' },
  { value: 'other', label: '📝 Other', description: 'Other appointment type' },
];

const STATUS_OPTIONS = [
  { value: 'scheduled', label: 'Scheduled', description: 'Appointment scheduled' },
  { value: 'confirmed', label: 'Confirmed', description: 'Appointment confirmed' },
  { value: 'completed', label: 'Completed', description: 'Successfully completed' },
  { value: 'cancelled', label: 'Cancelled', description: 'Appointment cancelled' },
  { value: 'no-show', label: 'No Show', description: 'Client did not show up' },
];

const AGENT_OPTIONS = [
  'Sarah Wilson',
  'Mike Chen', 
  'Lisa Park',
  'Tom Johnson',
  'Alex Rodriguez',
  'Emma Davis',
  'James Brown',
  'Unassigned'
];

const DURATION_OPTIONS = [
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
  { value: 120, label: '2 hours' },
  { value: 180, label: '3 hours' },
];

export function AppointmentModal({ appointment, onSave, open, onOpenChange, trigger }: AppointmentModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: {
      title: '',
      client_name: '',
      client_phone: '',
      client_email: '',
      appointment_type: 'showing',
      start_date: '',
      start_time: '',
      duration: 60,
      location: '',
      property_address: '',
      assigned_agent: '',
      related_property: '',
      related_client: '',
      notes: '',
      status: 'scheduled',
    },
  });

  const watchedType = watch('appointment_type');
  const watchedStatus = watch('status');

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (appointment && isOpen) {
      const startDateTime = new Date(appointment.start_time);
      const endDateTime = new Date(appointment.end_time);
      const duration = Math.round((endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60));

      reset({
        title: appointment.title,
        client_name: appointment.client_name,
        client_phone: appointment.client_phone || '',
        client_email: appointment.client_email || '',
        appointment_type: appointment.appointment_type,
        start_date: startDateTime.toISOString().split('T')[0],
        start_time: startDateTime.toTimeString().slice(0, 5),
        duration: appointment.duration || duration,
        location: appointment.location || '',
        property_address: appointment.property_address || '',
        assigned_agent: appointment.assigned_agent || '',
        related_property: appointment.related_property || '',
        related_client: appointment.related_client || '',
        notes: appointment.notes || '',
        status: appointment.status,
      });
    } else if (!appointment && isOpen) {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      
      reset({
        title: '',
        client_name: '',
        client_phone: '',
        client_email: '',
        appointment_type: 'showing',
        start_date: tomorrow.toISOString().split('T')[0],
        start_time: '09:00',
        duration: 60,
        location: '',
        property_address: '',
        assigned_agent: '',
        related_property: '',
        related_client: '',
        notes: '',
        status: 'scheduled',
      });
    }
  }, [appointment, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: AppointmentFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Create start and end times
      const startDateTime = new Date(`${data.start_date}T${data.start_time}`);
      const endDateTime = new Date(startDateTime.getTime() + data.duration * 60 * 1000);

      // Transform data for API
      const appointmentData = {
        title: data.title,
        client_name: data.client_name,
        client_phone: data.client_phone,
        client_email: data.client_email,
        appointment_type: data.appointment_type,
        start_time: startDateTime,
        end_time: endDateTime,
        location: data.location,
        property_address: data.property_address,
        assigned_agent: data.assigned_agent,
        related_property: data.related_property,
        related_client: data.related_client,
        notes: data.notes,
        status: data.status,
        duration: data.duration,
      };

      onSave(appointmentData);

      toast({
        title: appointment ? "Appointment Updated" : "Appointment Created",
        description: appointment 
          ? `${data.title} has been updated successfully.`
          : `${data.title} has been scheduled.`,
      });

      handleOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {appointment ? 'Edit Appointment' : 'Schedule New Appointment'}
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Basic Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Appointment Title *
              </Label>
              <Input
                id="title"
                {...register('title')}
                placeholder="Enter appointment title"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && (
                <p className="text-sm text-red-500">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="client_name" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Client Name *
              </Label>
              <Input
                id="client_name"
                {...register('client_name')}
                placeholder="Enter client name"
                className={errors.client_name ? 'border-red-500' : ''}
              />
              {errors.client_name && (
                <p className="text-sm text-red-500">{errors.client_name.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="client_phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Client Phone
              </Label>
              <Input
                id="client_phone"
                {...register('client_phone')}
                placeholder="(555) 123-4567"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="client_email" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Client Email
              </Label>
              <Input
                id="client_email"
                type="email"
                {...register('client_email')}
                placeholder="client@example.com"
                className={errors.client_email ? 'border-red-500' : ''}
              />
              {errors.client_email && (
                <p className="text-sm text-red-500">{errors.client_email.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Appointment Details */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Appointment Details</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Type *
              </Label>
              <Select
                value={watchedType}
                onValueChange={(value) => setValue('appointment_type', value as any)}
              >
                <SelectTrigger className={errors.appointment_type ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TYPE_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.appointment_type && (
                <p className="text-sm text-red-500">{errors.appointment_type.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                Status *
              </Label>
              <Select
                value={watchedStatus}
                onValueChange={(value) => setValue('status', value as any)}
              >
                <SelectTrigger className={errors.status ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-red-500">{errors.status.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Date & Time */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Date & Time</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Date *
              </Label>
              <Input
                id="start_date"
                type="date"
                {...register('start_date')}
                className={errors.start_date ? 'border-red-500' : ''}
              />
              {errors.start_date && (
                <p className="text-sm text-red-500">{errors.start_date.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="start_time" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Start Time *
              </Label>
              <Input
                id="start_time"
                type="time"
                {...register('start_time')}
                className={errors.start_time ? 'border-red-500' : ''}
              />
              {errors.start_time && (
                <p className="text-sm text-red-500">{errors.start_time.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Duration *
              </Label>
              <Select
                value={watch('duration')?.toString()}
                onValueChange={(value) => setValue('duration', parseInt(value))}
              >
                <SelectTrigger className={errors.duration ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  {DURATION_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.duration && (
                <p className="text-sm text-red-500">{errors.duration.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Location & Assignment */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Location & Assignment</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="location" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </Label>
              <Input
                id="location"
                {...register('location')}
                placeholder="e.g., Main Office, Property Location"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                Assigned Agent
              </Label>
              <Select
                value={watch('assigned_agent') || 'unassigned'}
                onValueChange={(value) => setValue('assigned_agent', value === 'unassigned' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select agent" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {AGENT_OPTIONS.filter(agent => agent !== 'Unassigned').map(agent => (
                    <SelectItem key={agent} value={agent}>
                      {agent}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="property_address" className="flex items-center gap-2">
              <Building className="h-4 w-4" />
              Property Address
            </Label>
            <Input
              id="property_address"
              {...register('property_address')}
              placeholder="Enter property address if applicable"
            />
          </div>
        </div>

        {/* Related Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Related Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="related_property">Related Property</Label>
              <Input
                id="related_property"
                {...register('related_property')}
                placeholder="Property name or ID"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="related_client">Related Client</Label>
              <Input
                id="related_client"
                {...register('related_client')}
                placeholder="Client name or ID"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Notes
            </Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Add any additional notes about this appointment..."
              rows={3}
            />
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-w-[120px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {appointment ? 'Update Appointment' : 'Schedule Appointment'}
                </>
              )}
            </Button>
          </motion.div>
        </div>
      </form>
    </DialogContent>
  );

  if (trigger) {
    return (
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          {trigger}
        </DialogTrigger>
        {modalContent}
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {modalContent}
    </Dialog>
  );
}

// Default trigger component for Add New Appointment
export function AddAppointmentButton({ onSave }: { onSave: (appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <AppointmentModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            New Appointment
          </Button>
        </motion.div>
      }
    />
  );
}

