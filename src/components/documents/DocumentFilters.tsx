import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Document } from "@/hooks/useDocuments";
import {
  Search,
  Filter,
  Calendar as CalendarIcon,
  X,
  SortAsc,
  SortDesc,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Edit,
  Archive,
} from "lucide-react";
import { format } from "date-fns";

export interface DocumentFilterState {
  search?: string;
  status?: string;
  type?: string;
  related_module?: string;
  uploaded_by?: string;
  date_range?: {
    from?: Date;
    to?: Date;
  };
  tags?: string[];
  sortBy?: keyof Document;
  sortOrder?: 'asc' | 'desc';
}

interface DocumentFiltersProps {
  documents: Document[];
  filters: DocumentFilterState;
  onFiltersChange: (filters: DocumentFilterState) => void;
}

const DOCUMENT_TYPES = [
  { value: 'contract', label: 'Contract', icon: FileText },
  { value: 'listing', label: 'Listing', icon: FileText },
  { value: 'disclosure', label: 'Disclosure', icon: FileText },
  { value: 'inspection', label: 'Inspection', icon: FileText },
  { value: 'financial', label: 'Financial', icon: FileText },
  { value: 'legal', label: 'Legal', icon: FileText },
  { value: 'marketing', label: 'Marketing', icon: FileText },
  { value: 'other', label: 'Other', icon: FileText },
];

const DOCUMENT_STATUSES = [
  { value: 'draft', label: 'Draft', icon: Edit, color: 'bg-gray-100 text-gray-800' },
  { value: 'pending_signature', label: 'Pending Signature', icon: Clock, color: 'bg-orange-100 text-orange-800' },
  { value: 'signed', label: 'Signed', icon: CheckCircle, color: 'bg-green-100 text-green-800' },
  { value: 'archived', label: 'Archived', icon: Archive, color: 'bg-blue-100 text-blue-800' },
  { value: 'expired', label: 'Expired', icon: AlertCircle, color: 'bg-red-100 text-red-800' },
];

const RELATED_MODULES = [
  { value: 'deal', label: 'Deal' },
  { value: 'client', label: 'Client' },
  { value: 'lead', label: 'Lead' },
  { value: 'finance', label: 'Finance' },
  { value: 'property', label: 'Property' },
];

const SORT_OPTIONS = [
  { value: 'created_at', label: 'Date Created' },
  { value: 'updated_at', label: 'Last Modified' },
  { value: 'name', label: 'Name' },
  { value: 'status', label: 'Status' },
  { value: 'type', label: 'Type' },
  { value: 'file_size', label: 'File Size' },
];

