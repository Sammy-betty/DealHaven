// Enhanced Add/Edit Property Modal with geocoding and universal address support
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Property } from '@/hooks/useProperties';
import { PropertiesAPI } from '@/lib/api/properties';
import { geocodeAddress, AddressParts } from '@/lib/services/geocoding';
import { validatePropertyForm, PropertyFormData, ValidationError, getFieldError, hasErrors } from '@/lib/utils/propertyValidation';
import { getPostalCodeFormat } from '@/lib/utils/postalValidation';
import { cn } from '@/lib/utils';
import { 
  Plus, 
  X, 
  Loader2, 
  Home, 
  DollarSign, 
  MapPin, 
  Globe, 
  Mail,
  Compass,
  AlertCircle,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface EnhancedPropertyModalProps {
  onPropertySaved: (property: Property) => void;
  children?: React.ReactNode;
  editProperty?: Property | null; // If provided, modal is in edit mode
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface FormData extends PropertyFormData {
  features: string[];
}

const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'IT', name: 'Italy' },
  { code: 'ES', name: 'Spain' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'IN', name: 'India' },
  { code: 'JP', name: 'Japan' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'NG', name: 'Nigeria' }
];

const PROPERTY_TYPES = [
  { value: 'house', label: 'House' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'land', label: 'Land' },
  { value: 'other', label: 'Other' }
];

const PROPERTY_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'sold', label: 'Sold' },
  { value: 'withdrawn', label: 'Withdrawn' }
];

const getInitialFormData = (editProperty?: Property | null): FormData => {
  if (editProperty) {
    return {
      title: editProperty.title || '',
      addressLine1: editProperty.addressLine1 || editProperty.address || '',
      addressLine2: editProperty.addressLine2 || '',
      city: editProperty.city || '',
      stateOrRegion: editProperty.stateOrRegion || editProperty.state || '',
      postalCode: editProperty.postalCode || editProperty.zip_code || '',
      country: editProperty.country || 'US',
      price: editProperty.price || 0,
      type: editProperty.property_type || 'house',
      status: editProperty.status || 'active',
      bedrooms: editProperty.bedrooms || 0,
      bathrooms: editProperty.bathrooms || 0,
      sqft: editProperty.sqft || editProperty.square_feet || 0,
      description: editProperty.description || '',
      images: editProperty.images || [],
      features: editProperty.features || []
    };
  }

  return {
    title: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    stateOrRegion: '',
    postalCode: '',
    country: 'US',
    price: 0,
    type: 'house',
    status: 'active',
    bedrooms: 0,
    bathrooms: 0,
    sqft: 0,
    description: '',
    images: [],
    features: []
  };
};

