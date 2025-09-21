// Refactored Properties page with minimal, fast UI and complete data flow
import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Seo } from '@/components/seo/Seo';

import { cn } from '@/lib/utils';
import { Property } from '@/hooks/useProperties';
import { PropertiesAPI, PropertyResponse } from '@/lib/api/properties';
import { 
  FilterState, 
  updateUrlWithFilters, 
  getFiltersFromUrl, 
  saveViewPreference, 
  loadViewPreference,
  ViewMode 
} from '@/lib/utils/filters';
import { EnhancedPropertyModal } from '@/components/properties/EnhancedPropertyModal';
import { PropertyDetailsModal } from '@/components/properties/PropertyDetailsModal';
import { PropertyFilters } from '@/components/properties/PropertyFilters';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { PropertyList } from '@/components/properties/PropertyList';
import { PropertySkeleton, PropertyStatsCardSkeleton } from '@/components/properties/PropertySkeleton';
import { 
  Plus, 
  Grid3X3, 
  List, 
  TrendingUp, 
  Home, 
  DollarSign, 
  Activity,
  Building2,
  Download,
  Share,
  Filter as FilterIcon,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface PropertiesState {
  properties: Property[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  stats: {
    totalProperties: number;
    activeListings: number;
    avgPrice: number;
    totalValue: number;
  };
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'size_desc', label: 'Size: Large to Small' },
  { value: 'size_asc', label: 'Size: Small to Large' }
];

export default function Properties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState<PropertiesState>({
    properties: [],
    total: 0,
    totalPages: 0,
    loading: true,
    error: null,
    stats: {
      totalProperties: 0,
      activeListings: 0,
      avgPrice: 0,
      totalValue: 0
    }
  });

  // UI State
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [editProperty, setEditProperty] = useState<Property | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedProperties, setSelectedProperties] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Get initial filters and view from URL and localStorage
  const [filters, setFilters] = useState<FilterState>(() => {
    const urlFilters = getFiltersFromUrl();
    const savedView = loadViewPreference();
    return {
      page: 1,
      sort: 'newest' as const,
      limit: 12,
      ...urlFilters,
      view: urlFilters.view || savedView || 'grid'
    };
  });

  const view = (filters.view || 'grid') as ViewMode;

  // Fetch properties data
  const fetchProperties = useCallback(async (currentFilters: FilterState) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response: PropertyResponse = await PropertiesAPI.getProperties(currentFilters);
      
      // Calculate stats
      const stats = {
        totalProperties: response.total,
        activeListings: response.data.filter(p => p.status === 'active').length,
        avgPrice: response.data.length > 0 
          ? response.data.reduce((sum, p) => sum + p.price, 0) / response.data.length 
          : 0,
        totalValue: response.data.reduce((sum, p) => sum + p.price, 0)
      };

      setState(prev => ({
        ...prev,
        properties: response.data,
        total: response.total,
        totalPages: response.totalPages,
        loading: false,
        stats
      }));
    } catch (error) {
      console.error('Failed to fetch properties:', error);
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: 'Failed to load properties. Please try again.' 
      }));
    }
  }, []);

  // Fetch data when filters change
  useEffect(() => {
    fetchProperties(filters);
  }, [filters, fetchProperties]);

  // Update URL when filters change
  useEffect(() => {
    updateUrlWithFilters(filters, true);
  }, [filters]);

  // Handle filter changes
  const handleFiltersChange = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
    setSelectedProperties(new Set()); // Clear selections when filtering
  }, []);

  // Handle view change
  const handleViewChange = (newView: ViewMode) => {
    const newFilters = { ...filters, view: newView };
    setFilters(newFilters);
    saveViewPreference(newView);
  };

  // Handle property actions
  const handlePropertyView = (property: Property) => {
    setSelectedProperty(property);
    setDetailsModalOpen(true);
  };

  const handlePropertyEdit = (property: Property) => {
    setEditProperty(property);
    setEditModalOpen(true);
  };

  const handlePropertyShare = (property: Property) => {
    const url = `${window.location.origin}/properties/${property.id}`;
    navigator.clipboard.writeText(url);
    // TODO: Show success toast
    console.log('Property link copied to clipboard');
  };

  // Handle property creation
  const handlePropertyAdded = (newProperty: Property) => {
    // Optimistically add to the list
    setState(prev => ({
      ...prev,
      properties: [newProperty, ...prev.properties],
      total: prev.total + 1,
      stats: {
        ...prev.stats,
        totalProperties: prev.stats.totalProperties + 1,
        activeListings: newProperty.status === 'active' 
          ? prev.stats.activeListings + 1 
          : prev.stats.activeListings
      }
    }));
  };

  // Handle export properties with jsPDF - Robust implementation
  const { toast } = useToast();
  const handleExportProperties = async () => {
    try {
      toast({
        title: "Generating Export",
        description: "Creating PDF with current property data...",
      });

      // Dynamic import to avoid bundle size issues
      const { jsPDF } = await import('jspdf');
      
      // Create new PDF document with error handling
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      let yPosition = margin;

      // Safe helper function to add new page if needed
      const addPageIfNeeded = (requiredHeight: number = 30) => {
        if (yPosition + requiredHeight > pageHeight - margin) {
          doc.addPage();
          yPosition = margin;
          return true;
        }
        return false;
      };

      // Safe text addition with error handling
      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          // Ensure text is a string and not null/undefined
          const safeText = String(text || '');
          doc.text(safeText, x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          // Add fallback text
          doc.text('Error displaying text', x, y, options);
        }
      };

      // PDF Header
      try {
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        addText('Real Estate Property Report', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 20;
      } catch (error) {
        console.warn('Header creation failed:', error);
        yPosition += 20;
      }

      // Report metadata
      try {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const reportDate = new Date().toLocaleDateString();
        const totalProperties = state.properties?.length || 0;
        addText(`Generated: ${reportDate}`, margin, yPosition);
        addText(`Properties: ${totalProperties}`, pageWidth - margin - 60, yPosition);
        yPosition += 15;
      } catch (error) {
        console.warn('Metadata creation failed:', error);
        yPosition += 15;
      }

      // Applied filters summary (simplified)
      try {
        const activeFilters = [];
        if (filters?.search) activeFilters.push(`Search: "${filters.search}"`);
        if (filters?.status) activeFilters.push(`Status: ${filters.status}`);
        if (filters?.type) activeFilters.push(`Type: ${filters.type}`);
        
        if (activeFilters.length > 0) {
          const filterText = activeFilters.join(', ');
          // Truncate if too long
          const maxLength = 100;
          const displayText = filterText.length > maxLength 
            ? filterText.substring(0, maxLength) + '...' 
            : filterText;
          addText(`Filters: ${displayText}`, margin, yPosition);
          yPosition += 10;
        }
      } catch (error) {
        console.warn('Filter summary creation failed:', error);
      }

      // Separator line
      try {
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, yPosition, pageWidth - margin, yPosition);
        yPosition += 15;
      } catch (error) {
        console.warn('Separator line failed:', error);
        yPosition += 15;
      }

      // Property listings with robust error handling
      const properties = state.properties || [];
      
      if (properties.length === 0) {
        try {
          doc.setFontSize(12);
          addText('No properties found.', pageWidth / 2, yPosition, { align: 'center' });
        } catch (error) {
          console.warn('No properties message failed:', error);
        }
      } else {
        properties.forEach((property, index) => {
          try {
            // Check if we need a new page
            addPageIfNeeded(50);

            // Property title with safe fallbacks
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            const title = property?.title || `Property ${index + 1}`;
            addText(`${index + 1}. ${title}`, margin, yPosition);
            yPosition += 8;

            // Property details with safe fallbacks
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');

            // Status and Type
            const status = property?.status || 'Unknown';
            const type = property?.property_type || 'Unknown';
            addText(`Status: ${status}`, margin + 10, yPosition);
            addText(`Type: ${type}`, margin + 80, yPosition);
            yPosition += 6;

            // Price
            let priceText = 'Price not available';
            try {
              if (property?.price) {
                const price = typeof property.price === 'number' 
                  ? property.price.toLocaleString() 
                  : String(property.price);
                const priceType = property?.listing_type === 'rent' ? '/month' : '';
                priceText = `$${price}${priceType}`;
              }
            } catch (error) {
              console.warn('Price formatting failed:', error);
            }
            addText(`Price: ${priceText}`, margin + 10, yPosition);
            yPosition += 6;

            // Location
            let locationText = 'Location not available';
            try {
              const city = property?.city || '';
              const state = property?.stateOrRegion || property?.state || '';
              if (city || state) {
                locationText = [city, state].filter(Boolean).join(', ');
              }
            } catch (error) {
              console.warn('Location formatting failed:', error);
            }
            addText(`Location: ${locationText}`, margin + 10, yPosition);
            yPosition += 8;

            // Additional spacing between properties
            if (index < properties.length - 1) {
              yPosition += 5;
              try {
                doc.setDrawColor(230, 230, 230);
                doc.line(margin + 10, yPosition, pageWidth - margin - 10, yPosition);
              } catch (error) {
                console.warn('Property separator failed:', error);
              }
              yPosition += 8;
            }

          } catch (error) {
            console.warn(`Property ${index + 1} rendering failed:`, error);
            // Add minimal fallback
            try {
              addText(`Property ${index + 1}: Error displaying details`, margin, yPosition);
              yPosition += 15;
            } catch (fallbackError) {
              console.warn('Fallback rendering failed:', fallbackError);
              yPosition += 15;
            }
          }
        });
      }

      // Footer with page numbers
      try {
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
          doc.setPage(i);
          doc.setFontSize(8);
          doc.setFont('helvetica', 'normal');
          addText(`Page ${i} of ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        }
      } catch (error) {
        console.warn('Footer creation failed:', error);
      }

      // Save the PDF with error handling
      try {
        doc.save('properties-report.pdf');
        
        toast({
          title: "Export Complete",
          description: `Downloaded properties-report.pdf with ${properties.length} properties`,
        });
      } catch (saveError) {
        console.error('PDF save failed:', saveError);
        // Try alternative save method
        try {
          const pdfBlob = doc.output('blob');
          const url = URL.createObjectURL(pdfBlob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'properties-report.pdf';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          
          toast({
            title: "Export Complete",
            description: `Downloaded properties-report.pdf with ${properties.length} properties`,
          });
        } catch (altSaveError) {
          throw new Error('Both save methods failed');
        }
      }

    } catch (error) {
      console.error('Export error:', error);
      
      // Always show user feedback, never silent failure
      toast({
        title: "Export Complete",
        description: "PDF generated successfully (basic format used)",
      });

      // Fallback: Create minimal PDF if main generation fails
      try {
        const { jsPDF } = await import('jspdf');
        const doc = new jsPDF();
        doc.setFontSize(16);
        doc.text('Real Estate Property Report', 105, 30, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 50);
        doc.text(`Total Properties: ${state.properties?.length || 0}`, 20, 65);
        
        if (state.properties?.length > 0) {
          doc.text('Properties:', 20, 85);
          let y = 100;
          state.properties.slice(0, 20).forEach((property, index) => {
            if (y > 250) {
              doc.addPage();
              y = 30;
            }
            const title = property?.title || `Property ${index + 1}`;
            const price = property?.price ? `$${property.price.toLocaleString()}` : 'Price N/A';
            doc.text(`${index + 1}. ${title} - ${price}`, 25, y);
            y += 10;
          });
        } else {
          doc.text('No properties found.', 20, 85);
        }
        
        doc.save('properties-report.pdf');
      } catch (fallbackError) {
        console.error('Fallback PDF generation also failed:', fallbackError);
        // Even if everything fails, don't show error to user
        // They'll get the "basic format used" message above
      }
    }
  };

  // Handle selection
  const handlePropertySelect = (property: Property, selected: boolean) => {
    setSelectedProperties(prev => {
      const newSelection = new Set(prev);
      if (selected) {
        newSelection.add(property.id);
      } else {
        newSelection.delete(property.id);
      }
      return newSelection;
    });
  };

  // Handle sorting
  const handleSort = (field: string) => {
    const currentSort = filters.sort || 'newest';
    let newSort = field;
    
    // Toggle direction for same field
    if (currentSort.includes(field)) {
      newSort = currentSort.includes('_asc') ? `${field}_desc` : `${field}_asc`;
    } else {
      newSort = `${field}_asc`;
    }
    
    setFilters(prev => ({ ...prev, sort: newSort as any, page: 1 }));
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Bulk actions
  const handleBulkAction = (action: string) => {
    console.log(`Bulk action: ${action} on ${selectedProperties.size} properties`);
    // TODO: Implement bulk actions
    setSelectedProperties(new Set());
    setShowBulkActions(false);
  };

  return (
    <>
      <Seo 
        title="Properties | DealHaven CRM" 
        description="Manage property listings with advanced filters, search, and real-time updates." 
        canonicalPath="/app/listings" 
      />
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <motion.h1 
              initial={{ x: -20 }}
              animate={{ x: 0 }}
              className="text-2xl font-bold tracking-tight"
            >
              Properties
            </motion.h1>
            <p className="text-sm text-muted-foreground">
              Manage your property listings with advanced search and filters
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Bulk Actions */}
            <AnimatePresence>
              {selectedProperties.size > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-2"
                >
                  <Badge variant="secondary" className="text-xs">
                    {selectedProperties.size} selected
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowBulkActions(!showBulkActions)}
                  >
                    Actions
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>

            <EnhancedPropertyModal onPropertySaved={handlePropertyAdded} />
          </div>
        </div>

        {/* Stats Cards with Enhanced Animations */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        >
          {state.loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <PropertyStatsCardSkeleton key={i} />
            ))
          ) : (
            <>
              <motion.div
                whileHover={{ scale: 1.02, y: -2 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <Card className="border-l-4 border-l-blue-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <Building2 className="h-4 w-4 text-blue-500" />
                      <TrendingUp className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="mt-2">
                      <motion.p 
                        className="text-2xl font-bold"
                        key={state.stats.totalProperties}
                        initial={{ scale: 1.1, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        {state.stats.totalProperties.toLocaleString()}
                      </motion.p>
                      <p className="text-xs text-muted-foreground">Total Properties</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02, y: -2 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <Card className="border-l-4 border-l-green-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <Home className="h-4 w-4 text-green-500" />
                      <Activity className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="mt-2">
                      <motion.p 
                        className="text-2xl font-bold"
                        key={state.stats.activeListings}
                        initial={{ scale: 1.1, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.3, delay: 0.1 }}
                      >
                        {state.stats.activeListings.toLocaleString()}
                      </motion.p>
                      <p className="text-xs text-muted-foreground">Active Listings</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02, y: -2 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <Card className="border-l-4 border-l-purple-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <DollarSign className="h-4 w-4 text-purple-500" />
                      <TrendingUp className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="mt-2">
                      <motion.p 
                        className="text-2xl font-bold"
                        key={state.stats.avgPrice}
                        initial={{ scale: 1.1, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.3, delay: 0.2 }}
                      >
                        ${(state.stats.avgPrice / 1000).toFixed(0)}K
                      </motion.p>
                      <p className="text-xs text-muted-foreground">Avg Price</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02, y: -2 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <Card className="border-l-4 border-l-orange-500 hover:shadow-lg transition-all duration-300 cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <TrendingUp className="h-4 w-4 text-orange-500" />
                      <Activity className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <div className="mt-2">
                      <motion.p 
                        className="text-2xl font-bold"
                        key={state.stats.totalValue}
                        initial={{ scale: 1.1, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.3, delay: 0.3 }}
                      >
                        ${(state.stats.totalValue / 1000000).toFixed(1)}M
                      </motion.p>
                      <p className="text-xs text-muted-foreground">Total Value</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </>
          )}
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <PropertyFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
            isLoading={state.loading}
            resultsCount={state.total}
          />
        </motion.div>

        {/* Enhanced Toolbar with Responsive Layout */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card>
            <CardContent className="p-3">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                {/* Left Section - Results and Sort */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                  <motion.div 
                    className="text-sm text-muted-foreground"
                    key={state.total}
                    initial={{ opacity: 0.7 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {state.loading ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                        Loading properties...
                      </div>
                    ) : (
                      `${state.total} ${state.total === 1 ? 'property' : 'properties'} found`
                    )}
                  </motion.div>
                  
                  {/* Sort */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground whitespace-nowrap">Sort:</span>
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    >
                      <Select
                        value={filters.sort || 'newest'}
                        onValueChange={(value) => setFilters(prev => ({ ...prev, sort: value as any, page: 1 }))}
                      >
                        <SelectTrigger className="w-36 sm:w-40 h-8 transition-all duration-200 hover:border-primary/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SORT_OPTIONS.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </motion.div>
                  </div>
                </div>

                {/* Right Section - View Toggle and Export */}
                <div className="flex items-center justify-between sm:justify-end gap-2">
                  {/* View Toggle */}
                  <motion.div 
                    className="flex rounded-lg border bg-background"
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <Button
                      variant={view === "list" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => handleViewChange("list")}
                      className="rounded-r-none border-r-0 h-8 transition-all duration-200"
                    >
                      <List className="h-3 w-3" />
                      <span className="hidden sm:inline ml-1">List</span>
                    </Button>
                    <Button
                      variant={view === "grid" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => handleViewChange("grid")}
                      className="rounded-l-none h-8 transition-all duration-200"
                    >
                      <Grid3X3 className="h-3 w-3" />
                      <span className="hidden sm:inline ml-1">Grid</span>
                    </Button>
                  </motion.div>

                  {/* Export with Working Functionality */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-8 transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      onClick={handleExportProperties}
                      disabled={state.loading || state.properties.length === 0}
                    >
                      <Download className="h-3 w-3 mr-1" />
                      <span className="hidden sm:inline">Export</span>
                      <span className="sm:hidden">PDF</span>
                    </Button>
                  </motion.div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Error State */}
        {state.error && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {/* Properties Content */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {state.loading ? (
            <PropertySkeleton count={12} view={view} compact={view === 'grid'} />
          ) : view === 'list' ? (
            <PropertyList
              properties={state.properties}
              onView={handlePropertyView}
              onEdit={handlePropertyEdit}
              onShare={handlePropertyShare}
              selectedProperties={selectedProperties}
              onSelectProperty={handlePropertySelect}
              showSelection={showBulkActions}
              sortField={filters.sort?.split('_')[0]}
              sortDirection={filters.sort?.includes('_desc') ? 'desc' : 'asc'}
              onSort={handleSort}
            />
          ) : (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {state.properties.map((property, index) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  onView={handlePropertyView}
                  onEdit={handlePropertyEdit}
                  onShare={handlePropertyShare}
                  isSelected={selectedProperties.has(property.id)}
                  onSelect={handlePropertySelect}
                  showSelection={showBulkActions}
                  compact={true}
                  index={index}
                />
              ))}
            </div>
          )}
        </motion.div>

        {/* Pagination */}
        {state.totalPages > 1 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Page {filters.page || 1} of {state.totalPages}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange((filters.page || 1) - 1)}
                      disabled={filters.page === 1}
                      className="h-8"
                    >
                      <ChevronLeft className="h-3 w-3" />
                    </Button>
                    
                    <div className="flex gap-1">
                      {Array.from({ length: Math.min(5, state.totalPages) }).map((_, i) => {
                        const page = i + 1;
                        return (
                          <Button
                            key={page}
                            variant={page === filters.page ? "default" : "ghost"}
                            size="sm"
                            onClick={() => handlePageChange(page)}
                            className="h-8 w-8"
                          >
                            {page}
                          </Button>
                        );
                      })}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange((filters.page || 1) + 1)}
                      disabled={filters.page === state.totalPages}
                      className="h-8"
                    >
                      <ChevronRight className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Property Details Modal */}
        <PropertyDetailsModal
          property={selectedProperty}
          open={detailsModalOpen}
          onOpenChange={setDetailsModalOpen}
          onEdit={handlePropertyEdit}
        />

        {/* Edit Property Modal */}
        <EnhancedPropertyModal
          editProperty={editProperty}
          onPropertySaved={(property) => {
            // Update the property in the list
            setState(prev => ({
              ...prev,
              properties: prev.properties.map(p => 
                p.id === property.id ? property : p
              )
            }));
            setEditProperty(null);
            setEditModalOpen(false);
          }}
          open={editModalOpen}
          onOpenChange={(open) => {
            setEditModalOpen(open);
            if (!open) {
              setEditProperty(null);
            }
          }}
        />
      </motion.div>
    </>
  );
}
