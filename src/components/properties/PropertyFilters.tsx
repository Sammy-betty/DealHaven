// Advanced property filters with URL sync and debounced updates
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { FilterState, createDebouncedFilterUpdate } from '@/lib/utils/filters';
import { Property } from '@/hooks/useProperties';
import { Search, Filter, X, Calendar as CalendarIcon, DollarSign, Home, MapPin, Bed, SlidersHorizontal } from 'lucide-react';
import { format } from 'date-fns';

interface PropertyFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  isLoading?: boolean;
  resultsCount?: number;
}

const PROPERTY_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'house', label: 'House' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'land', label: 'Land' },
  { value: 'other', label: 'Other' }
];

const PROPERTY_STATUSES = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'sold', label: 'Sold' },
  { value: 'withdrawn', label: 'Withdrawn' }
];

const BEDROOM_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: '1', label: '1+' },
  { value: '2', label: '2+' },
  { value: '3', label: '3+' },
  { value: '4', label: '4+' },
  { value: '5', label: '5+' }
];

export function PropertyFilters({ filters, onFiltersChange, isLoading, resultsCount }: PropertyFiltersProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    filters.minPrice || 0,
    filters.maxPrice || 2000000
  ]);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    filters.dateFrom ? new Date(filters.dateFrom) : undefined
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(
    filters.dateTo ? new Date(filters.dateTo) : undefined
  );

  // Create debounced update function
  const debouncedUpdate = createDebouncedFilterUpdate(onFiltersChange, 300);

  // Update local state when external filters change
  useEffect(() => {
    setLocalFilters(filters);
    setPriceRange([filters.minPrice || 0, filters.maxPrice || 2000000]);
    setDateFrom(filters.dateFrom ? new Date(filters.dateFrom) : undefined);
    setDateTo(filters.dateTo ? new Date(filters.dateTo) : undefined);
  }, [filters]);

  const updateFilter = (key: keyof FilterState, value: any) => {
    const newFilters = { ...localFilters, [key]: value, page: 1 }; // Reset to page 1 when filtering
    setLocalFilters(newFilters);
    debouncedUpdate(newFilters);
  };

  const updatePriceRange = (newRange: [number, number]) => {
    setPriceRange(newRange);
    const newFilters = {
      ...localFilters,
      minPrice: newRange[0] > 0 ? newRange[0] : undefined,
      maxPrice: newRange[1] < 2000000 ? newRange[1] : undefined,
      page: 1
    };
    setLocalFilters(newFilters);
    debouncedUpdate(newFilters);
  };

  const updateDateFilter = (type: 'from' | 'to', date: Date | undefined) => {
    if (type === 'from') {
      setDateFrom(date);
    } else {
      setDateTo(date);
    }

    const newFilters = {
      ...localFilters,
      dateFrom: type === 'from' ? date?.toISOString().split('T')[0] : localFilters.dateFrom,
      dateTo: type === 'to' ? date?.toISOString().split('T')[0] : localFilters.dateTo,
      page: 1
    };
    setLocalFilters(newFilters);
    debouncedUpdate(newFilters);
  };

  const clearFilters = () => {
    const clearedFilters: FilterState = { page: 1, sort: 'newest' };
    setLocalFilters(clearedFilters);
    setPriceRange([0, 2000000]);
    setDateFrom(undefined);
    setDateTo(undefined);
    onFiltersChange(clearedFilters);
  };

  const hasActiveFilters = () => {
    return !!(
      localFilters.search ||
      localFilters.status ||
      localFilters.type ||
      localFilters.minPrice ||
      localFilters.maxPrice ||
      localFilters.beds ||
      localFilters.location ||
      localFilters.dateFrom ||
      localFilters.dateTo
    );
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (localFilters.search) count++;
    if (localFilters.status) count++;
    if (localFilters.type) count++;
    if (localFilters.minPrice || localFilters.maxPrice) count++;
    if (localFilters.beds) count++;
    if (localFilters.location) count++;
    if (localFilters.dateFrom || localFilters.dateTo) count++;
    return count;
  };

  return (
    <Card className="bg-gradient-subtle-primary border-gradient-primary">
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Enhanced Primary Filters Row */}
          <div className="flex flex-col lg:flex-row gap-3 lg:gap-4">
            {/* Search with Animation */}
            <motion.div 
              className="flex-1 min-w-0"
              whileHover={{ scale: 1.01 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search properties by title, address, or city..."
                  value={localFilters.search || ''}
                  onChange={(e) => updateFilter('search', e.target.value)}
                  className="pl-10 bg-background/50 transition-all duration-200 hover:border-primary/50 focus:scale-[1.01]"
                />
              </div>
            </motion.div>

            {/* Filter Controls Row */}
            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4">
              {/* Status Filter */}
              <motion.div 
                className="w-full sm:w-40 lg:w-44"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Select
                  value={localFilters.status || 'all'}
                  onValueChange={(value) => updateFilter('status', value === 'all' ? undefined : value)}
                >
                  <SelectTrigger className="bg-background/50 transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_STATUSES.map(status => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </motion.div>

              {/* Property Type */}
              <motion.div 
                className="w-full sm:w-40 lg:w-44"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Select
                  value={localFilters.type || 'all'}
                  onValueChange={(value) => updateFilter('type', value === 'all' ? undefined : value)}
                >
                  <SelectTrigger className="bg-background/50 transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROPERTY_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </motion.div>

              {/* Advanced Filters Toggle with Animation */}
              <div className="flex gap-2">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className={cn(
                      "transition-all duration-200 hover:bg-gradient-subtle-secondary hover:border-primary/50",
                      showAdvanced && "bg-gradient-subtle-secondary border-primary/50"
                    )}
                  >
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Filters</span>
                    <span className="sm:hidden">More</span>
                    {getActiveFilterCount() > 0 && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      >
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {getActiveFilterCount()}
                        </Badge>
                      </motion.div>
                    )}
                  </Button>
                </motion.div>

                {hasActiveFilters() && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, x: 10 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8, x: 10 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearFilters}
                      className="transition-all duration-200 hover:bg-gradient-subtle-danger hover:text-red-600 hover:border-red-300"
                    >
                      <X className="h-4 w-4 mr-1" />
                      <span className="hidden sm:inline">Clear</span>
                    </Button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* Advanced Filters */}
          {showAdvanced && (
            <div className="border-t pt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Price Range */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-1 text-sm font-medium">
                    <DollarSign className="h-3 w-3" />
                    Price Range
                  </Label>
                  <div className="px-2">
                    <Slider
                      value={priceRange}
                      onValueChange={updatePriceRange}
                      max={2000000}
                      min={0}
                      step={10000}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>${(priceRange[0] / 1000).toFixed(0)}K</span>
                      <span>${(priceRange[1] / 1000).toFixed(0)}K</span>
                    </div>
                  </div>
                </div>

                {/* Bedrooms */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-1 text-sm font-medium">
                    <Bed className="h-3 w-3" />
                    Bedrooms
                  </Label>
                  <Select
                    value={localFilters.beds?.toString() || 'any'}
                    onValueChange={(value) => updateFilter('beds', value === 'any' ? undefined : parseInt(value))}
                  >
                    <SelectTrigger className="bg-background/50">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      {BEDROOM_OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-1 text-sm font-medium">
                    <MapPin className="h-3 w-3" />
                    Location
                  </Label>
                  <Input
                    placeholder="City, state, or ZIP"
                    value={localFilters.location || ''}
                    onChange={(e) => updateFilter('location', e.target.value)}
                    className="bg-background/50"
                  />
                </div>

                {/* Date Range */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-1 text-sm font-medium">
                    <CalendarIcon className="h-3 w-3" />
                    Listed Date
                  </Label>
                  <div className="flex gap-1">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "flex-1 justify-start text-left font-normal bg-background/50",
                            !dateFrom && "text-muted-foreground"
                          )}
                        >
                          {dateFrom ? format(dateFrom, "MMM dd") : "From"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={dateFrom}
                          onSelect={(date) => updateDateFilter('from', date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "flex-1 justify-start text-left font-normal bg-background/50",
                            !dateTo && "text-muted-foreground"
                          )}
                        >
                          {dateTo ? format(dateTo, "MMM dd") : "To"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={dateTo}
                          onSelect={(date) => updateDateFilter('to', date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>

              {/* Active Filter Tags */}
              {hasActiveFilters() && (
                <div className="flex flex-wrap gap-2 pt-2 border-t">
                  {localFilters.search && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Search: "{localFilters.search}"
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => updateFilter('search', undefined)}
                      />
                    </Badge>
                  )}
                  {localFilters.status && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Status: {PROPERTY_STATUSES.find(s => s.value === localFilters.status)?.label}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => updateFilter('status', undefined)}
                      />
                    </Badge>
                  )}
                  {localFilters.type && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Type: {PROPERTY_TYPES.find(t => t.value === localFilters.type)?.label}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => updateFilter('type', undefined)}
                      />
                    </Badge>
                  )}
                  {(localFilters.minPrice || localFilters.maxPrice) && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Price: ${(localFilters.minPrice || 0) / 1000}K - ${(localFilters.maxPrice || 2000000) / 1000}K
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => {
                          updateFilter('minPrice', undefined);
                          updateFilter('maxPrice', undefined);
                          setPriceRange([0, 2000000]);
                        }}
                      />
                    </Badge>
                  )}
                  {localFilters.beds && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Beds: {localFilters.beds}+
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => updateFilter('beds', undefined)}
                      />
                    </Badge>
                  )}
                  {localFilters.location && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Location: {localFilters.location}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => updateFilter('location', undefined)}
                      />
                    </Badge>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Results Count */}
          {resultsCount !== undefined && (
            <div className="text-sm text-muted-foreground flex items-center justify-between">
              <span>
                {isLoading ? 'Searching...' : `${resultsCount} properties found`}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
