// Add/Edit Commission Modal Component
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
import { Commission } from '@/hooks/useFinance';
import { 
  Plus, 
  DollarSign, 
  User, 
  Calendar, 
  Percent, 
  Home, 
  FileText, 
  Loader2,
  UserCheck
} from 'lucide-react';

// Form validation schema
const commissionFormSchema = z.object({
  deal_title: z.string().min(2, 'Deal title must be at least 2 characters'),
  client_name: z.string().min(2, 'Client name is required'),
  sale_price: z.number().min(1, 'Sale price must be greater than 0'),
  commission_rate: z.number().min(0.001).max(1, 'Commission rate must be between 0.1% and 100%'),
  status: z.enum(['pending', 'paid', 'disputed', 'cancelled'], {
    required_error: 'Please select a status',
  }),
  due_date: z.string().min(1, 'Due date is required'),
  paid_date: z.string().optional(),
  agent_name: z.string().min(1, 'Agent name is required'),
  property_address: z.string().optional(),
  notes: z.string().optional(),
});

type CommissionFormData = z.infer<typeof commissionFormSchema>;

interface CommissionModalProps {
  commission?: Commission; // For editing
  onSave: (commissionData: Omit<Commission, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const COMMISSION_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', description: 'Commission not yet paid', color: 'text-yellow-600' },
  { value: 'paid', label: 'Paid', description: 'Commission has been paid', color: 'text-green-600' },
  { value: 'disputed', label: 'Disputed', description: 'Commission under dispute', color: 'text-red-600' },
  { value: 'cancelled', label: 'Cancelled', description: 'Commission cancelled', color: 'text-gray-600' },
];

const AGENT_OPTIONS = [
  'Sarah Wilson',
  'Mike Chen', 
  'Lisa Park',
  'Tom Johnson',
  'Alex Rodriguez',
  'Emma Davis',
  'James Brown',
  'Robert Smith',
  'Jennifer Taylor'
];

const COMMON_COMMISSION_RATES = [
  { value: 0.025, label: '2.5%' },
  { value: 0.03, label: '3.0%' },
  { value: 0.035, label: '3.5%' },
  { value: 0.04, label: '4.0%' },
  { value: 0.045, label: '4.5%' },
  { value: 0.05, label: '5.0%' },
  { value: 0.055, label: '5.5%' },
  { value: 0.06, label: '6.0%' },
  { value: 0.065, label: '6.5%' },
  { value: 0.07, label: '7.0%' },
];

export function CommissionModal({ commission, onSave, open, onOpenChange, trigger }: CommissionModalProps) {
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
  } = useForm<CommissionFormData>({
    resolver: zodResolver(commissionFormSchema),
    defaultValues: {
      deal_title: '',
      client_name: '',
      sale_price: 0,
      commission_rate: 0.05, // Default 5%
      status: 'pending',
      due_date: '',
      paid_date: '',
      agent_name: '',
      property_address: '',
      notes: '',
    },
  });

  const watchedStatus = watch('status');
  const watchedSalePrice = watch('sale_price');
  const watchedCommissionRate = watch('commission_rate');

