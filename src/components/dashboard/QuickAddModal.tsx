// Quick Add Modal Component
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Plus, 
  Users, 
  UserPlus, 
  Handshake, 
  Calendar,
  MessageCircle,
  Building,
  ArrowRight,
  Zap,
  Clock,
  Target
} from 'lucide-react';

interface QuickAddOption {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  action: () => void;
  category: 'core' | 'communication' | 'planning';
}

interface QuickAddModalProps {
  onAddClient: () => void;
  onAddLead: () => void;
  onAddDeal: () => void;
  onAddAppointment: () => void;
  onAddProperty: () => void;
  trigger?: React.ReactNode;
}

export function QuickAddModal({
  onAddClient,
  onAddLead,
  onAddDeal,
  onAddAppointment,
  onAddProperty,
  trigger
}: QuickAddModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'core' | 'communication' | 'planning'>('all');
  const { toast } = useToast();

  const quickAddOptions: QuickAddOption[] = [
    {
      id: 'client',
      title: 'New Client',
      description: 'Add a new client to your database',
      icon: <Users className="h-6 w-6" />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 hover:bg-blue-100',
      action: () => {
        onAddClient();
        setIsOpen(false);
        toast({
          title: "Opening Client Form",
          description: "Add new client to your database",
        });
      },
      category: 'core'
    },
    {
      id: 'lead',
      title: 'New Lead',
      description: 'Capture a new potential client',
      icon: <UserPlus className="h-6 w-6" />,
      color: 'text-green-600',
      bgColor: 'bg-green-50 hover:bg-green-100',
      action: () => {
        onAddLead();
        setIsOpen(false);
        toast({
          title: "Opening Lead Form",
          description: "Capture new lead information",
        });
      },
      category: 'core'
    },
    {
      id: 'deal',
      title: 'New Deal',
      description: 'Create a new business opportunity',
      icon: <Handshake className="h-6 w-6" />,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50 hover:bg-purple-100',
      action: () => {
        onAddDeal();
        setIsOpen(false);
        toast({
          title: "Opening Deal Form",
          description: "Create new business opportunity",
        });
      },
      category: 'core'
    },
    {
      id: 'appointment',
      title: 'New Appointment',
      description: 'Schedule a meeting or showing',
      icon: <Calendar className="h-6 w-6" />,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50 hover:bg-orange-100',
      action: () => {
        onAddAppointment();
        setIsOpen(false);
        toast({
          title: "Opening Calendar",
          description: "Schedule new appointment",
        });
      },
      category: 'planning'
    },
    {
      id: 'property',
      title: 'New Property',
      description: 'Add a property listing',
      icon: <Building className="h-6 w-6" />,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50 hover:bg-indigo-100',
      action: () => {
        onAddProperty();
        setIsOpen(false);
        toast({
          title: "Opening Property Form",
          description: "Add new property listing",
        });
      },
      category: 'core'
    },
  ];

  const categories = [
    { id: 'all', label: 'All', icon: <Zap className="h-4 w-4" /> },
    { id: 'core', label: 'Core', icon: <Target className="h-4 w-4" /> },
    { id: 'planning', label: 'Planning', icon: <Clock className="h-4 w-4" /> },
  ];

  const filteredOptions = selectedCategory === 'all' 
    ? quickAddOptions 
    : quickAddOptions.filter(option => option.category === selectedCategory);

  const modalContent = (
    <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Quick Add
        </DialogTitle>
        <p className="text-sm text-muted-foreground">
          Quickly create new items in your CRM
        </p>
      </DialogHeader>

      <div className="space-y-6">
        {/* Category Filter */}
        <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-lg">
          {categories.map(category => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id as any)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                selectedCategory === category.id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {category.icon}
              {category.label}
            </button>
          ))}
        </div>

        {/* Quick Add Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AnimatePresence>
            {filteredOptions.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card 
                  className={`cursor-pointer transition-all duration-200 hover:shadow-md border-2 hover:border-gray-300 ${option.bgColor}`}
                  onClick={option.action}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${option.bgColor.replace('hover:', '')} ${option.color}`}>
                          {option.icon}
                        </div>
                        <div className="space-y-1">
                          <h3 className="font-semibold text-gray-900">{option.title}</h3>
                          <p className="text-sm text-gray-600">{option.description}</p>
                          <Badge variant="outline" className="text-xs">
                            {option.category}
                          </Badge>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Quick Actions Footer */}
        <div className="pt-4 border-t">
          <div className="grid grid-cols-3 gap-3">
            <motion.div whileHover={{ scale: 1.02 }}>
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => {
                  onAddClient();
                  setIsOpen(false);
                }}
              >
                <Users className="h-4 w-4 mr-2" />
                Client
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }}>
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => {
                  onAddLead();
                  setIsOpen(false);
                }}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Lead
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }}>
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => {
                  onAddDeal();
                  setIsOpen(false);
                }}
              >
                <Handshake className="h-4 w-4 mr-2" />
                Deal
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </DialogContent>
  );

  if (trigger) {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          {trigger}
        </DialogTrigger>
        {modalContent}
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {modalContent}
    </Dialog>
  );
}

// Default trigger component
export function QuickAddButton({ 
  onAddClient,
  onAddLead,
  onAddDeal,
  onAddAppointment,
  onAddProperty
}: Omit<QuickAddModalProps, 'trigger'>) {
  return (
    <QuickAddModal
      onAddClient={onAddClient}
      onAddLead={onAddLead}
      onAddDeal={onAddDeal}
      onAddAppointment={onAddAppointment}
      onAddProperty={onAddProperty}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-200">
            <Plus className="h-4 w-4 mr-2" />
            Quick Add
          </Button>
        </motion.div>
      }
    />
  );
}





