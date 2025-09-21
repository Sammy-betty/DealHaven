// Properties API service
import { supabase } from '@/integrations/supabase/client';
import { Property } from '@/hooks/useProperties';

export interface PropertyFilters {
  search?: string;
  status?: string;
  type?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  sort?: 'newest' | 'oldest' | 'price_asc' | 'price_desc' | 'size_asc' | 'size_desc';
  limit?: number;
}

export interface PropertyResponse {
  data: Property[];
  total: number;
  page: number;
  totalPages: number;
}

// Mock database - in production this would be a real database
let mockProperties: Property[] = [
  {
    id: "1",
    title: "Modern Downtown Condo",
    address: "123 Main St, Unit 5A",
    city: "Seattle",
    state: "WA", 
    zip_code: "98101",
    property_type: "condo",
    listing_type: "sale",
    price: 450000,
    bedrooms: 2,
    bathrooms: 2,
    square_feet: 1200,
    year_built: 2018,
    description: "Stunning modern condo in the heart of downtown with city views. Features high-end finishes, in-unit laundry, and building amenities including gym, rooftop deck, and concierge.",
    features: ["City Views", "In-Unit Laundry", "Gym", "Rooftop Deck", "Concierge", "Hardwood Floors"],
    images: ["/placeholder.svg", "/placeholder.svg", "/placeholder.svg"],
    status: "active",
    listing_agent: "Sarah Johnson",
    listing_date: "2024-11-01",
    mls_number: "12345678",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "2",
    title: "Charming Suburban Family Home",
    address: "456 Oak Avenue",
    city: "Bellevue",
    state: "WA",
    zip_code: "98004",
    property_type: "house",
    listing_type: "sale",
    price: 750000,
    bedrooms: 4,
    bathrooms: 3,
    square_feet: 2400,
    lot_size: 8000,
    year_built: 2005,
    description: "Beautiful family home in quiet neighborhood with excellent schools. Large backyard, updated kitchen, and spacious living areas perfect for entertaining.",
    features: ["Updated Kitchen", "Large Backyard", "Garage", "Fireplace", "Master Suite", "Great Schools"],
    images: ["/placeholder.svg", "/placeholder.svg"],
    status: "active",
    listing_agent: "Mike Rodriguez", 
    listing_date: "2024-10-15",
    mls_number: "87654321",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "3",
    title: "Luxury Waterfront Villa",
    address: "789 Lakeshore Drive",
    city: "Kirkland",
    state: "WA",
    zip_code: "98033",
    property_type: "house",
    listing_type: "sale",
    price: 1250000,
    bedrooms: 5,
    bathrooms: 4,
    square_feet: 3500,
    lot_size: 12000,
    year_built: 2010,
    description: "Exceptional waterfront property with private dock and panoramic lake views. Custom-built home with premium finishes throughout.",
    features: ["Waterfront", "Private Dock", "Lake Views", "Custom Built", "Wine Cellar", "Home Theater"],
    images: ["/placeholder.svg"],
    status: "pending",
    listing_agent: "Sarah Johnson",
    listing_date: "2024-09-20",
    mls_number: "11223344",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "4",
    title: "Commercial Office Space",
    address: "321 Business Blvd, Suite 200",
    city: "Seattle",
    state: "WA",
    zip_code: "98102",
    property_type: "commercial",
    listing_type: "rent",
    price: 8500,
    square_feet: 2000,
    description: "Prime commercial office space in business district. Recently renovated with modern amenities and parking included.",
    features: ["Parking Included", "Recently Renovated", "Conference Room", "Kitchen", "High Speed Internet"],
    images: ["/placeholder.svg", "/placeholder.svg"],
    status: "active",
    listing_agent: "David Chen",
    listing_date: "2024-11-10",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "5",
    title: "Historic Townhouse",
    address: "567 Heritage Lane",
    city: "Tacoma", 
    state: "WA",
    zip_code: "98401",
    property_type: "townhouse",
    listing_type: "sale",
    price: 380000,
    bedrooms: 3,
    bathrooms: 2.5,
    square_feet: 1800,
    year_built: 1925,
    description: "Beautifully restored historic townhouse with original character and modern updates. Walking distance to downtown amenities.",
    features: ["Historic Character", "Restored", "Walking Distance Downtown", "Original Hardwood", "Updated Kitchen"],
    images: ["/placeholder.svg"],
    status: "sold",
    listing_agent: "Lisa Wang",
    listing_date: "2024-08-15",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

// Simulated delay for realistic API behavior
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class PropertiesAPI {
  // Get single property by ID
  static async getProperty(id: string): Promise<Property> {
    await delay(200);

    const property = mockProperties.find(p => p.id === id);
    if (!property) {
      throw new Error('Property not found');
    }

    // Increment views count
    property.views = (property.views || 0) + 1;
    property.updated_at = new Date().toISOString();

    return property;
  }

  static async getProperties(filters: PropertyFilters = {}): Promise<PropertyResponse> {
    await delay(200); // Simulate network delay

    let filteredProperties = [...mockProperties];

    // Apply filters
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredProperties = filteredProperties.filter(p => 
        p.title.toLowerCase().includes(searchLower) ||
        p.address.toLowerCase().includes(searchLower) ||
        p.city.toLowerCase().includes(searchLower) ||
        p.description.toLowerCase().includes(searchLower)
      );
    }

    if (filters.status) {
      filteredProperties = filteredProperties.filter(p => p.status === filters.status);
    }

    if (filters.type) {
      filteredProperties = filteredProperties.filter(p => p.property_type === filters.type);
    }

    if (filters.minPrice !== undefined) {
      filteredProperties = filteredProperties.filter(p => p.price >= filters.minPrice!);
    }

    if (filters.maxPrice !== undefined) {
      filteredProperties = filteredProperties.filter(p => p.price <= filters.maxPrice!);
    }

    if (filters.beds) {
      filteredProperties = filteredProperties.filter(p => (p.bedrooms || 0) >= filters.beds!);
    }

    if (filters.location) {
      const locationLower = filters.location.toLowerCase();
      filteredProperties = filteredProperties.filter(p => 
        p.city.toLowerCase().includes(locationLower) ||
        p.state.toLowerCase().includes(locationLower) ||
        p.zip_code.includes(filters.location!)
      );
    }

    // Apply sorting
    if (filters.sort) {
      switch (filters.sort) {
        case 'newest':
          filteredProperties.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          break;
        case 'oldest':
          filteredProperties.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
          break;
        case 'price_asc':
          filteredProperties.sort((a, b) => a.price - b.price);
          break;
        case 'price_desc':
          filteredProperties.sort((a, b) => b.price - a.price);
          break;
        case 'size_asc':
          filteredProperties.sort((a, b) => (a.square_feet || 0) - (b.square_feet || 0));
          break;
        case 'size_desc':
          filteredProperties.sort((a, b) => (b.square_feet || 0) - (a.square_feet || 0));
          break;
      }
    }

    // Apply pagination
    const limit = filters.limit || 12;
    const page = filters.page || 1;
    const totalPages = Math.ceil(filteredProperties.length / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedProperties = filteredProperties.slice(startIndex, endIndex);

    return {
      data: paginatedProperties,
      total: filteredProperties.length,
      page,
      totalPages
    };
  }

  static async createProperty(propertyData: Omit<Property, "id" | "created_at" | "updated_at">): Promise<Property> {
    await delay(300); // Simulate network delay

    const newProperty: Property = {
      ...propertyData,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Add to mock database
    mockProperties.unshift(newProperty);
    
    return newProperty;
  }

  static async updateProperty(id: string, updates: Partial<Property>): Promise<Property> {
    await delay(200);

    const propertyIndex = mockProperties.findIndex(p => p.id === id);
    if (propertyIndex === -1) {
      throw new Error('Property not found');
    }

    const updatedProperty = {
      ...mockProperties[propertyIndex],
      ...updates,
      updated_at: new Date().toISOString()
    };

    mockProperties[propertyIndex] = updatedProperty;
    return updatedProperty;
  }

  static async deleteProperty(id: string): Promise<void> {
    await delay(200);

    const propertyIndex = mockProperties.findIndex(p => p.id === id);
    if (propertyIndex === -1) {
      throw new Error('Property not found');
    }

    mockProperties.splice(propertyIndex, 1);
  }

  // Bulk operations
  static async bulkUpdateProperties(ids: string[], updates: Partial<Property>): Promise<Property[]> {
    await delay(300);

    const updatedProperties: Property[] = [];

    for (const id of ids) {
      const propertyIndex = mockProperties.findIndex(p => p.id === id);
      if (propertyIndex !== -1) {
        const updatedProperty = {
          ...mockProperties[propertyIndex],
          ...updates,
          updated_at: new Date().toISOString()
        };
        mockProperties[propertyIndex] = updatedProperty;
        updatedProperties.push(updatedProperty);
      }
    }

    return updatedProperties;
  }

  static async bulkDeleteProperties(ids: string[]): Promise<string[]> {
    await delay(300);

    const deletedIds: string[] = [];

    for (const id of ids) {
      const propertyIndex = mockProperties.findIndex(p => p.id === id);
      if (propertyIndex !== -1) {
        mockProperties.splice(propertyIndex, 1);
        deletedIds.push(id);
      }
    }

    return deletedIds;
  }

  // Advanced search with analytics
  static async searchProperties(query: string, options: {
    includeInactive?: boolean;
    fuzzyMatch?: boolean;
    limit?: number;
  } = {}): Promise<{
    results: Property[];
    total: number;
    searchTime: number;
    suggestions: string[];
  }> {
    const startTime = performance.now();
    await delay(150);

    const { includeInactive = false, fuzzyMatch = true, limit = 50 } = options;
    
    let searchProperties = includeInactive 
      ? [...mockProperties] 
      : mockProperties.filter(p => p.status === 'active');

    const queryLower = query.toLowerCase();
    let results: Property[] = [];

    // Exact matches first
    const exactMatches = searchProperties.filter(p => 
      p.title.toLowerCase().includes(queryLower) ||
      p.address.toLowerCase().includes(queryLower) ||
      p.city.toLowerCase().includes(queryLower)
    );

    // Fuzzy matches for features and description
    const fuzzyMatches = fuzzyMatch ? searchProperties.filter(p => 
      !exactMatches.includes(p) && (
        p.description.toLowerCase().includes(queryLower) ||
        p.features.some(f => f.toLowerCase().includes(queryLower)) ||
        p.listing_agent.toLowerCase().includes(queryLower)
      )
    ) : [];

    results = [...exactMatches, ...fuzzyMatches].slice(0, limit);

    // Generate search suggestions
    const suggestions = Array.from(new Set([
      ...mockProperties.map(p => p.city),
      ...mockProperties.map(p => p.property_type),
      ...mockProperties.flatMap(p => p.features),
    ])).filter(s => s.toLowerCase().includes(queryLower)).slice(0, 5);

    const endTime = performance.now();

    return {
      results,
      total: results.length,
      searchTime: endTime - startTime,
      suggestions
    };
  }

  // Property statistics
  static async getPropertyStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byType: Record<string, number>;
    avgPrice: number;
    priceRange: { min: number; max: number };
    recentListings: number;
  }> {
    await delay(100);

    const total = mockProperties.length;
    const byStatus: Record<string, number> = {};
    const byType: Record<string, number> = {};
    let totalPrice = 0;
    let minPrice = Infinity;
    let maxPrice = 0;

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    let recentListings = 0;

    mockProperties.forEach(property => {
      // Status stats
      byStatus[property.status] = (byStatus[property.status] || 0) + 1;
      
      // Type stats
      byType[property.property_type] = (byType[property.property_type] || 0) + 1;
      
      // Price stats
      totalPrice += property.price;
      minPrice = Math.min(minPrice, property.price);
      maxPrice = Math.max(maxPrice, property.price);
      
      // Recent listings
      if (new Date(property.listing_date) >= oneWeekAgo) {
        recentListings++;
      }
    });

    return {
      total,
      byStatus,
      byType,
      avgPrice: total > 0 ? totalPrice / total : 0,
      priceRange: { min: minPrice === Infinity ? 0 : minPrice, max: maxPrice },
      recentListings
    };
  }

  // Export property data
  static async exportProperties(format: 'csv' | 'json' | 'pdf', filters?: PropertyFilters): Promise<{
    data: string | Blob;
    filename: string;
    contentType: string;
  }> {
    await delay(500); // PDF generation takes longer

    const propertyResponse = await this.getProperties(filters);
    const properties = propertyResponse.data;

    const timestamp = new Date().toISOString().slice(0, 10);

    switch (format) {
      case 'csv':
        const csvData = this.convertToCSV(properties);
        return {
          data: csvData,
          filename: `properties_${timestamp}.csv`,
          contentType: 'text/csv'
        };

      case 'json':
        const jsonData = JSON.stringify(properties, null, 2);
        return {
          data: jsonData,
          filename: `properties_${timestamp}.json`,
          contentType: 'application/json'
        };

      case 'pdf':
        // For now, return a placeholder - in real implementation this would generate a PDF
        const pdfPlaceholder = new Blob(['PDF would be generated here'], { type: 'application/pdf' });
        return {
          data: pdfPlaceholder,
          filename: `properties_${timestamp}.pdf`,
          contentType: 'application/pdf'
        };

      default:
        throw new Error('Unsupported export format');
    }
  }

  private static convertToCSV(properties: Property[]): string {
    if (properties.length === 0) return '';

    const headers = [
      'ID', 'Title', 'Address', 'City', 'State', 'ZIP', 'Type', 'Status',
      'Price', 'Bedrooms', 'Bathrooms', 'Sq Ft', 'Listing Agent', 'Listed Date'
    ];

    const rows = properties.map(p => [
      p.id,
      `"${p.title}"`,
      `"${p.addressLine1 || p.address || ''}"`,
      p.city,
      p.stateOrRegion || p.state || '',
      p.postalCode || p.zip_code || '',
      p.property_type,
      p.status,
      p.price,
      p.bedrooms || '',
      p.bathrooms || '',
      p.sqft || p.square_feet || '',
      `"${p.listing_agent}"`,
      p.listing_date
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }
}