  // Calculate commission amount
  const commissionAmount = watchedSalePrice * watchedCommissionRate;

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (commission && isOpen) {
      reset({
        deal_title: commission.deal_title,
        client_name: commission.client_name,
        sale_price: commission.sale_price,
        commission_rate: commission.commission_rate,
        status: commission.status,
        due_date: commission.due_date,
        paid_date: commission.paid_date || '',
        agent_name: commission.agent_name,
        property_address: commission.property_address || '',
        notes: commission.notes || '',
      });
    } else if (!commission && isOpen) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 30); // Default due date 30 days from now
      
      reset({
        deal_title: '',
        client_name: '',
        sale_price: 0,
        commission_rate: 0.05,
        status: 'pending',
        due_date: tomorrow.toISOString().split('T')[0],
        paid_date: '',
        agent_name: '',
        property_address: '',
        notes: '',
      });
    }
  }, [commission, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: CommissionFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Transform data for API
      const commissionData = {
        deal_title: data.deal_title,
        client_name: data.client_name,
        sale_price: data.sale_price,
        commission_rate: data.commission_rate,
        commission_amount: data.sale_price * data.commission_rate,
        status: data.status,
        due_date: data.due_date,
        paid_date: data.paid_date || undefined,
        agent_name: data.agent_name,
        property_address: data.property_address,
        notes: data.notes,
      };

      onSave(commissionData);

      toast({
        title: commission ? "Commission Updated" : "Commission Created",
        description: commission 
          ? `${data.deal_title} commission has been updated successfully.`
          : `Commission for ${data.deal_title} has been created.`,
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
          <DollarSign className="h-5 w-5" />
          {commission ? 'Edit Commission' : 'Add New Commission'}
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Deal Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Deal Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="deal_title" className="flex items-center gap-2">
                <Home className="h-4 w-4" />
                Deal Title *
              </Label>
              <Input
                id="deal_title"
                {...register('deal_title')}
                placeholder="Enter deal title"
                className={errors.deal_title ? 'border-red-500' : ''}
              />
              {errors.deal_title && (
                <p className="text-sm text-red-500">{errors.deal_title.message}</p>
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

          <div className="space-y-2">
            <Label htmlFor="property_address" className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Property Address
            </Label>
            <Input
              id="property_address"
              {...register('property_address')}
              placeholder="Enter property address"
            />
          </div>
        </div>

        {/* Financial Details */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Financial Details</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sale_price" className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Sale Price *
              </Label>
              <Input
                id="sale_price"
                type="number"
                step="1000"
                {...register('sale_price', { valueAsNumber: true })}
                placeholder="0"
                className={errors.sale_price ? 'border-red-500' : ''}
              />
              {errors.sale_price && (
                <p className="text-sm text-red-500">{errors.sale_price.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Percent className="h-4 w-4" />
                Commission Rate *
              </Label>
              <div className="flex gap-2">
                <Select
                  value={watchedCommissionRate?.toString()}
                  onValueChange={(value) => setValue('commission_rate', parseFloat(value))}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select rate" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMON_COMMISSION_RATES.map(rate => (
                      <SelectItem key={rate.value} value={rate.value.toString()}>
                        {rate.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="0.001"
                  min="0.001"
                  max="1"
                  {...register('commission_rate', { valueAsNumber: true })}
                  placeholder="0.05"
                  className={`w-24 ${errors.commission_rate ? 'border-red-500' : ''}`}
                />
              </div>
              {errors.commission_rate && (
                <p className="text-sm text-red-500">{errors.commission_rate.message}</p>
              )}
            </div>
          </div>

          {/* Commission Amount Display */}
          {commissionAmount > 0 && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-green-800">Commission Amount:</span>
                <span className="text-lg font-bold text-green-900">
                  ${commissionAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Status and Management */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Status & Management</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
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
                  {COMMISSION_STATUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className={`font-medium ${option.color}`}>{option.label}</div>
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

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                Assigned Agent *
              </Label>
              <Select
                value={watch('agent_name')}
                onValueChange={(value) => setValue('agent_name', value)}
              >
                <SelectTrigger className={errors.agent_name ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select agent" />
                </SelectTrigger>
                <SelectContent>
                  {AGENT_OPTIONS.map(agent => (
                    <SelectItem key={agent} value={agent}>
                      {agent}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.agent_name && (
                <p className="text-sm text-red-500">{errors.agent_name.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Dates */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Important Dates</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="due_date" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Due Date *
              </Label>
              <Input
                id="due_date"
                type="date"
                {...register('due_date')}
                className={errors.due_date ? 'border-red-500' : ''}
              />
              {errors.due_date && (
                <p className="text-sm text-red-500">{errors.due_date.message}</p>
              )}
            </div>

            {watchedStatus === 'paid' && (
              <div className="space-y-2">
                <Label htmlFor="paid_date" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Paid Date
                </Label>
                <Input
                  id="paid_date"
                  type="date"
                  {...register('paid_date')}
                />
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Additional Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="notes" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Notes
            </Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Add any additional notes about this commission..."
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
                  {commission ? 'Update Commission' : 'Add Commission'}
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

// Default trigger component for Add New Commission
export function AddCommissionButton({ onSave }: { onSave: (commissionData: Omit<Commission, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <CommissionModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            Add Commission
          </Button>
        </motion.div>
      }
    />
  );
}

