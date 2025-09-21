// Add/Edit Client Modal Component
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
import { Client } from '@/hooks/useClients';
import { 
  Plus, 
  User, 
  Mail, 
  Phone, 
  DollarSign, 
  UserCheck, 
  Calendar,
  FileText, 
  Loader2,
  Building,
  Target
} from 'lucide-react';

// Form validation schema
const clientFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  type: z.enum(['buyer', 'seller', 'both', 'investor', 'renter'], {
    required_error: 'Please select a client type',
  }),
  status: z.enum(['active', 'potential', 'inactive', 'closed'], {
    required_error: 'Please select a status',
  }),
  budget_min: z.number().min(0, 'Budget must be positive').optional(),
  budget_max: z.number().min(0, 'Budget must be positive').optional(),
  assigned_agent: z.string().optional(),
  last_contact: z.string().optional(),
  notes: z.string().optional(),
  source: z.string().optional(),
}).refine((data) => {
  if (data.budget_min && data.budget_max && data.budget_min > data.budget_max) {
    return false;
  }
  return true;
}, {
  message: "Minimum budget cannot be greater than maximum budget",
  path: ["budget_max"],
});

type ClientFormData = z.infer<typeof clientFormSchema>;

interface ClientModalProps {
  client?: Client; // For editing
  onSave: (clientData: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const TYPE_OPTIONS = [
  { value: 'buyer', label: '🏠 Buyer', description: 'Looking to purchase property' },
  { value: 'seller', label: '💰 Seller', description: 'Looking to sell property' },
  { value: 'both', label: '🔄 Both', description: 'Buying and selling' },
  { value: 'investor', label: '📈 Investor', description: 'Investment properties' },
  { value: 'renter', label: '🏢 Renter', description: 'Looking to rent' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', description: 'Currently engaged' },
  { value: 'potential', label: 'Potential', description: 'In pipeline' },
  { value: 'inactive', label: 'Inactive', description: 'Not currently active' },
  { value: 'closed', label: 'Closed', description: 'Deal completed' },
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

export function ClientModal({ client, onSave, open, onOpenChange, trigger }: ClientModalProps) {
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
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      type: 'buyer',
      status: 'potential',
      budget_min: undefined,
      budget_max: undefined,
      assigned_agent: '',
      last_contact: '',
      notes: '',
      source: '',
    },
  });

  const watchedType = watch('type');
  const watchedStatus = watch('status');

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (client && isOpen) {
      reset({
        name: client.name,
        email: client.email,
        phone: client.phone || '',
        type: client.type,
        status: client.status,
        budget_min: client.budget_min || undefined,
        budget_max: client.budget_max || undefined,
        assigned_agent: client.assigned_agent || '',
        last_contact: client.last_contact ? client.last_contact.split('T')[0] : '',
        notes: client.notes || '',
        source: client.source || '',
      });
    } else if (!client && isOpen) {
      reset({
        name: '',
        email: '',
        phone: '',
        type: 'buyer',
        status: 'potential',
        budget_min: undefined,
        budget_max: undefined,
        assigned_agent: '',
        last_contact: '',
        notes: '',
        source: '',
      });
    }
  }, [client, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: ClientFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Transform data for API
      const clientData = {
        ...data,
        last_contact: data.last_contact ? new Date(data.last_contact).toISOString() : undefined,
        // Add default properties that might be in the full Client interface
        address: '',
        city: '',
        state: '',
        zip_code: '',
        communication_preference: 'email',
        preferred_locations: [],
        property_preferences: [],
        tags: []
      };

      onSave(clientData);

      toast({
        title: client ? "Client Updated" : "Client Created",
        description: client 
          ? `${data.name} has been updated successfully.`
          : `${data.name} has been added to your clients.`,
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
          <User className="h-5 w-5" />
          {client ? 'Edit Client' : 'Add New Client'}
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Basic Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Client Name *
              </Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="Enter full name"
                className={errors.name ? 'border-red-500' : ''}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email *
              </Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="email@example.com"
                className={errors.email ? 'border-red-500' : ''}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Phone Number
            </Label>
            <Input
              id="phone"
              {...register('phone')}
              placeholder="(555) 123-4567"
            />
          </div>
        </div>

        {/* Client Classification */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Client Classification</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Type *
              </Label>
              <Select
                value={watchedType}
                onValueChange={(value) => setValue('type', value as any)}
              >
                <SelectTrigger className={errors.type ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && (
                <p className="text-sm text-red-500">{errors.type.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Target className="h-4 w-4" />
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

        {/* Budget Information */}
        {(watchedType === 'buyer' || watchedType === 'both' || watchedType === 'investor' || watchedType === 'renter') && (
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">Budget Information</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="budget_min" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Minimum Budget
                </Label>
                <Input
                  id="budget_min"
                  type="number"
                  {...register('budget_min', { valueAsNumber: true })}
                  placeholder="0"
                  className={errors.budget_min ? 'border-red-500' : ''}
                />
                {errors.budget_min && (
                  <p className="text-sm text-red-500">{errors.budget_min.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget_max" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Maximum Budget
                </Label>
                <Input
                  id="budget_max"
                  type="number"
                  {...register('budget_max', { valueAsNumber: true })}
                  placeholder="0"
                  className={errors.budget_max ? 'border-red-500' : ''}
                />
                {errors.budget_max && (
                  <p className="text-sm text-red-500">{errors.budget_max.message}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Assignment and Contact */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Assignment & Contact</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div className="space-y-2">
              <Label htmlFor="last_contact" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Last Contact
              </Label>
              <Input
                id="last_contact"
                type="date"
                {...register('last_contact')}
              />
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Additional Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="source">Lead Source</Label>
            <Input
              id="source"
              {...register('source')}
              placeholder="e.g., Website, Referral, Social Media"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Notes
            </Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Add any additional notes about this client..."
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
              className="min-w-[100px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {client ? 'Update Client' : 'Create Client'}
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

// Default trigger component for Add New Client
export function AddClientButton({ onSave }: { onSave: (clientData: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <ClientModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        </motion.div>
      }
    />
  );
}