export function DocumentFilters({ documents, filters, onFiltersChange }: DocumentFiltersProps) {
  const [localSearch, setLocalSearch] = useState(filters.search || '');
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      onFiltersChange({ ...filters, search: localSearch || undefined });
    }, 300);

    return () => clearTimeout(timer);
  }, [localSearch]);

  // Get unique values for filter options
  const uniqueUploaders = Array.from(new Set(documents.map(d => d.uploaded_by))).filter(Boolean);
  const uniqueTags = Array.from(new Set(documents.flatMap(d => d.tags))).filter(Boolean);

  const handleFilterChange = (key: keyof DocumentFilterState, value: any) => {
    const newFilters = { ...filters };
    if (value === 'all' || value === '' || value === undefined) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    onFiltersChange(newFilters);
  };

  const handleTagToggle = (tag: string) => {
    const currentTags = filters.tags || [];
    const newTags = currentTags.includes(tag)
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag];
    
    handleFilterChange('tags', newTags.length > 0 ? newTags : undefined);
  };

  const handleDateRangeChange = (range: { from?: Date; to?: Date }) => {
    handleFilterChange('date_range', range.from || range.to ? range : undefined);
  };

  const clearAllFilters = () => {
    setLocalSearch('');
    onFiltersChange({});
  };

  const activeFilterCount = Object.keys(filters).filter(key => {
    const value = filters[key as keyof DocumentFilterState];
    return value !== undefined && value !== '' && (Array.isArray(value) ? value.length > 0 : true);
  }).length;

  // Calculate filtered document count
  const filteredCount = documents.filter(document => {
    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      if (!document.name.toLowerCase().includes(searchLower) &&
          !document.description?.toLowerCase().includes(searchLower) &&
          !document.uploaded_by.toLowerCase().includes(searchLower) &&
          !document.tags.some(tag => tag.toLowerCase().includes(searchLower))) {
        return false;
      }
    }

    // Status filter
    if (filters.status && document.status !== filters.status) {
      return false;
    }

    // Type filter
    if (filters.type && document.type !== filters.type) {
      return false;
    }

    // Related module filter
    if (filters.related_module && document.related_module !== filters.related_module) {
      return false;
    }

    // Uploader filter
    if (filters.uploaded_by && document.uploaded_by !== filters.uploaded_by) {
      return false;
    }

    // Tags filter
    if (filters.tags && filters.tags.length > 0) {
      if (!filters.tags.some(tag => document.tags.includes(tag))) {
        return false;
      }
    }

    // Date range filter
    if (filters.date_range && (filters.date_range.from || filters.date_range.to)) {
      const docDate = new Date(document.created_at);
      if (filters.date_range.from && docDate < filters.date_range.from) {
        return false;
      }
      if (filters.date_range.to && docDate > filters.date_range.to) {
        return false;
      }
    }

    return true;
  }).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search documents, descriptions, uploaders, or tags..."
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className="pl-10 pr-4"
        />
        {localSearch && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocalSearch('')}
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Status Filter */}
        <Select value={filters.status || 'all'} onValueChange={(value) => handleFilterChange('status', value)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {DOCUMENT_STATUSES.map(status => {
              const Icon = status.icon;
              return (
                <SelectItem key={status.value} value={status.value}>
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {status.label}
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        {/* Type Filter */}
        <Select value={filters.type || 'all'} onValueChange={(value) => handleFilterChange('type', value)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {DOCUMENT_TYPES.map(type => {
              const Icon = type.icon;
              return (
                <SelectItem key={type.value} value={type.value}>
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {type.label}
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        {/* Related Module Filter */}
        <Select value={filters.related_module || 'all'} onValueChange={(value) => handleFilterChange('related_module', value)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Modules" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modules</SelectItem>
            {RELATED_MODULES.map(module => (
              <SelectItem key={module.value} value={module.value}>
                {module.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Uploader Filter */}
        {uniqueUploaders.length > 0 && (
          <Select value={filters.uploaded_by || 'all'} onValueChange={(value) => handleFilterChange('uploaded_by', value)}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All Uploaders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Uploaders</SelectItem>
              {uniqueUploaders.map(uploader => (
                <SelectItem key={uploader} value={uploader}>
                  {uploader}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Date Range Filter */}
        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-48 justify-start text-left font-normal">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {filters.date_range?.from ? (
                filters.date_range.to ? (
                  <>
                    {format(filters.date_range.from, "LLL dd, y")} -{" "}
                    {format(filters.date_range.to, "LLL dd, y")}
                  </>
                ) : (
                  format(filters.date_range.from, "LLL dd, y")
                )
              ) : (
                <span>Pick a date range</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <Label>From Date</Label>
                <Calendar
                  mode="single"
                  selected={filters.date_range?.from}
                  onSelect={(date) => handleDateRangeChange({ ...filters.date_range, from: date })}
                  initialFocus
                />
              </div>
              <div className="space-y-2">
                <Label>To Date</Label>
                <Calendar
                  mode="single"
                  selected={filters.date_range?.to}
                  onSelect={(date) => handleDateRangeChange({ ...filters.date_range, to: date })}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleDateRangeChange({});
                    setDatePickerOpen(false);
                  }}
                >
                  Clear
                </Button>
                <Button
                  size="sm"
                  onClick={() => setDatePickerOpen(false)}
                >
                  Apply
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Sort Controls */}
        <div className="flex items-center gap-1 ml-auto">
          <Select 
            value={filters.sortBy || 'created_at'} 
            onValueChange={(value) => handleFilterChange('sortBy', value)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleFilterChange('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            {filters.sortOrder === 'desc' ? (
              <SortDesc className="h-4 w-4" />
            ) : (
              <SortAsc className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Active Tags Filter */}
      {uniqueTags.length > 0 && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">Filter by Tags</Label>
          <div className="flex flex-wrap gap-2">
            {uniqueTags.map(tag => {
              const isActive = filters.tags?.includes(tag);
              return (
                <motion.div
                  key={tag}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Badge
                    variant={isActive ? "default" : "outline"}
                    className="cursor-pointer transition-all duration-200"
                    onClick={() => handleTagToggle(tag)}
                  >
                    {tag}
                    {isActive && <X className="ml-1 h-3 w-3" />}
                  </Badge>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Filters & Results */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            {filteredCount} document{filteredCount !== 1 ? 's' : ''} found
          </div>
          
          {activeFilterCount > 0 && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="px-2 py-1">
                <Filter className="h-3 w-3 mr-1" />
                {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} active
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="h-6 text-xs"
              >
                Clear all
              </Button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
