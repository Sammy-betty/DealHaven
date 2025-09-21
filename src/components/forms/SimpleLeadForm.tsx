// Simple lead capture form for homepage

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { leadCaptureManager } from '@/lib/leads/lead-capture-system';
import { DemoRequestData } from '@/lib/integrations/marketing-automation';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface SimpleLeadFormProps {
  className?: string;
}

export const SimpleLeadForm: React.FC<SimpleLeadFormProps> = ({ className = "" }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.email.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide your name and email address.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Get UTM parameters
      const utmParams = leadCaptureManager.getUTMParameters();

      // Prepare demo request data
      const demoData: DemoRequestData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        company: formData.company.trim() || undefined,
        source: 'homepage_demo',
        ...utmParams,
      };

      // Submit to backend
      const result = await leadCaptureManager.submitDemoRequest(demoData);

      if (result.success) {
        toast({
          title: "Thank you!",
          description: "We've received your demo request. Our team will reach out within 24 hours to schedule your personalized demo.",
        });
        
        // Reset form
        setFormData({
          name: '',
          email: '',
          company: '',
        });
      } else {
        if (result.validationErrors) {
          const errorMessages = Object.values(result.validationErrors).flat();
          toast({
            title: "Please check your information",
            description: errorMessages[0],
            variant: "destructive",
          });
        } else {
          toast({
            title: "Error",
            description: result.error || "Something went wrong. Please try again.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Demo request error:', error);
      toast({
        title: "Error",
        description: "Unable to submit your request. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`grid md:grid-cols-3 gap-4 ${className}`}>
      <Input
        placeholder="Your name"
        value={formData.name}
        onChange={(e) => handleInputChange('name', e.target.value)}
        required
      />
      <Input
        type="email"
        placeholder="Email"
        value={formData.email}
        onChange={(e) => handleInputChange('email', e.target.value)}
        required
      />
      <Input
        placeholder="Company (optional)"
        value={formData.company}
        onChange={(e) => handleInputChange('company', e.target.value)}
      />
      <div className="md:col-span-3">
        <Button 
          variant="hero" 
          size="lg" 
          type="submit"
          disabled={isSubmitting}
          className="w-full md:w-auto"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isSubmitting ? 'Submitting...' : 'Send request'}
        </Button>
      </div>
    </form>
  );
};
