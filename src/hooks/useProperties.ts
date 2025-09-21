import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface Property {
  id: string;
  title: string;
  // Universal address format
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateOrRegion: string;
  postalCode?: string;
  country: string; // ISO 2-letter code
  // Legacy support
  address?: string; // Computed from addressLine1 + addressLine2
  state?: string; // Alias for stateOrRegion
  zip_code?: string; // Alias for postalCode
  // Geolocation data
  coordinates?: {
    lat: number;
    lng: number;
  };
  property_type: "house" | "condo" | "townhouse" | "commercial" | "land" | "other";
  listing_type: "sale" | "rent" | "sold" | "rented";
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  square_feet?: number;
  sqft?: number; // Alias for square_feet
  lot_size?: number;
  year_built?: number;
  description: string;
  features: string[];
  images: string[];
  status: "active" | "pending" | "sold" | "withdrawn";
  listing_agent: string;
  listing_date: string;
  mls_number?: string;
  views?: number;
  created_at: string;
  updated_at: string;
}

export function useProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // Mock data until we create proper properties table
  useEffect(() => {
    const mockProperties: Property[] = [
      {
        id: "1",
        title: "Modern Downtown Condo",
        addressLine1: "123 Main St, Unit 5A",
        city: "Seattle",
        stateOrRegion: "Washington", 
        postalCode: "98101",
        country: "US",
        // Legacy aliases
        address: "123 Main St, Unit 5A",
        state: "WA",
        zip_code: "98101",
        coordinates: {
          lat: 47.6062,
          lng: -122.3321
        },
        property_type: "condo",
        listing_type: "sale",
        price: 450000,
        bedrooms: 2,
        bathrooms: 2,
        square_feet: 1200,
        sqft: 1200,
        year_built: 2018,
        description: "Stunning modern condo in the heart of downtown with city views. Features high-end finishes, in-unit laundry, and building amenities including gym, rooftop deck, and concierge.",
        features: ["City Views", "In-Unit Laundry", "Gym", "Rooftop Deck", "Concierge", "Hardwood Floors"],
        images: ["/placeholder.svg", "/placeholder.svg", "/placeholder.svg"],
        status: "active",
        listing_agent: "Sarah Johnson",
        listing_date: "2024-11-01",
        mls_number: "12345678",
        views: 45,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: "2",
        title: "Charming Suburban Family Home",
        addressLine1: "456 Oak Avenue",
        city: "Bellevue",
        stateOrRegion: "Washington",
        postalCode: "98004",
        country: "US",
        address: "456 Oak Avenue",
        state: "WA",
        zip_code: "98004",
        coordinates: { lat: 47.6101, lng: -122.2015 },
        property_type: "house",
        listing_type: "sale",
        price: 750000,
        bedrooms: 4,
        bathrooms: 3,
        square_feet: 2400,
        sqft: 2400,
        lot_size: 8000,
        year_built: 2005,
        description: "Beautiful family home in quiet neighborhood with excellent schools. Large backyard, updated kitchen, and spacious living areas perfect for entertaining.",
        features: ["Updated Kitchen", "Large Backyard", "Garage", "Fireplace", "Master Suite", "Great Schools"],
        images: ["/placeholder.svg", "/placeholder.svg"],
        status: "active",
        listing_agent: "Mike Rodriguez", 
        listing_date: "2024-10-15",
        mls_number: "87654321",
        views: 78,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: "3",
        title: "Luxury Waterfront Villa",
        addressLine1: "789 Lakeshore Drive",
        city: "Kirkland",
        stateOrRegion: "Washington",
        postalCode: "98033",
        country: "US",
        address: "789 Lakeshore Drive",
        state: "WA",
        zip_code: "98033",
        coordinates: { lat: 47.6816, lng: -122.2087 },
        property_type: "house",
        listing_type: "sale",
        price: 1250000,
        bedrooms: 5,
        bathrooms: 4,
        square_feet: 3500,
        sqft: 3500,
        lot_size: 12000,
        year_built: 2010,
        description: "Exceptional waterfront property with private dock and panoramic lake views. Custom-built home with premium finishes throughout.",
        features: ["Waterfront", "Private Dock", "Lake Views", "Custom Built", "Wine Cellar", "Home Theater"],
        images: ["/placeholder.svg"],
        status: "pending",
        listing_agent: "Sarah Johnson",
        listing_date: "2024-09-20",
        mls_number: "11223344",
        views: 123,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: "4",
        title: "Commercial Office Space",
        addressLine1: "321 Business Blvd",
        addressLine2: "Suite 200",
        city: "Seattle",
        stateOrRegion: "Washington",
        postalCode: "98102",
        country: "US",
        address: "321 Business Blvd, Suite 200",
        state: "WA",
        zip_code: "98102",
        coordinates: { lat: 47.6062, lng: -122.3321 },
        property_type: "commercial",
        listing_type: "rent",
        price: 8500,
        square_feet: 2000,
        sqft: 2000,
        description: "Prime commercial office space in business district. Recently renovated with modern amenities and parking included.",
        features: ["Parking Included", "Recently Renovated", "Conference Room", "Kitchen", "High Speed Internet"],
        images: ["/placeholder.svg", "/placeholder.svg"],
        status: "active",
        listing_agent: "David Chen",
        listing_date: "2024-11-10",
        views: 32,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: "5",
        title: "Historic Townhouse",
        addressLine1: "567 Heritage Lane",
        city: "Tacoma", 
        stateOrRegion: "Washington",
        postalCode: "98401",
        country: "US",
        address: "567 Heritage Lane",
        state: "WA",
        zip_code: "98401",
        coordinates: { lat: 47.2529, lng: -122.4443 },
        property_type: "townhouse",
        listing_type: "sale",
        price: 380000,
        bedrooms: 3,
        bathrooms: 2.5,
        square_feet: 1800,
        sqft: 1800,
        year_built: 1925,
        description: "Beautifully restored historic townhouse with original character and modern updates. Walking distance to downtown amenities.",
        features: ["Historic Character", "Restored", "Walking Distance Downtown", "Original Hardwood", "Updated Kitchen"],
        images: ["/placeholder.svg"],
        status: "sold",
        listing_agent: "Lisa Wang",
        listing_date: "2024-08-15",
        views: 67,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    setProperties(mockProperties);
    setLoading(false);
  }, [user]);

  const updatePropertyStatus = async (propertyId: string, newStatus: Property["status"]) => {
    try {
      setProperties(prev => prev.map(prop => 
        prop.id === propertyId 
          ? { ...prop, status: newStatus, updated_at: new Date().toISOString() }
          : prop
      ));
      
      console.log(`Updated property ${propertyId} status to ${newStatus}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update property");
    }
  };

  const createProperty = async (propertyData: Omit<Property, "id" | "created_at" | "updated_at">) => {
    try {
      const newProperty: Property = {
        ...propertyData,
        id: Date.now().toString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      setProperties(prev => [...prev, newProperty]);
      console.log("Created new property:", newProperty);
      
      return newProperty;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create property");
      throw err;
    }
  };

  return {
    properties,
    loading,
    error,
    updatePropertyStatus,
    createProperty
  };
}
