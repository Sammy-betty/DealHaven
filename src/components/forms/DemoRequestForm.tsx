// Enhanced demo request form with backend integration

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { leadCaptureManager } from '@/lib/leads/lead-capture-system';
import { DemoRequestData } from '@/lib/integrations/marketing-automation';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface DemoRequestFormProps {
  title?: string;
  description?: string;
  className?: string;
}

export const DemoRequestForm: React.FC<DemoRequestFormProps> = ({
  title = "Request a personalized demo",
  description = "See how DealHaven Suite can transform your real estate business",
  className = "",
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    companySize: '',
    industry: '',
    currentCrm: '',
    painPoints: [] as string[],
    preferredTime: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePainPointsChange = (painPoint: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      painPoints: checked
        ? [...prev.painPoints, painPoint]
        : prev.painPoints.filter(p => p !== painPoint),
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
        phone: formData.phone.trim() || undefined,
        company: formData.company.trim() || undefined,
        company_size: (formData.companySize as any) || undefined,
        industry: formData.industry.trim() || undefined,
        current_crm: formData.currentCrm.trim() || undefined,
        pain_points: formData.painPoints.length > 0 ? formData.painPoints : undefined,
        preferred_time: formData.preferredTime.trim() || undefined,
        message: formData.message.trim() || undefined,
        source: 'demo_form',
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
          phone: '',
          company: '',
          companySize: '',
          industry: '',
          currentCrm: '',
          painPoints: [],
          preferredTime: '',
          message: '',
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

  const painPointOptions = [
    'Lead management and tracking',
    'Deal pipeline visibility',
    'Client communication',
    'Property listing management',
    'Team collaboration',
    'Analytics and reporting',
    'Integration with other tools',
    'Mobile accessibility',
  ];

  const companySizeOptions = [
    { value: '1-10', label: '1-10 employees' },
    { value: '11-50', label: '11-50 employees' },
    { value: '51-200', label: '51-200 employees' },
    { value: '201-1000', label: '201-1000 employees' },
    { value: '1000+', label: '1000+ employees' },
  ];

  const industryOptions = [
    'Residential Real Estate',
    'Commercial Real Estate',
    'Property Management',
    'Real Estate Development',
    'Real Estate Investment',
    'Other',
  ];

  const timeSlotOptions = [
    'Morning (9-11 AM)',
    'Midday (11 AM-1 PM)',
    'Afternoon (1-4 PM)',
    'Evening (4-6 PM)',
  ];

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Contact Information */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-2">
                Name *
              </label>
              <Input
                id="name"
                type="text"
                placeholder="Your full name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email *
              </label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium mb-2">
                Phone
              </label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="company" className="block text-sm font-medium mb-2">
                Company
              </label>
              <Input
                id="company"
                type="text"
                placeholder="Your company name"
                value={formData.company}
                onChange={(e) => handleInputChange('company', e.target.value)}
              />
            </div>
          </div>

          {/* Company Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="companySize" className="block text-sm font-medium mb-2">
                Company Size
              </label>
              <Select value={formData.companySize} onValueChange={(value) => handleInputChange('companySize', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select company size" />
                </SelectTrigger>
                <SelectContent>
                  {companySizeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="industry" className="block text-sm font-medium mb-2">
                Industry
              </label>
              <Select value={formData.industry} onValueChange={(value) => handleInputChange('industry', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your industry" />
                </SelectTrigger>
                <SelectContent>
                  {industryOptions.map((industry) => (
                    <SelectItem key={industry} value={industry}>
                      {industry}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="currentCrm" className="block text-sm font-medium mb-2">
                Current CRM/System
              </label>
              <Input
                id="currentCrm"
                type="text"
                placeholder="e.g., Salesforce, HubSpot, Excel"
                value={formData.currentCrm}
                onChange={(e) => handleInputChange('currentCrm', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="preferredTime" className="block text-sm font-medium mb-2">
                Preferred Demo Time
              </label>
              <Select value={formData.preferredTime} onValueChange={(value) => handleInputChange('preferredTime', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select preferred time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlotOptions.map((slot) => (
                    <SelectItem key={slot} value={slot}>
                      {slot}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Pain Points */}
          <div>
            <label className="block text-sm font-medium mb-3">
              What challenges are you looking to solve? (Select all that apply)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {painPointOptions.map((painPoint) => (
                <label key={painPoint} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.painPoints.includes(painPoint)}
                    onChange={(e) => handlePainPointsChange(painPoint, e.target.checked)}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="text-sm">{painPoint}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Message */}
          <div>
            <label htmlFor="message" className="block text-sm font-medium mb-2">
              Additional Message
            </label>
            <Textarea
              id="message"
              placeholder="Tell us more about your specific needs or questions..."
              value={formData.message}
              onChange={(e) => handleInputChange('message', e.target.value)}
              rows={4}
            />
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <Button 
              type="submit" 
              size="lg" 
              className="w-full" 
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isSubmitting ? 'Submitting...' : 'Request Demo'}
            </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            We use secure, compliant processes. No spam, unsubscribe anytime. 
            By submitting this form, you agree to our privacy policy.
          </p>
        </form>
      </CardContent>
    </Card>
  );
};
