// Filter utility functions with URL serialization and persistence
import { PropertyFilters } from '@/lib/api/properties';

// URL parameter mapping
const FILTER_PARAMS = {
  search: 'q',
  status: 'status',
  type: 'type',
  minPrice: 'min_price',
  maxPrice: 'max_price',
  beds: 'beds',
  location: 'location',
  page: 'page',
  sort: 'sort',
  view: 'view'
} as const;

// View persistence key
const VIEW_STORAGE_KEY = 'properties_view_preference';

export type ViewMode = 'grid' | 'list';

export interface FilterState extends PropertyFilters {
  view?: ViewMode;
}

/**
 * Serialize filters to URL search params
 */
export function filtersToUrlParams(filters: FilterState): URLSearchParams {
  const params = new URLSearchParams();
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      const paramKey = FILTER_PARAMS[key as keyof typeof FILTER_PARAMS];
      if (paramKey) {
        params.set(paramKey, String(value));
      }
    }
  });
  
  return params;
}

/**
 * Parse URL search params to filter object
 */
export function urlParamsToFilters(searchParams: URLSearchParams): FilterState {
  const filters: FilterState = {};
  
  // Reverse mapping from URL params to filter keys
  const reverseMapping = Object.fromEntries(
    Object.entries(FILTER_PARAMS).map(([key, param]) => [param, key])
  );
  
  searchParams.forEach((value, key) => {
    const filterKey = reverseMapping[key];
    if (filterKey && value) {
      switch (filterKey) {
        case 'minPrice':
        case 'maxPrice':
        case 'beds':
        case 'page':
          const numValue = parseInt(value, 10);
          if (!isNaN(numValue)) {
            (filters as any)[filterKey] = numValue;
          }
          break;
        case 'view':
          if (value === 'grid' || value === 'list') {
            filters.view = value;
          }
          break;
        default:
          (filters as any)[filterKey] = value;
      }
    }
  });
  
  return filters;
}

/**
 * Update URL with new filters without page reload
 */
export function updateUrlWithFilters(filters: FilterState, replace = false): void {
  const params = filtersToUrlParams(filters);
  const url = new URL(window.location.href);
  url.search = params.toString();
  
  if (replace) {
    window.history.replaceState({}, '', url.toString());
  } else {
    window.history.pushState({}, '', url.toString());
  }
}

/**
 * Get filters from current URL
 */
export function getFiltersFromUrl(): FilterState {
  const searchParams = new URLSearchParams(window.location.search);
  return urlParamsToFilters(searchParams);
}

/**
 * Save view preference to localStorage
 */
export function saveViewPreference(view: ViewMode): void {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch (error) {
    console.warn('Failed to save view preference:', error);
  }
}

/**
 * Load view preference from localStorage
 */
export function loadViewPreference(): ViewMode | null {
  try {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY);
    return (stored === 'grid' || stored === 'list') ? stored : null;
  } catch (error) {
    console.warn('Failed to load view preference:', error);
    return null;
  }
}

/**
 * Merge filters with defaults and clean up empty values
 */
export function cleanFilters(filters: Partial<FilterState>): FilterState {
  const cleaned: FilterState = {};
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      (cleaned as any)[key] = value;
    }
  });
  
  return cleaned;
}

/**
 * Compare two filter objects for equality
 */
export function filtersEqual(a: FilterState, b: FilterState): boolean {
  const cleanA = cleanFilters(a);
  const cleanB = cleanFilters(b);
  
  const keysA = Object.keys(cleanA).sort();
  const keysB = Object.keys(cleanB).sort();
  
  if (keysA.length !== keysB.length) return false;
  if (keysA.join(',') !== keysB.join(',')) return false;
  
  return keysA.every(key => (cleanA as any)[key] === (cleanB as any)[key]);
}

/**
 * Reset filters to default state
 */
export function resetFilters(): FilterState {
  return {
    page: 1,
    sort: 'newest'
  };
}

/**
 * Create debounced filter update function
 */
export function createDebouncedFilterUpdate(
  updateFn: (filters: FilterState) => void,
  delay = 300
): (filters: FilterState) => void {
  let timeoutId: NodeJS.Timeout | null = null;
  
  return (filters: FilterState) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => {
      updateFn(filters);
    }, delay);
  };
}

/**
 * Validate filter values
 */
export function validateFilters(filters: FilterState): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (filters.minPrice !== undefined && filters.minPrice < 0) {
    errors.push('Minimum price cannot be negative');
  }
  
  if (filters.maxPrice !== undefined && filters.maxPrice < 0) {
    errors.push('Maximum price cannot be negative');
  }
  
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    errors.push('Minimum price cannot be greater than maximum price');
  }
  
  if (filters.beds !== undefined && filters.beds < 0) {
    errors.push('Number of bedrooms cannot be negative');
  }
  
  if (filters.page !== undefined && filters.page < 1) {
    errors.push('Page number must be at least 1');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}
