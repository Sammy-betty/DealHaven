// Add/Edit Deal Modal Component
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
import { Deal } from '@/hooks/useDeals';
import { 
  Plus, 
  Handshake, 
  User, 
  DollarSign, 
  Target, 
  UserCheck, 
  Calendar,
  FileText, 
  Loader2,
  TrendingUp,
  Percent
} from 'lucide-react';

// Form validation schema
const dealFormSchema = z.object({
  name: z.string().min(2, 'Deal name must be at least 2 characters'),
  lead: z.string().min(2, 'Lead/Client name is required'),
  value: z.number().min(1, 'Deal value must be greater than 0'),
  stage: z.enum(['lead', 'qualified', 'proposal', 'negotiation', 'closed-won', 'closed-lost'], {
    required_error: 'Please select a stage',
  }),
  status: z.enum(['active', 'on-hold', 'completed', 'cancelled'], {
    required_error: 'Please select a status',
  }),
  assigned_agent: z.string().optional(),
  probability: z.number().min(0).max(100).optional(),
  close_date: z.string().optional(),
  notes: z.string().optional(),
  source: z.string().optional(),
});

type DealFormData = z.infer<typeof dealFormSchema>;

interface DealModalProps {
  deal?: Deal; // For editing
  onSave: (dealData: Omit<Deal, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const STAGE_OPTIONS = [
  { value: 'lead', label: '🔍 Lead', description: 'Initial contact' },
  { value: 'qualified', label: '✅ Qualified', description: 'Qualified opportunity' },
  { value: 'proposal', label: '📋 Proposal', description: 'Proposal submitted' },
  { value: 'negotiation', label: '💬 Negotiation', description: 'Negotiating terms' },
  { value: 'closed-won', label: '🎉 Closed Won', description: 'Deal successful' },
  { value: 'closed-lost', label: '❌ Closed Lost', description: 'Deal lost' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', description: 'Currently active' },
  { value: 'on-hold', label: 'On Hold', description: 'Temporarily paused' },
  { value: 'completed', label: 'Completed', description: 'Successfully completed' },
  { value: 'cancelled', label: 'Cancelled', description: 'Deal cancelled' },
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

export function DealModal({ deal, onSave, open, onOpenChange, trigger }: DealModalProps) {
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
  } = useForm<DealFormData>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: {
      name: '',
      lead: '',
      value: 0,
      stage: 'lead',
      status: 'active',
      assigned_agent: '',
      probability: undefined,
      close_date: '',
      notes: '',
      source: '',
    },
  });

  const watchedStage = watch('stage');
  const watchedStatus = watch('status');

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (deal && isOpen) {
      reset({
        name: deal.name,
        lead: deal.lead,
        value: deal.value,
        stage: deal.stage,
        status: deal.status,
        assigned_agent: deal.assigned_agent || '',
        probability: deal.probability || undefined,
        close_date: deal.close_date ? deal.close_date.split('T')[0] : '',
        notes: deal.notes || '',
        source: deal.source || '',
      });
    } else if (!deal && isOpen) {
      reset({
        name: '',
        lead: '',
        value: 0,
        stage: 'lead',
        status: 'active',
        assigned_agent: '',
        probability: undefined,
        close_date: '',
        notes: '',
        source: '',
      });
    }
  }, [deal, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: DealFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Transform data for API
      const dealData = {
        ...data,
        close_date: data.close_date ? new Date(data.close_date).toISOString() : undefined,
      };

      onSave(dealData);

      toast({
        title: deal ? "Deal Updated" : "Deal Created",
        description: deal 
          ? `${data.name} has been updated successfully.`
          : `${data.name} has been added to your pipeline.`,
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
          <Handshake className="h-5 w-5" />
          {deal ? 'Edit Deal' : 'Add New Deal'}
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Basic Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2">
                <Handshake className="h-4 w-4" />
                Deal Name *
              </Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="Enter deal name"
                className={errors.name ? 'border-red-500' : ''}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="lead" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Lead/Client *
              </Label>
              <Input
                id="lead"
                {...register('lead')}
                placeholder="Enter client or lead name"
                className={errors.lead ? 'border-red-500' : ''}
              />
              {errors.lead && (
                <p className="text-sm text-red-500">{errors.lead.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="value" className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Deal Value *
            </Label>
            <Input
              id="value"
              type="number"
              {...register('value', { valueAsNumber: true })}
              placeholder="0"
              className={errors.value ? 'border-red-500' : ''}
            />
            {errors.value && (
              <p className="text-sm text-red-500">{errors.value.message}</p>
            )}
          </div>
        </div>

        {/* Deal Classification */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Deal Classification</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Stage *
              </Label>
              <Select
                value={watchedStage}
                onValueChange={(value) => setValue('stage', value as any)}
              >
                <SelectTrigger className={errors.stage ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select stage" />
                </SelectTrigger>
                <SelectContent>
                  {STAGE_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.stage && (
                <p className="text-sm text-red-500">{errors.stage.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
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

        {/* Deal Tracking */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Deal Tracking</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <Label htmlFor="probability" className="flex items-center gap-2">
                <Percent className="h-4 w-4" />
                Probability (%)
              </Label>
              <Input
                id="probability"
                type="number"
                min="0"
                max="100"
                {...register('probability', { valueAsNumber: true })}
                placeholder="50"
                className={errors.probability ? 'border-red-500' : ''}
              />
              {errors.probability && (
                <p className="text-sm text-red-500">{errors.probability.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="close_date" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Expected Close Date
              </Label>
              <Input
                id="close_date"
                type="date"
                {...register('close_date')}
              />
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Additional Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="source">Deal Source</Label>
            <Input
              id="source"
              {...register('source')}
              placeholder="e.g., Cold Outreach, Referral, Website"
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
              placeholder="Add any additional notes about this deal..."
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
                  {deal ? 'Update Deal' : 'Create Deal'}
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

// Default trigger component for Add New Deal
export function AddDealButton({ onSave }: { onSave: (dealData: Omit<Deal, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <DealModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            New Deal
          </Button>
        </motion.div>
      }
    />
  );
}

