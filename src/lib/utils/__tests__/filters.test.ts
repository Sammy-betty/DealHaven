// Unit tests for filter utilities
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { 
  filtersToUrlParams, 
  urlParamsToFilters, 
  saveViewPreference, 
  loadViewPreference,
  cleanFilters,
  filtersEqual,
  resetFilters,
  validateFilters,
  ViewMode,
  FilterState 
} from '../filters';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('Filter Utilities', () => {
  beforeEach(() => {
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
  });

  describe('filtersToUrlParams', () => {
    it('should convert filters to URL search params', () => {
      const filters: FilterState = {
        search: 'downtown',
        status: 'active',
        type: 'condo',
        minPrice: 100000,
        maxPrice: 500000,
        beds: 2,
        location: 'Seattle',
        page: 1,
        sort: 'price_desc'
      };

      const params = filtersToUrlParams(filters);
      
      expect(params.get('q')).toBe('downtown');
      expect(params.get('status')).toBe('active');
      expect(params.get('type')).toBe('condo');
      expect(params.get('min_price')).toBe('100000');
      expect(params.get('max_price')).toBe('500000');
      expect(params.get('beds')).toBe('2');
      expect(params.get('location')).toBe('Seattle');
      expect(params.get('page')).toBe('1');
      expect(params.get('sort')).toBe('price_desc');
    });

    it('should skip undefined and empty values', () => {
      const filters: FilterState = {
        search: '',
        status: undefined,
        type: 'house',
        page: 1
      };

      const params = filtersToUrlParams(filters);
      
      expect(params.has('q')).toBe(false);
      expect(params.has('status')).toBe(false);
      expect(params.get('type')).toBe('house');
      expect(params.get('page')).toBe('1');
    });
  });

  describe('urlParamsToFilters', () => {
    it('should parse URL params to filter object', () => {
      const params = new URLSearchParams({
        q: 'modern',
        status: 'pending',
        type: 'townhouse',
        min_price: '200000',
        max_price: '800000',
        beds: '3',
        location: 'Bellevue',
        page: '2',
        sort: 'newest',
        view: 'list'
      });

      const filters = urlParamsToFilters(params);
      
      expect(filters.search).toBe('modern');
      expect(filters.status).toBe('pending');
      expect(filters.type).toBe('townhouse');
      expect(filters.minPrice).toBe(200000);
      expect(filters.maxPrice).toBe(800000);
      expect(filters.beds).toBe(3);
      expect(filters.location).toBe('Bellevue');
      expect(filters.page).toBe(2);
      expect(filters.sort).toBe('newest');
      expect(filters.view).toBe('list');
    });

    it('should handle invalid numeric values', () => {
      const params = new URLSearchParams({
        min_price: 'invalid',
        beds: 'not_a_number',
        page: 'abc'
      });

      const filters = urlParamsToFilters(params);
      
      expect(filters.minPrice).toBeUndefined();
      expect(filters.beds).toBeUndefined();
      expect(filters.page).toBeUndefined();
    });

    it('should validate view mode', () => {
      const validParams = new URLSearchParams({ view: 'grid' });
      const invalidParams = new URLSearchParams({ view: 'invalid' });
      
      expect(urlParamsToFilters(validParams).view).toBe('grid');
      expect(urlParamsToFilters(invalidParams).view).toBeUndefined();
    });
  });

  describe('View Preference Storage', () => {
    it('should save view preference to localStorage', () => {
      saveViewPreference('grid');
      expect(localStorageMock.setItem).toHaveBeenCalledWith('properties_view_preference', 'grid');
    });

    it('should load view preference from localStorage', () => {
      localStorageMock.getItem.mockReturnValue('list');
      expect(loadViewPreference()).toBe('list');
      expect(localStorageMock.getItem).toHaveBeenCalledWith('properties_view_preference');
    });

    it('should return null for invalid stored values', () => {
      localStorageMock.getItem.mockReturnValue('invalid');
      expect(loadViewPreference()).toBe(null);
    });

    it('should handle localStorage errors gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('Storage error');
      });

      expect(() => saveViewPreference('grid')).not.toThrow();
      expect(loadViewPreference()).toBe(null);
    });
  });

  describe('cleanFilters', () => {
    it('should remove empty values', () => {
      const filters = {
        search: 'test',
        status: '',
        type: undefined,
        minPrice: null,
        beds: 0,
        page: 1
      };

      const cleaned = cleanFilters(filters);
      
      expect(cleaned).toEqual({
        search: 'test',
        beds: 0,
        page: 1
      });
    });
  });

  describe('filtersEqual', () => {
    it('should return true for equivalent filters', () => {
      const filters1: FilterState = { search: 'test', page: 1, status: 'active' };
      const filters2: FilterState = { status: 'active', search: 'test', page: 1 };
      
      expect(filtersEqual(filters1, filters2)).toBe(true);
    });

    it('should return false for different filters', () => {
      const filters1: FilterState = { search: 'test', page: 1 };
      const filters2: FilterState = { search: 'test', page: 2 };
      
      expect(filtersEqual(filters1, filters2)).toBe(false);
    });

    it('should ignore empty values in comparison', () => {
      const filters1: FilterState = { search: 'test', status: '', page: 1 };
      const filters2: FilterState = { search: 'test', page: 1 };
      
      expect(filtersEqual(filters1, filters2)).toBe(true);
    });
  });

  describe('resetFilters', () => {
    it('should return default filter state', () => {
      const reset = resetFilters();
      expect(reset).toEqual({
        page: 1,
        sort: 'newest'
      });
    });
  });

  describe('validateFilters', () => {
    it('should validate filter values correctly', () => {
      const validFilters: FilterState = {
        minPrice: 100000,
        maxPrice: 500000,
        beds: 2,
        page: 1
      };

      const result = validateFilters(validFilters);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect invalid price range', () => {
      const invalidFilters: FilterState = {
        minPrice: 500000,
        maxPrice: 100000
      };

      const result = validateFilters(invalidFilters);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Minimum price cannot be greater than maximum price');
    });

    it('should detect negative values', () => {
      const invalidFilters: FilterState = {
        minPrice: -1000,
        beds: -1,
        page: 0
      };

      const result = validateFilters(invalidFilters);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Minimum price cannot be negative');
      expect(result.errors).toContain('Number of bedrooms cannot be negative');
      expect(result.errors).toContain('Page number must be at least 1');
    });
  });
});
