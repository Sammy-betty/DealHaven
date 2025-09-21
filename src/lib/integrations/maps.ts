import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export interface GeocodingResult {
  address: string;
  location: GeoLocation;
  formatted_address: string;
  components: {
    street_number?: string;
    street_name?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
  bounds?: {
    northeast: GeoLocation;
    southwest: GeoLocation;
  };
}

export interface PropertyLocation {
  id: string;
  property_id: string;
  address: string;
  location: GeoLocation;
  formatted_address: string;
  neighborhood?: string;
  school_district?: string;
  walkability_score?: number;
  nearby_amenities?: string[];
  created_at: string;
  updated_at: string;
}

export interface RadiusSearchOptions {
  center: GeoLocation;
  radius: number; // in miles
  property_type?: string[];
  price_min?: number;
  price_max?: number;
  bedrooms_min?: number;
  bathrooms_min?: number;
  features?: string[];
}

export interface RouteInfo {
  distance: number; // in miles
  duration: number; // in minutes
  steps: Array<{
    instruction: string;
    distance: number;
    duration: number;
  }>;
}

export interface NearbyPlace {
  name: string;
  type: string;
  location: GeoLocation;
  distance: number; // in miles
  rating?: number;
  price_level?: number;
}

class MapsService {
  // Geocoding
  async geocodeAddress(address: string): Promise<GeocodingResult[]> {
    try {
      if (integrationConfig.maps.provider === 'mapbox') {
        return this.geocodeWithMapbox(address);
      } else {
        return this.geocodeWithGoogle(address);
      }
    } catch (error) {
      console.error('Error geocoding address:', error);
      throw new Error('Failed to geocode address');
    }
  }

  private async geocodeWithMapbox(address: string): Promise<GeocodingResult[]> {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${integrationConfig.maps.mapbox.accessToken}&country=US&types=address`
    );

    if (!response.ok) {
      throw new Error('Mapbox geocoding failed');
    }

    const data = await response.json();

    return data.features.map((feature: any) => ({
      address,
      location: {
        longitude: feature.center[0],
        latitude: feature.center[1],
      },
      formatted_address: feature.place_name,
      components: this.parseMapboxComponents(feature.context || []),
      bounds: feature.bbox ? {
        southwest: { longitude: feature.bbox[0], latitude: feature.bbox[1] },
        northeast: { longitude: feature.bbox[2], latitude: feature.bbox[3] },
      } : undefined,
    }));
  }

  private async geocodeWithGoogle(address: string): Promise<GeocodingResult[]> {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${integrationConfig.maps.google.apiKey}`
    );

    if (!response.ok) {
      throw new Error('Google geocoding failed');
    }

    const data = await response.json();

    if (data.status !== 'OK') {
      throw new Error(`Google geocoding error: ${data.status}`);
    }

    return data.results.map((result: any) => ({
      address,
      location: {
        latitude: result.geometry.location.lat,
        longitude: result.geometry.location.lng,
      },
      formatted_address: result.formatted_address,
      components: this.parseGoogleComponents(result.address_components),
      bounds: result.geometry.bounds ? {
        northeast: {
          latitude: result.geometry.bounds.northeast.lat,
          longitude: result.geometry.bounds.northeast.lng,
        },
        southwest: {
          latitude: result.geometry.bounds.southwest.lat,
          longitude: result.geometry.bounds.southwest.lng,
        },
      } : undefined,
    }));
  }

  private parseMapboxComponents(context: any[]): GeocodingResult['components'] {
    const components: GeocodingResult['components'] = {};
    
    context.forEach(item => {
      if (item.id.startsWith('postcode')) {
        components.postal_code = item.text;
      } else if (item.id.startsWith('place')) {
        components.city = item.text;
      } else if (item.id.startsWith('region')) {
        components.state = item.text;
      } else if (item.id.startsWith('country')) {
        components.country = item.text;
      }
    });

    return components;
  }

  private parseGoogleComponents(addressComponents: any[]): GeocodingResult['components'] {
    const components: GeocodingResult['components'] = {};
    
    addressComponents.forEach(component => {
      const types = component.types;
      
      if (types.includes('street_number')) {
        components.street_number = component.long_name;
      } else if (types.includes('route')) {
        components.street_name = component.long_name;
      } else if (types.includes('locality')) {
        components.city = component.long_name;
      } else if (types.includes('administrative_area_level_1')) {
        components.state = component.short_name;
      } else if (types.includes('country')) {
        components.country = component.short_name;
      } else if (types.includes('postal_code')) {
        components.postal_code = component.long_name;
      }
    });

    return components;
  }

  // Reverse Geocoding
  async reverseGeocode(location: GeoLocation): Promise<GeocodingResult | null> {
    try {
      if (integrationConfig.maps.provider === 'mapbox') {
        return this.reverseGeocodeWithMapbox(location);
      } else {
        return this.reverseGeocodeWithGoogle(location);
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      return null;
    }
  }

  private async reverseGeocodeWithMapbox(location: GeoLocation): Promise<GeocodingResult | null> {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${location.longitude},${location.latitude}.json?access_token=${integrationConfig.maps.mapbox.accessToken}&types=address`
    );

    if (!response.ok) {
      throw new Error('Mapbox reverse geocoding failed');
    }

    const data = await response.json();
    
    if (data.features.length === 0) {
      return null;
    }

    const feature = data.features[0];
    
    return {
      address: feature.place_name,
      location,
      formatted_address: feature.place_name,
      components: this.parseMapboxComponents(feature.context || []),
    };
  }

  private async reverseGeocodeWithGoogle(location: GeoLocation): Promise<GeocodingResult | null> {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${location.latitude},${location.longitude}&key=${integrationConfig.maps.google.apiKey}`
    );

    if (!response.ok) {
      throw new Error('Google reverse geocoding failed');
    }

    const data = await response.json();

    if (data.status !== 'OK' || data.results.length === 0) {
      return null;
    }

    const result = data.results[0];
    
    return {
      address: result.formatted_address,
      location,
      formatted_address: result.formatted_address,
      components: this.parseGoogleComponents(result.address_components),
    };
  }

  // Property Location Management
  async savePropertyLocation(
    propertyId: string,
    address: string,
    tenantId: string
  ): Promise<PropertyLocation> {
    try {
      // Geocode the address
      const geocodingResults = await this.geocodeAddress(address);
      
      if (geocodingResults.length === 0) {
        throw new Error('Could not geocode address');
      }

      const result = geocodingResults[0];

      // Get additional location data
      const nearbyAmenities = await this.getNearbyPlaces(result.location, ['school', 'hospital', 'grocery_store', 'restaurant']);
      const walkabilityScore = await this.getWalkabilityScore(result.location);

      // Save to database
      const { data: propertyLocation, error } = await supabase
        .from('property_locations')
        .upsert({
          property_id: propertyId,
          address,
          location: `POINT(${result.location.longitude} ${result.location.latitude})`,
          formatted_address: result.formatted_address,
          neighborhood: result.components.city,
          school_district: await this.getSchoolDistrict(result.location),
          walkability_score: walkabilityScore,
          nearby_amenities: nearbyAmenities.map(place => place.name),
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'property_id',
        })
        .select()
        .single();

      if (error) throw error;

      return {
        ...propertyLocation,
        location: result.location,
      };
    } catch (error) {
      console.error('Error saving property location:', error);
      throw new Error('Failed to save property location');
    }
  }

  // Radius Search
  async searchPropertiesInRadius(options: RadiusSearchOptions, tenantId: string): Promise<any[]> {
    try {
      const { center, radius, property_type, price_min, price_max, bedrooms_min, bathrooms_min, features } = options;

      // Convert radius from miles to meters for PostGIS
      const radiusMeters = radius * 1609.34;

      let query = supabase
        .from('properties')
        .select(`
          *,
          property_locations(*)
        `)
        .eq('tenant_id', tenantId)
        .not('property_locations', 'is', null);

      // Apply filters
      if (property_type && property_type.length > 0) {
        query = query.in('type', property_type);
      }

      if (price_min !== undefined) {
        query = query.gte('price_rent', price_min);
      }

      if (price_max !== undefined) {
        query = query.lte('price_rent', price_max);
      }

      if (bedrooms_min !== undefined) {
        query = query.gte('bedrooms', bedrooms_min);
      }

      if (bathrooms_min !== undefined) {
        query = query.gte('bathrooms', bathrooms_min);
      }

      if (features && features.length > 0) {
        query = query.contains('features', features);
      }

      // Use PostGIS function to filter by radius
      const { data: properties, error } = await query.rpc('properties_within_radius', {
        center_lat: center.latitude,
        center_lng: center.longitude,
        radius_meters: radiusMeters,
      });

      if (error) throw error;

      // Calculate distances
      return properties.map((property: any) => ({
        ...property,
        distance: this.calculateDistance(center, property.property_locations.location),
      })).sort((a: any, b: any) => a.distance - b.distance);
    } catch (error) {
      console.error('Error searching properties in radius:', error);
      return [];
    }
  }

  // Calculate distance between two points
  calculateDistance(point1: GeoLocation, point2: GeoLocation): number {
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRad(point2.latitude - point1.latitude);
    const dLon = this.toRad(point2.longitude - point1.longitude);
    const lat1 = this.toRad(point1.latitude);
    const lat2 = this.toRad(point2.latitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Route Calculation
  async getRoute(start: GeoLocation, end: GeoLocation): Promise<RouteInfo> {
    try {
      if (integrationConfig.maps.provider === 'mapbox') {
        return this.getRouteWithMapbox(start, end);
      } else {
        return this.getRouteWithGoogle(start, end);
      }
    } catch (error) {
      console.error('Error getting route:', error);
      throw new Error('Failed to get route');
    }
  }

  private async getRouteWithMapbox(start: GeoLocation, end: GeoLocation): Promise<RouteInfo> {
    const response = await fetch(
      `https://api.mapbox.com/directions/v5/mapbox/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?access_token=${integrationConfig.maps.mapbox.accessToken}&steps=true&geometries=geojson`
    );

    if (!response.ok) {
      throw new Error('Mapbox directions failed');
    }

    const data = await response.json();
    
    if (data.routes.length === 0) {
      throw new Error('No route found');
    }

    const route = data.routes[0];
    
    return {
      distance: route.distance * 0.000621371, // Convert meters to miles
      duration: route.duration / 60, // Convert seconds to minutes
      steps: route.legs[0].steps.map((step: any) => ({
        instruction: step.maneuver.instruction,
        distance: step.distance * 0.000621371,
        duration: step.duration / 60,
      })),
    };
  }

  private async getRouteWithGoogle(start: GeoLocation, end: GeoLocation): Promise<RouteInfo> {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/directions/json?origin=${start.latitude},${start.longitude}&destination=${end.latitude},${end.longitude}&key=${integrationConfig.maps.google.apiKey}`
    );

    if (!response.ok) {
      throw new Error('Google directions failed');
    }

    const data = await response.json();

    if (data.status !== 'OK' || data.routes.length === 0) {
      throw new Error('No route found');
    }

    const route = data.routes[0];
    const leg = route.legs[0];
    
    return {
      distance: leg.distance.value * 0.000621371, // Convert meters to miles
      duration: leg.duration.value / 60, // Convert seconds to minutes
      steps: leg.steps.map((step: any) => ({
        instruction: step.html_instructions.replace(/<[^>]*>/g, ''), // Strip HTML tags
        distance: step.distance.value * 0.000621371,
        duration: step.duration.value / 60,
      })),
    };
  }

  // Nearby Places
  async getNearbyPlaces(
    location: GeoLocation, 
    types: string[], 
    radius: number = 2 // miles
  ): Promise<NearbyPlace[]> {
    try {
      if (integrationConfig.maps.provider === 'mapbox') {
        return this.getNearbyPlacesWithMapbox(location, types, radius);
      } else {
        return this.getNearbyPlacesWithGoogle(location, types, radius);
      }
    } catch (error) {
      console.error('Error getting nearby places:', error);
      return [];
    }
  }

  private async getNearbyPlacesWithMapbox(
    location: GeoLocation, 
    types: string[], 
    radius: number
  ): Promise<NearbyPlace[]> {
    const places: NearbyPlace[] = [];
    
    for (const type of types) {
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${type}.json?proximity=${location.longitude},${location.latitude}&access_token=${integrationConfig.maps.mapbox.accessToken}&limit=5&types=poi`
        );

        if (!response.ok) continue;

        const data = await response.json();
        
        for (const feature of data.features) {
          const placeLocation = {
            latitude: feature.center[1],
            longitude: feature.center[0],
          };
          
          const distance = this.calculateDistance(location, placeLocation);
          
          if (distance <= radius) {
            places.push({
              name: feature.text,
              type,
              location: placeLocation,
              distance,
            });
          }
        }
      } catch (error) {
        console.warn(`Failed to get nearby ${type}:`, error);
      }
    }

    return places.sort((a, b) => a.distance - b.distance);
  }

  private async getNearbyPlacesWithGoogle(
    location: GeoLocation, 
    types: string[], 
    radius: number
  ): Promise<NearbyPlace[]> {
    const places: NearbyPlace[] = [];
    const radiusMeters = radius * 1609.34;
    
    for (const type of types) {
      try {
        const response = await fetch(
          `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${location.latitude},${location.longitude}&radius=${radiusMeters}&type=${type}&key=${integrationConfig.maps.google.apiKey}`
        );

        if (!response.ok) continue;

        const data = await response.json();
        
        for (const place of data.results.slice(0, 5)) {
          const placeLocation = {
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          };
          
          places.push({
            name: place.name,
            type,
            location: placeLocation,
            distance: this.calculateDistance(location, placeLocation),
            rating: place.rating,
            price_level: place.price_level,
          });
        }
      } catch (error) {
        console.warn(`Failed to get nearby ${type}:`, error);
      }
    }

    return places.sort((a, b) => a.distance - b.distance);
  }

  // Additional Location Services
  private async getWalkabilityScore(location: GeoLocation): Promise<number> {
    // Simplified walkability calculation based on nearby amenities
    // In a real implementation, you might use Walk Score API
    try {
      const nearbyPlaces = await this.getNearbyPlaces(location, [
        'grocery_store', 'restaurant', 'school', 'bank', 'pharmacy'
      ], 1); // 1 mile radius

      // Simple scoring: more nearby amenities = higher walkability
      const score = Math.min(100, nearbyPlaces.length * 10);
      return score;
    } catch (error) {
      console.warn('Error calculating walkability score:', error);
      return 0;
    }
  }

  private async getSchoolDistrict(location: GeoLocation): Promise<string | undefined> {
    // In a real implementation, you would query a school district API
    // This is a placeholder that returns a mock school district
    try {
      const reverseGeocode = await this.reverseGeocode(location);
      if (reverseGeocode?.components.city) {
        return `${reverseGeocode.components.city} School District`;
      }
      return undefined;
    } catch (error) {
      console.warn('Error getting school district:', error);
      return undefined;
    }
  }

  // Property Market Analysis
  async getMarketComparables(
    location: GeoLocation,
    propertyType: string,
    bedrooms: number,
    bathrooms: number,
    sqft: number,
    tenantId: string
  ): Promise<any[]> {
    try {
      // Search for similar properties within 1 mile
      const comparables = await this.searchPropertiesInRadius({
        center: location,
        radius: 1,
        property_type: [propertyType],
        bedrooms_min: Math.max(1, bedrooms - 1),
      }, tenantId);

      // Filter and score comparables
      return comparables
        .filter(prop => {
          const bedroomDiff = Math.abs(prop.bedrooms - bedrooms);
          const bathroomDiff = Math.abs(prop.bathrooms - bathrooms);
          const sqftDiff = prop.sqft ? Math.abs(prop.sqft - sqft) / sqft : 0;
          
          return bedroomDiff <= 1 && bathroomDiff <= 1 && sqftDiff <= 0.3;
        })
        .map(prop => ({
          ...prop,
          similarity_score: this.calculateSimilarityScore(
            { bedrooms, bathrooms, sqft },
            { bedrooms: prop.bedrooms, bathrooms: prop.bathrooms, sqft: prop.sqft || sqft }
          ),
        }))
        .sort((a, b) => b.similarity_score - a.similarity_score)
        .slice(0, 10);
    } catch (error) {
      console.error('Error getting market comparables:', error);
      return [];
    }
  }

  private calculateSimilarityScore(
    target: { bedrooms: number; bathrooms: number; sqft: number },
    comparable: { bedrooms: number; bathrooms: number; sqft: number }
  ): number {
    const bedroomScore = 1 - Math.abs(target.bedrooms - comparable.bedrooms) / Math.max(target.bedrooms, comparable.bedrooms);
    const bathroomScore = 1 - Math.abs(target.bathrooms - comparable.bathrooms) / Math.max(target.bathrooms, comparable.bathrooms);
    const sqftScore = 1 - Math.abs(target.sqft - comparable.sqft) / Math.max(target.sqft, comparable.sqft);
    
    return (bedroomScore + bathroomScore + sqftScore) / 3;
  }
}

export const mapsService = new MapsService();
