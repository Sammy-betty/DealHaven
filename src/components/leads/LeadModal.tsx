// Add/Edit Lead Modal Component
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
import { Lead } from '@/hooks/useLeads';
import { Plus, User, Mail, Phone, TrendingUp, DollarSign, FileText, Loader2 } from 'lucide-react';

// Form validation schema
const leadFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  score: z.enum(['hot', 'warm', 'cold'], {
    required_error: 'Please select a lead score',
  }),
  status: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost'], {
    required_error: 'Please select a status',
  }),
  estimated_value: z.number().min(0, 'Estimated value must be positive'),
  notes: z.string().optional(),
  source: z.string().optional(),
});

type LeadFormData = z.infer<typeof leadFormSchema>;

interface LeadModalProps {
  lead?: Lead; // For editing
  onSave: (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const SCORE_OPTIONS = [
  { value: 'hot', label: '🔥 Hot', description: 'High priority, ready to buy' },
  { value: 'warm', label: '🟡 Warm', description: 'Medium priority, interested' },
  { value: 'cold', label: '❄️ Cold', description: 'Low priority, early stage' },
];

const STATUS_OPTIONS = [
  { value: 'new', label: 'New', description: 'Just received' },
  { value: 'contacted', label: 'Contacted', description: 'Initial contact made' },
  { value: 'qualified', label: 'Qualified', description: 'Meets criteria' },
  { value: 'converted', label: 'Converted', description: 'Became customer' },
  { value: 'lost', label: 'Lost', description: 'No longer interested' },
];

export function LeadModal({ lead, onSave, open, onOpenChange, trigger }: LeadModalProps) {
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
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      score: 'warm',
      status: 'new',
      estimated_value: 0,
      notes: '',
      source: '',
    },
  });

  const watchedScore = watch('score');
  const watchedStatus = watch('status');

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (lead && isOpen) {
      reset({
        name: lead.name,
        email: lead.email,
        phone: lead.phone || '',
        score: lead.score,
        status: lead.status,
        estimated_value: lead.estimated_value,
        notes: lead.notes || '',
        source: lead.source || '',
      });
    } else if (!lead && isOpen) {
      reset({
        name: '',
        email: '',
        phone: '',
        score: 'warm',
        status: 'new',
        estimated_value: 0,
        notes: '',
        source: '',
      });
    }
  }, [lead, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: LeadFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      onSave(data);

      toast({
        title: lead ? "Lead Updated" : "Lead Created",
        description: lead 
          ? `${data.name} has been updated successfully.`
          : `${data.name} has been added to your leads.`,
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
    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          {lead ? 'Edit Lead' : 'Add New Lead'}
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
                Lead Name *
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

        {/* Lead Classification */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Lead Classification</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Score *
              </Label>
              <Select
                value={watchedScore}
                onValueChange={(value) => setValue('score', value as 'hot' | 'warm' | 'cold')}
              >
                <SelectTrigger className={errors.score ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select score" />
                </SelectTrigger>
                <SelectContent>
                  {SCORE_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.score && (
                <p className="text-sm text-red-500">{errors.score.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                Status *
              </Label>
              <Select
                value={watchedStatus}
                onValueChange={(value) => setValue('status', value as 'new' | 'contacted' | 'qualified' | 'converted' | 'lost')}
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

        {/* Financial Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Financial Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="estimated_value" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Estimated Value *
            </Label>
            <Input
              id="estimated_value"
              type="number"
              {...register('estimated_value', { valueAsNumber: true })}
              placeholder="0"
              className={errors.estimated_value ? 'border-red-500' : ''}
            />
            {errors.estimated_value && (
              <p className="text-sm text-red-500">{errors.estimated_value.message}</p>
            )}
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
              placeholder="Add any additional notes about this lead..."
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
                  {lead ? 'Update Lead' : 'Create Lead'}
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

// Default trigger component for Add New Lead
export function AddLeadButton({ onSave }: { onSave: (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <LeadModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            New Lead
          </Button>
        </motion.div>
      }
    />
  );
}

