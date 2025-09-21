import { render, RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactElement, ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

// Mock Supabase client
export const mockSupabaseClient = {
  from: vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    like: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    contains: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
  })),
  auth: {
    getUser: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn(),
  },
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn(),
      download: vi.fn(),
      remove: vi.fn(),
      createSignedUrl: vi.fn(),
      getPublicUrl: vi.fn(),
    })),
  },
  rpc: vi.fn(),
  functions: {
    invoke: vi.fn(),
  },
};

// Mock user context
export const mockUser = {
  id: 'user-123',
  email: 'test@example.com',
  user_metadata: {
    full_name: 'Test User',
    tenant_id: 'tenant-123',
  },
};

// Mock tenant context
export const mockTenant = {
  id: 'tenant-123',
  name: 'Test Tenant',
  plan: 'professional',
  settings: {},
};

// Test wrapper component
interface AllTheProvidersProps {
  children: ReactNode;
}

const AllTheProviders = ({ children }: AllTheProvidersProps) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

// Custom render function
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from '@testing-library/react';
export { customRender as render };

// Common test data factories
export const createMockDeal = (overrides = {}) => ({
  id: 'deal-123',
  tenant_id: 'tenant-123',
  title: 'Test Deal',
  description: 'Test deal description',
  status: 'qualified',
  deal_value: 500000,
  client_id: 'client-123',
  assigned_agent_id: 'agent-123',
  property_id: 'property-123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  close_date: null,
  pipeline_stage: 'qualification',
  probability: 75,
  ...overrides,
});

export const createMockLead = (overrides = {}) => ({
  id: 'lead-123',
  tenant_id: 'tenant-123',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  source: 'website',
  status: 'new',
  interest_level: 'high',
  budget_min: 400000,
  budget_max: 600000,
  preferred_locations: ['Downtown', 'Midtown'],
  property_type: 'condo',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  assigned_agent_id: null,
  notes: 'Interested in luxury condos',
  ...overrides,
});

export const createMockProperty = (overrides = {}) => ({
  id: 'property-123',
  tenant_id: 'tenant-123',
  title: 'Luxury Condo Downtown',
  description: 'Beautiful 2-bedroom condo with city views',
  type: 'condo',
  status: 'available',
  price_list: 550000,
  price_sold: null,
  address: '123 Main St, Apt 5B',
  city: 'New York',
  state: 'NY',
  zip_code: '10001',
  bedrooms: 2,
  bathrooms: 2,
  sqft: 1200,
  lot_size: null,
  year_built: 2020,
  features: ['balcony', 'gym', 'doorman'],
  images: ['image1.jpg', 'image2.jpg'],
  listing_agent_id: 'agent-123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockClient = (overrides = {}) => ({
  id: 'client-123',
  tenant_id: 'tenant-123',
  full_name: 'Jane Smith',
  email: 'jane@example.com',
  phone: '+1987654321',
  type: 'buyer',
  status: 'active',
  budget_min: 400000,
  budget_max: 700000,
  preferred_locations: ['Upper East Side'],
  credit_score: 750,
  pre_approved: true,
  assigned_agent_id: 'agent-123',
  notes: 'First-time buyer, very motivated',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

// Mock implementations for common hooks
export const mockUseQuery = (data: any, options: { isLoading?: boolean; error?: any } = {}) => ({
  data,
  isLoading: options.isLoading ?? false,
  error: options.error ?? null,
  isError: !!options.error,
  refetch: vi.fn(),
  isFetching: false,
  status: options.error ? 'error' : options.isLoading ? 'loading' : 'success',
});

export const mockUseMutation = (mutationFn?: any) => ({
  mutate: vi.fn(),
  mutateAsync: vi.fn(),
  data: null,
  error: null,
  isLoading: false,
  isError: false,
  isSuccess: false,
  reset: vi.fn(),
  variables: undefined,
  status: 'idle' as const,
});

// Helper to mock environment variables
export const mockEnvVars = (vars: Record<string, string>) => {
  Object.entries(vars).forEach(([key, value]) => {
    vi.stubEnv(key, value);
  });
};

// Helper to wait for async operations
export const waitForAsync = () => new Promise(resolve => setTimeout(resolve, 0));

// Mock date functions for consistent testing
export const mockDate = (dateString: string) => {
  const mockDate = new Date(dateString);
  vi.setSystemTime(mockDate);
  return mockDate;
};

// Cleanup helper
export const cleanup = () => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
};

// Mock intersection observer for testing components that use it
export const mockIntersectionObserver = () => {
  const mockIntersectionObserver = vi.fn();
  mockIntersectionObserver.mockReturnValue({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  });
  
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: mockIntersectionObserver,
  });
  
  Object.defineProperty(global, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: mockIntersectionObserver,
  });
};

// Mock ResizeObserver
export const mockResizeObserver = () => {
  const mockResizeObserver = vi.fn();
  mockResizeObserver.mockReturnValue({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  });
  
  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    configurable: true,
    value: mockResizeObserver,
  });
};

// Mock window.matchMedia
export const mockMatchMedia = () => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(), // deprecated
      removeListener: vi.fn(), // deprecated
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

// Mock localStorage
export const mockLocalStorage = () => {
  const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  };
  
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
  });
  
  return localStorageMock;
};

// Mock fetch
export const mockFetch = (mockResponse: any) => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(mockResponse),
    text: () => Promise.resolve(JSON.stringify(mockResponse)),
  });
  
  return global.fetch;
};
