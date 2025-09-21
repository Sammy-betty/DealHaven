// Property form validation utilities
import { validatePostalCode, getPostalCodeFormat } from './postalValidation';

export interface PropertyFormData {
  title: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateOrRegion: string;
  postalCode: string;
  country: string;
  price: number;
  type: string;
  status: string;
  bedrooms?: number;
  bathrooms?: number;
  sqft?: number;
  description?: string;
  images?: string[];
}

export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Validates property form data
 */
export function validatePropertyForm(data: Partial<PropertyFormData>): ValidationError[] {
  const errors: ValidationError[] = [];

  // Required fields
  if (!data.title?.trim()) {
    errors.push({ field: 'title', message: 'Property title is required' });
  } else if (data.title.trim().length < 3) {
    errors.push({ field: 'title', message: 'Title must be at least 3 characters' });
  } else if (data.title.trim().length > 100) {
    errors.push({ field: 'title', message: 'Title must be less than 100 characters' });
  }

  if (!data.addressLine1?.trim()) {
    errors.push({ field: 'addressLine1', message: 'Street address is required' });
  } else if (data.addressLine1.trim().length > 100) {
    errors.push({ field: 'addressLine1', message: 'Address line 1 must be less than 100 characters' });
  }

  if (data.addressLine2 && data.addressLine2.trim().length > 100) {
    errors.push({ field: 'addressLine2', message: 'Address line 2 must be less than 100 characters' });
  }

  if (!data.city?.trim()) {
    errors.push({ field: 'city', message: 'City is required' });
  } else if (data.city.trim().length > 60) {
    errors.push({ field: 'city', message: 'City must be less than 60 characters' });
  }

  if (!data.stateOrRegion?.trim()) {
    errors.push({ field: 'stateOrRegion', message: 'State/Region is required' });
  } else if (data.stateOrRegion.trim().length < 2) {
    errors.push({ field: 'stateOrRegion', message: 'State/Region must be at least 2 characters' });
  } else if (data.stateOrRegion.trim().length > 60) {
    errors.push({ field: 'stateOrRegion', message: 'State/Region must be less than 60 characters' });
  }

  if (!data.country?.trim()) {
    errors.push({ field: 'country', message: 'Country is required' });
  } else if (data.country.trim().length !== 2) {
    errors.push({ field: 'country', message: 'Country must be a 2-letter ISO code' });
  }

  // Postal code validation
  if (data.postalCode && data.country) {
    if (!validatePostalCode(data.postalCode, data.country)) {
      const format = getPostalCodeFormat(data.country);
      errors.push({ 
        field: 'postalCode', 
        message: `Invalid postal code format. Expected: ${format}` 
      });
    }
  }

  // Price validation
  if (data.price === undefined || data.price === null) {
    errors.push({ field: 'price', message: 'Price is required' });
  } else if (typeof data.price !== 'number' || data.price <= 0) {
    errors.push({ field: 'price', message: 'Price must be a positive number' });
  } else if (data.price > 1000000000) {
    errors.push({ field: 'price', message: 'Price is unreasonably high' });
  }

  if (!data.type?.trim()) {
    errors.push({ field: 'type', message: 'Property type is required' });
  }

  if (!data.status?.trim()) {
    errors.push({ field: 'status', message: 'Property status is required' });
  }

  // Optional numeric fields
  if (data.bedrooms !== undefined && data.bedrooms !== null) {
    if (!Number.isInteger(data.bedrooms) || data.bedrooms < 0) {
      errors.push({ field: 'bedrooms', message: 'Bedrooms must be a non-negative integer' });
    } else if (data.bedrooms > 50) {
      errors.push({ field: 'bedrooms', message: 'Bedrooms count is unreasonably high' });
    }
  }

  if (data.bathrooms !== undefined && data.bathrooms !== null) {
    if (typeof data.bathrooms !== 'number' || data.bathrooms < 0) {
      errors.push({ field: 'bathrooms', message: 'Bathrooms must be a non-negative number' });
    } else if (data.bathrooms > 50) {
      errors.push({ field: 'bathrooms', message: 'Bathrooms count is unreasonably high' });
    }
  }

  if (data.sqft !== undefined && data.sqft !== null) {
    if (!Number.isInteger(data.sqft) || data.sqft < 0) {
      errors.push({ field: 'sqft', message: 'Square footage must be a non-negative integer' });
    } else if (data.sqft > 1000000) {
      errors.push({ field: 'sqft', message: 'Square footage is unreasonably high' });
    }
  }

  // Description length
  if (data.description && data.description.length > 5000) {
    errors.push({ field: 'description', message: 'Description must be less than 5000 characters' });
  }

  return errors;
}

/**
 * Gets error message for a specific field
 */
export function getFieldError(errors: ValidationError[], field: string): string | null {
  const error = errors.find(e => e.field === field);
  return error ? error.message : null;
}

/**
 * Checks if form has any errors
 */
export function hasErrors(errors: ValidationError[]): boolean {
  return errors.length > 0;
}

