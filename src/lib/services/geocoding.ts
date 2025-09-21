// Universal geocoding service with provider abstraction
export interface AddressParts {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postalCode?: string;
  country: string; // ISO 2-letter code preferred
}

export interface GeocodingResult {
  stateOrRegion: string;
  standardizedAddress: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    stateOrRegion: string;
    postalCode?: string;
    country: string;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
  confidence: number; // 0-1
}

export interface GeocodingProvider {
  resolve(addressParts: AddressParts): Promise<GeocodingResult>;
  isAvailable(): boolean;
}

// Nominatim (OpenStreetMap) provider - free, no API key required
class NominatimProvider implements GeocodingProvider {
  private baseUrl = 'https://nominatim.openstreetmap.org/search';

  async resolve(addressParts: AddressParts): Promise<GeocodingResult> {
    const query = this.buildQuery(addressParts);
    const url = `${this.baseUrl}?${new URLSearchParams({
      q: query,
      format: 'json',
      addressdetails: '1',
      limit: '1',
      countrycodes: addressParts.country.toLowerCase()
    })}`;

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'DealHaven-CRM/1.0'
        }
      });

      if (!response.ok) {
        throw new Error(`Geocoding failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data || data.length === 0) {
        throw new Error('No results found');
      }

      const result = data[0];
      const address = result.address || {};

      return {
        stateOrRegion: this.extractStateOrRegion(address),
        standardizedAddress: {
          addressLine1: this.extractStreetAddress(address),
          city: address.city || address.town || address.village || addressParts.city,
          stateOrRegion: this.extractStateOrRegion(address),
          postalCode: address.postcode || addressParts.postalCode,
          country: addressParts.country
        },
        coordinates: {
          lat: parseFloat(result.lat),
          lng: parseFloat(result.lon)
        },
        confidence: parseFloat(result.importance || '0.5')
      };
    } catch (error) {
      console.warn('Nominatim geocoding failed:', error);
      throw error;
    }
  }

  private buildQuery(addressParts: AddressParts): string {
    const parts = [
      addressParts.addressLine1,
      addressParts.addressLine2,
      addressParts.city,
      addressParts.postalCode
    ].filter(Boolean);
    
    return parts.join(', ');
  }

  private extractStateOrRegion(address: any): string {
    return address.state || 
           address.province || 
           address.region || 
           address.county || 
           address.admin_level_4 ||
           address.admin_level_6 ||
           'Unknown Region';
  }

  private extractStreetAddress(address: any): string {
    const number = address.house_number || '';
    const street = address.road || address.street || '';
    return `${number} ${street}`.trim();
  }

  isAvailable(): boolean {
    return true; // Nominatim is always available
  }
}

// Google Maps provider - requires API key
class GoogleMapsProvider implements GeocodingProvider {
  private apiKey: string;
  private baseUrl = 'https://maps.googleapis.com/maps/api/geocode/json';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async resolve(addressParts: AddressParts): Promise<GeocodingResult> {
    const address = this.buildAddressString(addressParts);
    const url = `${this.baseUrl}?${new URLSearchParams({
      address,
      key: this.apiKey,
      region: addressParts.country
    })}`;

    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Google Geocoding failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status !== 'OK' || !data.results || data.results.length === 0) {
        throw new Error(`Google Geocoding error: ${data.status}`);
      }

      const result = data.results[0];
      const components = result.address_components || [];

      return {
        stateOrRegion: this.extractStateOrRegion(components),
        standardizedAddress: {
          addressLine1: this.extractStreetAddress(components, addressParts),
          city: this.extractComponent(components, 'locality') || addressParts.city,
          stateOrRegion: this.extractStateOrRegion(components),
          postalCode: this.extractComponent(components, 'postal_code') || addressParts.postalCode,
          country: addressParts.country
        },
        coordinates: {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng
        },
        confidence: result.geometry.location_type === 'ROOFTOP' ? 1.0 : 0.8
      };
    } catch (error) {
      console.warn('Google Maps geocoding failed:', error);
      throw error;
    }
  }

  private buildAddressString(addressParts: AddressParts): string {
    const parts = [
      addressParts.addressLine1,
      addressParts.addressLine2,
      addressParts.city,
      addressParts.postalCode,
      addressParts.country
    ].filter(Boolean);
    
    return parts.join(', ');
  }

  private extractStateOrRegion(components: any[]): string {
    return this.extractComponent(components, 'administrative_area_level_1') ||
           this.extractComponent(components, 'administrative_area_level_2') ||
           'Unknown Region';
  }

  private extractStreetAddress(components: any[], original: AddressParts): string {
    const streetNumber = this.extractComponent(components, 'street_number') || '';
    const streetName = this.extractComponent(components, 'route') || '';
    
    if (streetNumber && streetName) {
      return `${streetNumber} ${streetName}`;
    }
    
    return original.addressLine1; // Fallback to original
  }

  private extractComponent(components: any[], type: string): string | null {
    const component = components.find(c => c.types.includes(type));
    return component ? component.long_name : null;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }
}

// Main geocoding service
class GeocodingService {
  private providers: GeocodingProvider[] = [];

  constructor() {
    // Add providers in order of preference
    const googleApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    if (googleApiKey) {
      this.providers.push(new GoogleMapsProvider(googleApiKey));
    }
    
    // Always add Nominatim as fallback
    this.providers.push(new NominatimProvider());
  }

  async geocodeAddress(addressParts: AddressParts): Promise<GeocodingResult | null> {
    // Validate required fields
    if (!addressParts.addressLine1 || !addressParts.city || !addressParts.country) {
      console.warn('Geocoding skipped: missing required address fields');
      return null;
    }

    for (const provider of this.providers) {
      if (!provider.isAvailable()) {
        continue;
      }

      try {
        console.log('Attempting geocoding with provider:', provider.constructor.name);
        const result = await provider.resolve(addressParts);
        console.log('Geocoding successful:', result);
        return result;
      } catch (error) {
        console.warn(`Geocoding failed with ${provider.constructor.name}:`, error);
        // Continue to next provider
      }
    }

    console.warn('All geocoding providers failed');
    return null;
  }

  // Utility to check if geocoding is available
  isAvailable(): boolean {
    return this.providers.some(provider => provider.isAvailable());
  }
}

// Export singleton instance
export const geocodingService = new GeocodingService();

// Utility function for easy usage
export async function geocodeAddress(addressParts: AddressParts): Promise<GeocodingResult | null> {
  return geocodingService.geocodeAddress(addressParts);
}
