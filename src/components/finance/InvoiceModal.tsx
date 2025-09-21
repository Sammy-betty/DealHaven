// Add/Edit Invoice Modal Component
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
import { Invoice } from '@/hooks/useFinance';
import { 
  Plus, 
  DollarSign, 
  User, 
  Calendar, 
  FileText, 
  Loader2,
  Receipt,
  Mail
} from 'lucide-react';

// Form validation schema
const invoiceFormSchema = z.object({
  client_name: z.string().min(2, 'Client name is required'),
  client_email: z.string().email('Please enter a valid email address').optional().or(z.literal('')),
  amount: z.number().min(1, 'Amount must be greater than 0'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  status: z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled'], {
    required_error: 'Please select a status',
  }),
  issue_date: z.string().min(1, 'Issue date is required'),
  due_date: z.string().min(1, 'Due date is required'),
  invoice_number: z.string().min(1, 'Invoice number is required'),
  tax_amount: z.number().min(0, 'Tax amount cannot be negative').optional(),
  payment_terms: z.string().min(1, 'Payment terms are required'),
  notes: z.string().optional(),
});

type InvoiceFormData = z.infer<typeof invoiceFormSchema>;

interface InvoiceModalProps {
  invoice?: Invoice; // For editing
  onSave: (invoiceData: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const INVOICE_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', description: 'Invoice not yet sent', color: 'text-gray-600' },
  { value: 'sent', label: 'Sent', description: 'Invoice sent to client', color: 'text-blue-600' },
  { value: 'paid', label: 'Paid', description: 'Invoice has been paid', color: 'text-green-600' },
  { value: 'overdue', label: 'Overdue', description: 'Payment is overdue', color: 'text-red-600' },
  { value: 'cancelled', label: 'Cancelled', description: 'Invoice cancelled', color: 'text-gray-600' },
];

const PAYMENT_TERMS_OPTIONS = [
  'Net 15',
  'Net 30',
  'Net 45',
  'Net 60',
  'Due on Receipt',
  'Cash on Delivery',
  'Payment in Advance'
];

const TAX_RATES = [
  { value: 0, label: 'No Tax (0%)' },
  { value: 0.05, label: '5%' },
  { value: 0.08, label: '8%' },
  { value: 0.0825, label: '8.25%' },
  { value: 0.10, label: '10%' },
  { value: 0.125, label: '12.5%' },
];

export function InvoiceModal({ invoice, onSave, open, onOpenChange, trigger }: InvoiceModalProps) {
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
  } = useForm<InvoiceFormData>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      client_name: '',
      client_email: '',
      amount: 0,
      description: '',
      status: 'draft',
      issue_date: '',
      due_date: '',
      invoice_number: '',
      tax_amount: 0,
      payment_terms: 'Net 30',
      notes: '',
    },
  });

  const watchedStatus = watch('status');
  const watchedAmount = watch('amount');
  const watchedTaxAmount = watch('tax_amount') || 0;

  // Calculate total amount
  const totalAmount = watchedAmount + watchedTaxAmount;

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Generate invoice number
  const generateInvoiceNumber = () => {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `INV-${year}-${month}-${random}`;
  };

  // Populate form when editing
  useEffect(() => {
    if (invoice && isOpen) {
      reset({
        client_name: invoice.client_name,
        client_email: invoice.client_email || '',
        amount: invoice.amount,
        description: invoice.description,
        status: invoice.status,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        invoice_number: invoice.invoice_number,
        tax_amount: invoice.tax_amount || 0,
        payment_terms: invoice.payment_terms,
        notes: invoice.notes || '',
      });
    } else if (!invoice && isOpen) {
      const today = new Date();
      const dueDate = new Date(today);
      dueDate.setDate(dueDate.getDate() + 30); // Default due date 30 days from now
      
      reset({
        client_name: '',
        client_email: '',
        amount: 0,
        description: '',
        status: 'draft',
        issue_date: today.toISOString().split('T')[0],
        due_date: dueDate.toISOString().split('T')[0],
        invoice_number: generateInvoiceNumber(),
        tax_amount: 0,
        payment_terms: 'Net 30',
        notes: '',
      });
    }
  }, [invoice, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: InvoiceFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Transform data for API
      const invoiceData = {
        client_name: data.client_name,
        client_email: data.client_email,
        amount: data.amount,
        description: data.description,
        status: data.status,
        issue_date: data.issue_date,
        due_date: data.due_date,
        invoice_number: data.invoice_number,
        tax_amount: data.tax_amount || 0,
        total_amount: data.amount + (data.tax_amount || 0),
        payment_terms: data.payment_terms,
        notes: data.notes,
      };

      onSave(invoiceData);

      toast({
        title: invoice ? "Invoice Updated" : "Invoice Created",
        description: invoice 
          ? `Invoice ${data.invoice_number} has been updated successfully.`
          : `Invoice ${data.invoice_number} has been created.`,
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

  const setTaxByRate = (rate: number) => {
    const taxAmount = watchedAmount * rate;
    setValue('tax_amount', taxAmount);
  };

  const modalContent = (
    <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Receipt className="h-5 w-5" />
          {invoice ? 'Edit Invoice' : 'Create New Invoice'}
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Invoice Details */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Invoice Details</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="invoice_number" className="flex items-center gap-2">
                <Receipt className="h-4 w-4" />
                Invoice Number *
              </Label>
              <Input
                id="invoice_number"
                {...register('invoice_number')}
                placeholder="INV-2024-001"
                className={errors.invoice_number ? 'border-red-500' : ''}
              />
              {errors.invoice_number && (
                <p className="text-sm text-red-500">{errors.invoice_number.message}</p>
              )}
            </div>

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
                  {INVOICE_STATUS_OPTIONS.map(option => (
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
          </div>
        </div>

        {/* Client Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Client Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div className="space-y-2">
              <Label htmlFor="client_email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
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

        {/* Service Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Service Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Description *
            </Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Describe the services provided..."
              rows={3}
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && (
              <p className="text-sm text-red-500">{errors.description.message}</p>
            )}
          </div>
        </div>

        {/* Financial Details */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Financial Details</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount" className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Amount *
              </Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                {...register('amount', { valueAsNumber: true })}
                placeholder="0.00"
                className={errors.amount ? 'border-red-500' : ''}
              />
              {errors.amount && (
                <p className="text-sm text-red-500">{errors.amount.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Tax Amount
              </Label>
              <div className="flex gap-2">
                <Select onValueChange={(value) => setTaxByRate(parseFloat(value))}>
                  <SelectTrigger className="w-24">
                    <SelectValue placeholder="Rate" />
                  </SelectTrigger>
                  <SelectContent>
                    {TAX_RATES.map(rate => (
                      <SelectItem key={rate.value} value={rate.value.toString()}>
                        {rate.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="0.01"
                  {...register('tax_amount', { valueAsNumber: true })}
                  placeholder="0.00"
                  className="flex-1"
                />
              </div>
            </div>
          </div>

          {/* Total Amount Display */}
          {totalAmount > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Subtotal:</span>
                  <span>${watchedAmount?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Tax:</span>
                  <span>${watchedTaxAmount?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex items-center justify-between border-t pt-2">
                  <span className="font-bold text-blue-800">Total:</span>
                  <span className="text-lg font-bold text-blue-900">
                    ${totalAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dates and Terms */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Dates & Terms</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="issue_date" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Issue Date *
              </Label>
              <Input
                id="issue_date"
                type="date"
                {...register('issue_date')}
                className={errors.issue_date ? 'border-red-500' : ''}
              />
              {errors.issue_date && (
                <p className="text-sm text-red-500">{errors.issue_date.message}</p>
              )}
            </div>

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

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Payment Terms *
              </Label>
              <Select
                value={watch('payment_terms')}
                onValueChange={(value) => setValue('payment_terms', value)}
              >
                <SelectTrigger className={errors.payment_terms ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select terms" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_TERMS_OPTIONS.map(term => (
                    <SelectItem key={term} value={term}>
                      {term}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.payment_terms && (
                <p className="text-sm text-red-500">{errors.payment_terms.message}</p>
              )}
            </div>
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
              placeholder="Add any additional notes or payment instructions..."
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
                  {invoice ? 'Update Invoice' : 'Create Invoice'}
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

// Default trigger component for Add New Invoice
export function AddInvoiceButton({ onSave }: { onSave: (invoiceData: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <InvoiceModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
        </motion.div>
      }
    />
  );
}

