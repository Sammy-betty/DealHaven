// Add/Edit Team Member Modal Component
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
import { TeamMember } from '@/hooks/useTeam';
import { 
  Plus, 
  User, 
  Mail, 
  Phone, 
  Shield, 
  Crown,
  Star,
  MapPin,
  Building,
  FileText, 
  Loader2
} from 'lucide-react';

// Form validation schema
const teamMemberFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  role: z.enum(['owner', 'admin', 'agent', 'assistant'], {
    required_error: 'Please select a role',
  }),
  status: z.enum(['active', 'inactive', 'pending'], {
    required_error: 'Please select a status',
  }),
  department: z.string().optional(),
  location: z.string().optional(),
  bio: z.string().optional(),
});

type TeamMemberFormData = z.infer<typeof teamMemberFormSchema>;

interface TeamMemberModalProps {
  member?: TeamMember; // For editing
  onSave: (memberData: Omit<TeamMember, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const ROLE_OPTIONS = [
  { 
    value: 'owner', 
    label: 'Owner', 
    description: 'Full access to all features and settings',
    icon: Crown,
    color: 'text-red-600'
  },
  { 
    value: 'admin', 
    label: 'Administrator', 
    description: 'Manage team, settings, and all business data',
    icon: Shield,
    color: 'text-blue-600'
  },
  { 
    value: 'agent', 
    label: 'Agent', 
    description: 'Manage clients, deals, properties, and documents',
    icon: Star,
    color: 'text-green-600'
  },
  { 
    value: 'assistant', 
    label: 'Assistant', 
    description: 'Limited access to support agent activities',
    icon: User,
    color: 'text-gray-600'
  },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', description: 'Member is active and can access the system' },
  { value: 'inactive', label: 'Inactive', description: 'Member account is temporarily disabled' },
  { value: 'pending', label: 'Pending', description: 'Invitation sent, waiting for acceptance' },
];

const DEPARTMENT_OPTIONS = [
  'Leadership',
  'Sales',
  'Operations',
  'Marketing',
  'Support',
  'Finance',
  'Legal',
  'Other'
];

export function TeamMemberModal({ member, onSave, open, onOpenChange, trigger }: TeamMemberModalProps) {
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
  } = useForm<TeamMemberFormData>({
    resolver: zodResolver(teamMemberFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'agent',
      status: 'active',
      department: '',
      location: '',
      bio: '',
    },
  });

  const watchedRole = watch('role');
  const watchedStatus = watch('status');

  // Handle external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (member && isOpen) {
      reset({
        name: member.name,
        email: member.email,
        phone: member.phone || '',
        role: member.role,
        status: member.status,
        department: member.department || '',
        location: member.location || '',
        bio: member.bio || '',
      });
    } else if (!member && isOpen) {
      reset({
        name: '',
        email: '',
        phone: '',
        role: 'agent',
        status: 'active',
        department: '',
        location: '',
        bio: '',
      });
    }
  }, [member, isOpen, reset]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  const onSubmit = async (data: TeamMemberFormData) => {
    try {
      setIsSubmitting(true);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Transform data for API
      const memberData = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        status: data.status,
        department: data.department,
        location: data.location,
        bio: data.bio,
        joined_date: member?.joined_date || new Date().toISOString(),
        last_active: member?.last_active || new Date().toISOString(),
        deals_count: member?.deals_count || 0,
        clients_count: member?.clients_count || 0,
        revenue_generated: member?.revenue_generated || 0,
        permissions: [], // Will be set by the hook based on role
        avatar: member?.avatar,
      };

      onSave(memberData);

      toast({
        title: member ? "Team Member Updated" : "Team Member Added",
        description: member 
          ? `${data.name} has been updated successfully.`
          : `${data.name} has been added to the team.`,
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

  const selectedRole = ROLE_OPTIONS.find(role => role.value === watchedRole);
  const selectedStatus = STATUS_OPTIONS.find(status => status.value === watchedStatus);

  const modalContent = (
    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          {member ? 'Edit Team Member' : 'Add New Team Member'}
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
                Full Name *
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
                Email Address *
              </Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="Enter email address"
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

        {/* Role & Status */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Role & Status</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Role *
              </Label>
              <Select
                value={watchedRole}
                onValueChange={(value) => setValue('role', value as any)}
              >
                <SelectTrigger className={errors.role ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map(role => {
                    const Icon = role.icon;
                    return (
                      <SelectItem key={role.value} value={role.value}>
                        <div className="flex items-center gap-2">
                          <Icon className={`h-4 w-4 ${role.color}`} />
                          <div>
                            <div className="font-medium">{role.label}</div>
                            <div className="text-xs text-muted-foreground">{role.description}</div>
                          </div>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {errors.role && (
                <p className="text-sm text-red-500">{errors.role.message}</p>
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
                  {STATUS_OPTIONS.map(status => (
                    <SelectItem key={status.value} value={status.value}>
                      <div>
                        <div className="font-medium">{status.label}</div>
                        <div className="text-xs text-muted-foreground">{status.description}</div>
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

          {/* Role Permissions Preview */}
          {selectedRole && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <selectedRole.icon className={`h-4 w-4 ${selectedRole.color}`} />
                <span className="font-medium">{selectedRole.label} Permissions</span>
              </div>
              <p className="text-sm text-muted-foreground">{selectedRole.description}</p>
            </div>
          )}
        </div>

        {/* Additional Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Additional Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Department
              </Label>
              <Select
                value={watch('department') || 'other'}
                onValueChange={(value) => setValue('department', value === 'other' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_OPTIONS.map(dept => (
                    <SelectItem key={dept.toLowerCase()} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </Label>
              <Input
                id="location"
                {...register('location')}
                placeholder="City, State"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Bio
            </Label>
            <Textarea
              id="bio"
              {...register('bio')}
              placeholder="Brief description of the team member's role and expertise..."
              rows={3}
            />
          </div>
        </div>

        {/* Performance Info (for existing members) */}
        {member && (
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">Performance Summary</h3>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{member.deals_count}</div>
                <div className="text-sm text-muted-foreground">Deals</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{member.clients_count}</div>
                <div className="text-sm text-muted-foreground">Clients</div>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  ${(member.revenue_generated / 1000000).toFixed(1)}M
                </div>
                <div className="text-sm text-muted-foreground">Revenue</div>
              </div>
            </div>
          </div>
        )}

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
                  {member ? 'Update Member' : 'Add Member'}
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

// Default trigger component for Add New Team Member
export function AddTeamMemberButton({ onSave }: { onSave: (memberData: Omit<TeamMember, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <TeamMemberModal
      onSave={onSave}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            Add Team Member
          </Button>
        </motion.div>
      }
    />
  );
}