export function EnhancedPropertyModal({ 
  onPropertySaved, 
  children, 
  editProperty = null,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange
}: EnhancedPropertyModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [formData, setFormData] = useState<FormData>(() => getInitialFormData(editProperty));
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodingResult, setGeocodingResult] = useState<string | null>(null);
  const [newFeature, setNewFeature] = useState('');

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (controlledOnOpenChange || (() => {})) : setInternalOpen;

  const isEditMode = !!editProperty;

  // Reset form when editProperty changes
  useEffect(() => {
    setFormData(getInitialFormData(editProperty));
    setErrors([]);
    setGeocodingResult(null);
  }, [editProperty]);

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear field error when user starts typing
    const fieldErrors = errors.filter(e => e.field !== field);
    setErrors(fieldErrors);
  };

  const handleGeocodeAddress = async () => {
    if (!formData.addressLine1 || !formData.city || !formData.country) {
      setGeocodingResult('Please fill in address, city, and country first');
      return;
    }

    setIsGeocoding(true);
    setGeocodingResult(null);

    try {
      const addressParts: AddressParts = {
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        city: formData.city,
        postalCode: formData.postalCode,
        country: formData.country
      };

      const result = await geocodeAddress(addressParts);
      
      if (result) {
        // Auto-fill state/region from geocoding result
        setFormData(prev => ({
          ...prev,
          stateOrRegion: result.stateOrRegion,
          postalCode: result.standardizedAddress.postalCode || prev.postalCode
        }));
        
        setGeocodingResult(`✓ Found: ${result.stateOrRegion}`);
      } else {
        setGeocodingResult('No results found. Please enter State/Region manually.');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      setGeocodingResult('Geocoding failed. Please enter State/Region manually.');
    } finally {
      setIsGeocoding(false);
    }
  };

  // Auto-geocode when address fields change (debounced)
  useEffect(() => {
    if (!formData.addressLine1 || !formData.city || !formData.country) {
      return;
    }

    const timeoutId = setTimeout(() => {
      if (!formData.stateOrRegion) {
        handleGeocodeAddress();
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [formData.addressLine1, formData.city, formData.country]);

  const addFeature = () => {
    if (newFeature.trim() && !formData.features.includes(newFeature.trim())) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, newFeature.trim()]
      }));
      setNewFeature('');
    }
  };

  const removeFeature = (feature: string) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter(f => f !== feature)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    const validationErrors = validatePropertyForm(formData);
    setErrors(validationErrors);
    
    if (hasErrors(validationErrors)) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Prepare property data
      const propertyData: Omit<Property, "id" | "created_at" | "updated_at"> = {
        title: formData.title,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        city: formData.city,
        stateOrRegion: formData.stateOrRegion,
        postalCode: formData.postalCode,
        country: formData.country,
        // Legacy aliases for compatibility
        address: formData.addressLine2 
          ? `${formData.addressLine1}, ${formData.addressLine2}`
          : formData.addressLine1,
        state: formData.stateOrRegion,
        zip_code: formData.postalCode,
        property_type: formData.type as Property['property_type'],
        listing_type: 'sale', // Default
        price: formData.price,
        bedrooms: formData.bedrooms || undefined,
        bathrooms: formData.bathrooms || undefined,
        square_feet: formData.sqft || undefined,
        sqft: formData.sqft || undefined,
        description: formData.description,
        features: formData.features,
        images: formData.images || ['/placeholder.svg'],
        status: formData.status as Property['status'],
        listing_agent: 'System', // TODO: Get from user context
        listing_date: new Date().toISOString().split('T')[0],
        views: 0
      };

      let savedProperty: Property;
      
      if (isEditMode && editProperty) {
        // Update existing property
        savedProperty = await PropertiesAPI.updateProperty(editProperty.id, propertyData);
      } else {
        // Create new property
        savedProperty = await PropertiesAPI.createProperty(propertyData);
      }
      
      // Notify parent component
      onPropertySaved(savedProperty);
      
      // Reset form and close modal
      setFormData(getInitialFormData());
      setErrors([]);
      setGeocodingResult(null);
      setOpen(false);
      
    } catch (error) {
      console.error('Failed to save property:', error);
      setErrors([{ field: 'submit', message: 'Failed to save property. Please try again.' }]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData(getInitialFormData(editProperty));
    setErrors([]);
    setGeocodingResult(null);
    setNewFeature('');
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) {
        resetForm();
      }
    }}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-gradient-primary hover:bg-gradient-primary-intense">
            <Plus className="h-4 w-4 mr-2" />
            {isEditMode ? 'Edit Property' : 'Add Property'}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Home className="h-5 w-5" />
            {isEditMode ? 'Edit Property' : 'Add New Property'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Submit Error */}
          {getFieldError(errors, 'submit') && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{getFieldError(errors, 'submit')}</AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Home className="h-4 w-4" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="title">Property Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="e.g., Modern Downtown Condo"
                    className={getFieldError(errors, 'title') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'title') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'title')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="type">Property Type *</Label>
                  <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                    <SelectTrigger className={getFieldError(errors, 'type') ? 'border-red-500' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {getFieldError(errors, 'type') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'type')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="status">Status *</Label>
                  <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                    <SelectTrigger className={getFieldError(errors, 'status') ? 'border-red-500' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_STATUSES.map(status => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {getFieldError(errors, 'status') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'status')}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Universal Address */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Universal Address
                {isGeocoding && <Loader2 className="h-3 w-3 animate-spin" />}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="addressLine1">Street Address *</Label>
                  <Input
                    id="addressLine1"
                    value={formData.addressLine1}
                    onChange={(e) => handleInputChange('addressLine1', e.target.value)}
                    placeholder="123 Main Street"
                    className={getFieldError(errors, 'addressLine1') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'addressLine1') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'addressLine1')}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
                  <Input
                    id="addressLine2"
                    value={formData.addressLine2}
                    onChange={(e) => handleInputChange('addressLine2', e.target.value)}
                    placeholder="Apt, Suite, Unit, Building, Floor, etc."
                    className={getFieldError(errors, 'addressLine2') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'addressLine2') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'addressLine2')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    placeholder="City"
                    className={getFieldError(errors, 'city') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'city') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'city')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="country">Country *</Label>
                  <Select value={formData.country} onValueChange={(value) => handleInputChange('country', value)}>
                    <SelectTrigger className={getFieldError(errors, 'country') ? 'border-red-500' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map(country => (
                        <SelectItem key={country.code} value={country.code}>
                          <div className="flex items-center gap-2">
                            <Globe className="h-3 w-3" />
                            {country.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {getFieldError(errors, 'country') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'country')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="stateOrRegion" className="flex items-center gap-2">
                    State/Region *
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleGeocodeAddress}
                      disabled={isGeocoding}
                      className="h-6 px-2 text-xs"
                    >
                      {isGeocoding ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Compass className="h-3 w-3" />
                      )}
                      Detect
                    </Button>
                  </Label>
                  <Input
                    id="stateOrRegion"
                    value={formData.stateOrRegion}
                    onChange={(e) => handleInputChange('stateOrRegion', e.target.value)}
                    placeholder="State, Province, or Region"
                    className={getFieldError(errors, 'stateOrRegion') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'stateOrRegion') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'stateOrRegion')}</p>
                  )}
                  {geocodingResult && (
                    <p className={cn(
                      "text-xs mt-1",
                      geocodingResult.startsWith('✓') ? 'text-green-600' : 'text-yellow-600'
                    )}>
                      {geocodingResult}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="postalCode">
                    Postal Code ({getPostalCodeFormat(formData.country)})
                  </Label>
                  <Input
                    id="postalCode"
                    value={formData.postalCode}
                    onChange={(e) => handleInputChange('postalCode', e.target.value)}
                    placeholder={getPostalCodeFormat(formData.country)}
                    className={getFieldError(errors, 'postalCode') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'postalCode') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'postalCode')}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Price & Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Price & Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price"
                    type="number"
                    value={formData.price || ''}
                    onChange={(e) => handleInputChange('price', parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className={getFieldError(errors, 'price') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'price') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'price')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="bedrooms">Bedrooms</Label>
                  <Input
                    id="bedrooms"
                    type="number"
                    value={formData.bedrooms || ''}
                    onChange={(e) => handleInputChange('bedrooms', parseInt(e.target.value) || 0)}
                    placeholder="0"
                    className={getFieldError(errors, 'bedrooms') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'bedrooms') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'bedrooms')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="bathrooms">Bathrooms</Label>
                  <Input
                    id="bathrooms"
                    type="number"
                    step="0.5"
                    value={formData.bathrooms || ''}
                    onChange={(e) => handleInputChange('bathrooms', parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className={getFieldError(errors, 'bathrooms') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'bathrooms') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'bathrooms')}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="sqft">Square Feet</Label>
                  <Input
                    id="sqft"
                    type="number"
                    value={formData.sqft || ''}
                    onChange={(e) => handleInputChange('sqft', parseInt(e.target.value) || 0)}
                    placeholder="0"
                    className={getFieldError(errors, 'sqft') ? 'border-red-500' : ''}
                  />
                  {getFieldError(errors, 'sqft') && (
                    <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'sqft')}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Description & Features */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Description & Features</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="description">Property Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Describe the property features, amenities, and highlights..."
                  rows={4}
                  className={getFieldError(errors, 'description') ? 'border-red-500' : ''}
                />
                {getFieldError(errors, 'description') && (
                  <p className="text-sm text-red-500 mt-1">{getFieldError(errors, 'description')}</p>
                )}
              </div>

              <div>
                <Label>Features</Label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    placeholder="Add a feature..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature())}
                  />
                  <Button type="button" onClick={addFeature} size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                
                <AnimatePresence>
                  <div className="flex flex-wrap gap-2">
                    {formData.features.map((feature, index) => (
                      <motion.div
                        key={feature}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Badge variant="secondary" className="flex items-center gap-1">
                          {feature}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 ml-1"
                            onClick={() => removeFeature(feature)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end gap-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="bg-gradient-primary hover:bg-gradient-primary-intense"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isEditMode ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  {isEditMode ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Update Property
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Property
                    </>
                  )}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

