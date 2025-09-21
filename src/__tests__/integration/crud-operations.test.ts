import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ReactNode } from 'react';

import { LeadsPage } from '../../pages/LeadsPage';
import { PropertiesPage } from '../../pages/PropertiesPage';
import { DealsPage } from '../../pages/DealsPage';
import { ClientsPage } from '../../pages/ClientsPage';
import { 
  createMockLead, 
  createMockProperty, 
  createMockDeal, 
  createMockClient,
  mockSupabaseClient, 
  mockUser,
  cleanup 
} from '../../lib/testing/test-utils';

// Mock Supabase
vi.mock('../../integrations/supabase/client', () => ({
  supabase: mockSupabaseClient,
}));

// Mock auth context
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
  }),
}));

// Mock router
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: 'test-id' }),
  };
});

const TestWrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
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

describe('CRUD Operations Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Leads CRUD Operations', () => {
    it('should create a new lead successfully', async () => {
      const user = userEvent.setup();
      const newLead = createMockLead({ name: 'New Lead' });

      // Mock successful creation
      mockSupabaseClient.from().insert().select().single().mockResolvedValue({
        data: newLead,
        error: null,
      });

      // Mock initial leads fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [],
        error: null,
      });

      render(
        <TestWrapper>
          <LeadsPage />
        </TestWrapper>
      );

      // Click add new lead button
      const addButton = screen.getByRole('button', { name: /add lead/i });
      await user.click(addButton);

      // Fill out the form
      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const phoneInput = screen.getByLabelText(/phone/i);
      const sourceSelect = screen.getByLabelText(/source/i);
      const submitButton = screen.getByRole('button', { name: /create lead/i });

      await user.type(nameInput, 'John Doe');
      await user.type(emailInput, 'john@example.com');
      await user.type(phoneInput, '555-123-4567');
      await user.selectOptions(sourceSelect, 'website');
      await user.click(submitButton);

      // Verify API call
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'John Doe',
            email: 'john@example.com',
            phone: '555-123-4567',
            source: 'website',
            tenant_id: mockUser.user_metadata.tenant_id,
          })
        );
      });

      // Should show success message
      await waitFor(() => {
        expect(screen.getByText(/lead created successfully/i)).toBeInTheDocument();
      });
    });

    it('should update an existing lead', async () => {
      const user = userEvent.setup();
      const existingLead = createMockLead({ id: 'lead-123', name: 'Existing Lead' });
      const updatedLead = { ...existingLead, name: 'Updated Lead' };

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [existingLead],
        error: null,
      });

      // Mock update
      mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
        data: updatedLead,
        error: null,
      });

      render(
        <TestWrapper>
          <LeadsPage />
        </TestWrapper>
      );

      // Wait for leads to load
      await waitFor(() => {
        expect(screen.getByText('Existing Lead')).toBeInTheDocument();
      });

      // Click edit button
      const editButton = screen.getByRole('button', { name: /edit/i });
      await user.click(editButton);

      // Update the name
      const nameInput = screen.getByLabelText(/name/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Lead');

      // Submit changes
      const saveButton = screen.getByRole('button', { name: /save/i });
      await user.click(saveButton);

      // Verify API call
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Updated Lead',
          })
        );
      });

      // Should show updated name
      await waitFor(() => {
        expect(screen.getByText('Updated Lead')).toBeInTheDocument();
      });
    });

    it('should delete a lead with confirmation', async () => {
      const user = userEvent.setup();
      const existingLead = createMockLead({ id: 'lead-123', name: 'Lead to Delete' });

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [existingLead],
        error: null,
      });

      // Mock delete
      mockSupabaseClient.from().delete().eq().mockResolvedValue({
        data: null,
        error: null,
      });

      render(
        <TestWrapper>
          <LeadsPage />
        </TestWrapper>
      );

      // Wait for leads to load
      await waitFor(() => {
        expect(screen.getByText('Lead to Delete')).toBeInTheDocument();
      });

      // Click delete button
      const deleteButton = screen.getByRole('button', { name: /delete/i });
      await user.click(deleteButton);

      // Confirm deletion
      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmButton);

      // Verify API call
      await waitFor(() => {
        expect(mockSupabaseClient.from().delete().eq).toHaveBeenCalledWith('id', 'lead-123');
      });

      // Should show success message
      await waitFor(() => {
        expect(screen.getByText(/lead deleted successfully/i)).toBeInTheDocument();
      });
    });

    it('should handle validation errors', async () => {
      const user = userEvent.setup();

      // Mock validation error
      mockSupabaseClient.from().insert().select().single().mockResolvedValue({
        data: null,
        error: { message: 'Email already exists' },
      });

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [],
        error: null,
      });

      render(
        <TestWrapper>
          <LeadsPage />
        </TestWrapper>
      );

      // Click add new lead button
      const addButton = screen.getByRole('button', { name: /add lead/i });
      await user.click(addButton);

      // Submit form with duplicate email
      const emailInput = screen.getByLabelText(/email/i);
      const submitButton = screen.getByRole('button', { name: /create lead/i });

      await user.type(emailInput, 'duplicate@example.com');
      await user.click(submitButton);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/email already exists/i)).toBeInTheDocument();
      });
    });
  });

  describe('Properties CRUD Operations', () => {
    it('should create a property with image upload', async () => {
      const user = userEvent.setup();
      const newProperty = createMockProperty({ title: 'New Property' });

      // Mock file upload
      const mockFile = new File(['image content'], 'property.jpg', { type: 'image/jpeg' });

      // Mock storage upload
      mockSupabaseClient.storage.from().upload.mockResolvedValue({
        data: { path: 'properties/property.jpg' },
        error: null,
      });

      // Mock property creation
      mockSupabaseClient.from().insert().select().single().mockResolvedValue({
        data: newProperty,
        error: null,
      });

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [],
        error: null,
      });

      render(
        <TestWrapper>
          <PropertiesPage />
        </TestWrapper>
      );

      // Click add property button
      const addButton = screen.getByRole('button', { name: /add property/i });
      await user.click(addButton);

      // Fill out property form
      const titleInput = screen.getByLabelText(/title/i);
      const priceInput = screen.getByLabelText(/price/i);
      const addressInput = screen.getByLabelText(/address/i);
      const fileInput = screen.getByLabelText(/images/i);
      const submitButton = screen.getByRole('button', { name: /create property/i });

      await user.type(titleInput, 'Beautiful Condo');
      await user.type(priceInput, '500000');
      await user.type(addressInput, '123 Main St');
      await user.upload(fileInput, mockFile);
      await user.click(submitButton);

      // Verify file upload
      await waitFor(() => {
        expect(mockSupabaseClient.storage.from().upload).toHaveBeenCalledWith(
          expect.stringContaining('properties/'),
          mockFile,
          expect.any(Object)
        );
      });

      // Verify property creation
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Beautiful Condo',
            price_list: 500000,
            address: '123 Main St',
            images: expect.arrayContaining([expect.stringContaining('property.jpg')]),
          })
        );
      });
    });

    it('should filter properties by type and price range', async () => {
      const user = userEvent.setup();
      const properties = [
        createMockProperty({ id: '1', type: 'condo', price_list: 400000 }),
        createMockProperty({ id: '2', type: 'house', price_list: 600000 }),
        createMockProperty({ id: '3', type: 'condo', price_list: 800000 }),
      ];

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: properties,
        error: null,
      });

      render(
        <TestWrapper>
          <PropertiesPage />
        </TestWrapper>
      );

      // Wait for properties to load
      await waitFor(() => {
        expect(screen.getAllByTestId('property-card')).toHaveLength(3);
      });

      // Apply filters
      const typeFilter = screen.getByLabelText(/property type/i);
      const minPriceInput = screen.getByLabelText(/min price/i);
      const maxPriceInput = screen.getByLabelText(/max price/i);
      const applyFiltersButton = screen.getByRole('button', { name: /apply filters/i });

      await user.selectOptions(typeFilter, 'condo');
      await user.type(minPriceInput, '300000');
      await user.type(maxPriceInput, '700000');
      await user.click(applyFiltersButton);

      // Should show filtered results (only condo under $700k)
      await waitFor(() => {
        expect(screen.getAllByTestId('property-card')).toHaveLength(1);
      });
    });
  });

  describe('Deals CRUD Operations', () => {
    it('should create a deal with lead conversion', async () => {
      const user = userEvent.setup();
      const existingLead = createMockLead({ id: 'lead-123' });
      const newDeal = createMockDeal({ title: 'Converted Deal', lead_id: 'lead-123' });

      // Mock lead fetch
      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: existingLead,
        error: null,
      });

      // Mock deal creation
      mockSupabaseClient.from().insert().select().single().mockResolvedValue({
        data: newDeal,
        error: null,
      });

      // Mock lead status update
      mockSupabaseClient.from().update().eq().mockResolvedValue({
        data: null,
        error: null,
      });

      render(
        <TestWrapper>
          <DealsPage />
        </TestWrapper>
      );

      // Click convert lead button
      const convertButton = screen.getByRole('button', { name: /convert lead/i });
      await user.click(convertButton);

      // Select lead to convert
      const leadSelect = screen.getByLabelText(/select lead/i);
      await user.selectOptions(leadSelect, 'lead-123');

      // Fill deal details
      const titleInput = screen.getByLabelText(/deal title/i);
      const valueInput = screen.getByLabelText(/deal value/i);
      const submitButton = screen.getByRole('button', { name: /create deal/i });

      await user.type(titleInput, 'Converted Deal');
      await user.type(valueInput, '500000');
      await user.click(submitButton);

      // Verify deal creation
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Converted Deal',
            deal_value: 500000,
            lead_id: 'lead-123',
            status: 'qualified',
          })
        );
      });

      // Verify lead status update
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith({
          status: 'converted',
          converted_at: expect.any(String),
        });
      });
    });

    it('should update deal pipeline stage', async () => {
      const user = userEvent.setup();
      const existingDeal = createMockDeal({ 
        id: 'deal-123', 
        title: 'Test Deal',
        pipeline_stage: 'qualification' 
      });

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [existingDeal],
        error: null,
      });

      // Mock update
      mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
        data: { ...existingDeal, pipeline_stage: 'proposal' },
        error: null,
      });

      // Mock stage history insert
      mockSupabaseClient.from().insert().mockResolvedValue({
        data: null,
        error: null,
      });

      render(
        <TestWrapper>
          <DealsPage />
        </TestWrapper>
      );

      // Wait for deal to load
      await waitFor(() => {
        expect(screen.getByText('Test Deal')).toBeInTheDocument();
      });

      // Update pipeline stage via drag and drop or dropdown
      const stageDropdown = screen.getByRole('combobox', { name: /pipeline stage/i });
      await user.selectOptions(stageDropdown, 'proposal');

      // Verify update call
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            pipeline_stage: 'proposal',
          })
        );
      });

      // Verify stage history logged
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(
          expect.objectContaining({
            deal_id: 'deal-123',
            previous_stage: 'qualification',
            new_stage: 'proposal',
            changed_by: mockUser.id,
          })
        );
      });
    });
  });

  describe('Clients CRUD Operations', () => {
    it('should create client with credit check', async () => {
      const user = userEvent.setup();
      const newClient = createMockClient({ full_name: 'New Client' });

      // Mock credit check API
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ credit_score: 750 }),
      });

      // Mock client creation
      mockSupabaseClient.from().insert().select().single().mockResolvedValue({
        data: { ...newClient, credit_score: 750 },
        error: null,
      });

      // Mock initial fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [],
        error: null,
      });

      render(
        <TestWrapper>
          <ClientsPage />
        </TestWrapper>
      );

      // Click add client button
      const addButton = screen.getByRole('button', { name: /add client/i });
      await user.click(addButton);

      // Fill client form
      const nameInput = screen.getByLabelText(/full name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const ssnInput = screen.getByLabelText(/ssn/i);
      const creditCheckbox = screen.getByLabelText(/run credit check/i);
      const submitButton = screen.getByRole('button', { name: /create client/i });

      await user.type(nameInput, 'John Smith');
      await user.type(emailInput, 'john@example.com');
      await user.type(ssnInput, '123-45-6789');
      await user.click(creditCheckbox);
      await user.click(submitButton);

      // Verify credit check API call
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/credit-check'),
          expect.objectContaining({
            method: 'POST',
            body: expect.stringContaining('123-45-6789'),
          })
        );
      });

      // Verify client creation with credit score
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(
          expect.objectContaining({
            full_name: 'John Smith',
            email: 'john@example.com',
            credit_score: 750,
          })
        );
      });
    });

    it('should handle bulk client import', async () => {
      const user = userEvent.setup();
      const csvContent = `name,email,phone,type
John Doe,john@example.com,555-1234,buyer
Jane Smith,jane@example.com,555-5678,seller`;
      
      const csvFile = new File([csvContent], 'clients.csv', { type: 'text/csv' });

      // Mock bulk insert
      mockSupabaseClient.from().insert().mockResolvedValue({
        data: null,
        error: null,
      });

      render(
        <TestWrapper>
          <ClientsPage />
        </TestWrapper>
      );

      // Click import button
      const importButton = screen.getByRole('button', { name: /import clients/i });
      await user.click(importButton);

      // Upload CSV file
      const fileInput = screen.getByLabelText(/upload csv/i);
      await user.upload(fileInput, csvFile);

      // Confirm import
      const confirmButton = screen.getByRole('button', { name: /import/i });
      await user.click(confirmButton);

      // Should show preview
      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      });

      // Confirm final import
      const finalImportButton = screen.getByRole('button', { name: /confirm import/i });
      await user.click(finalImportButton);

      // Verify bulk insert
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith([
          expect.objectContaining({
            full_name: 'John Doe',
            email: 'john@example.com',
            phone: '555-1234',
            type: 'buyer',
          }),
          expect.objectContaining({
            full_name: 'Jane Smith',
            email: 'jane@example.com',
            phone: '555-5678',
            type: 'seller',
          }),
        ]);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      const user = userEvent.setup();

      // Mock network error
      mockSupabaseClient.from().select().eq().order().mockRejectedValue(
        new Error('Network error')
      );

      render(
        <TestWrapper>
          <LeadsPage />
        </TestWrapper>
      );

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/failed to load leads/i)).toBeInTheDocument();
      });

      // Should show retry button
      const retryButton = screen.getByRole('button', { name: /retry/i });
      expect(retryButton).toBeInTheDocument();

      // Mock successful retry
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: [createMockLead()],
        error: null,
      });

      await user.click(retryButton);

      // Should load data after retry
      await waitFor(() => {
        expect(screen.queryByText(/failed to load leads/i)).not.toBeInTheDocument();
      });
    });

    it('should handle unauthorized access', async () => {
      // Mock unauthorized error
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: null,
        error: { code: '401', message: 'Unauthorized' },
      });

      render(
        <TestWrapper>
          <LeadsPage />
        </TestWrapper>
      );

      // Should redirect to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });
  });
});
