import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ReactNode } from 'react';

import { DealDetailsPage } from '../../pages/DealDetailsPage';
import { DealsPage } from '../../pages/DealsPage';
import { 
  createMockDeal, 
  createMockClient,
  createMockProperty,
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
    useParams: () => ({ id: 'deal-123' }),
  };
});

// Mock file system for document uploads
global.File = class MockFile {
  constructor(public content: string[], public name: string, public options: any) {}
} as any;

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

describe('Deal Close Flow Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Deal Close Workflow', () => {
    it('should complete full deal closing process', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        id: 'deal-123', 
        status: 'under_contract',
        pipeline_stage: 'contract_negotiation',
        deal_value: 750000 
      });
      const mockClient = createMockClient({ id: 'client-456' });
      const mockProperty = createMockProperty({ id: 'property-789' });

      // Mock initial deal fetch
      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      // Mock client and property data
      mockSupabaseClient.from().select().eq().mockResolvedValueOnce({
        data: [mockClient],
        error: null,
      }).mockResolvedValueOnce({
        data: [mockProperty],
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/deal-123/i)).toBeInTheDocument();
      });

      // Step 1: Move to closing phase
      const moveToClosingButton = screen.getByRole('button', { name: /move to closing/i });
      await user.click(moveToClosingButton);

      // Mock pipeline stage update
      mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
        data: { ...mockDeal, pipeline_stage: 'closing' },
        error: null,
      });

      // Step 2: Upload closing documents
      const uploadButton = screen.getByRole('button', { name: /upload documents/i });
      await user.click(uploadButton);

      const fileInput = screen.getByLabelText(/contract documents/i);
      const contractFile = new File(['contract content'], 'purchase_agreement.pdf', { type: 'application/pdf' });
      
      // Mock file upload
      mockSupabaseClient.storage.from().upload.mockResolvedValue({
        data: { path: 'deals/deal-123/purchase_agreement.pdf' },
        error: null,
      });

      await user.upload(fileInput, contractFile);

      // Step 3: Schedule closing date
      const closingDateInput = screen.getByLabelText(/closing date/i);
      await user.type(closingDateInput, '2024-02-15');

      // Step 4: Add final commission details
      const commissionInput = screen.getByLabelText(/final commission/i);
      await user.clear(commissionInput);
      await user.type(commissionInput, '45000');

      // Step 5: Complete closing
      const completeClosingButton = screen.getByRole('button', { name: /complete closing/i });

      // Mock successful closing
      mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
        data: { 
          ...mockDeal, 
          status: 'closed_won',
          pipeline_stage: 'closed',
          close_date: '2024-02-15',
          final_commission: 45000
        },
        error: null,
      });

      // Mock commission record creation
      mockSupabaseClient.from().insert().mockResolvedValue({
        data: null,
        error: null,
      });

      // Mock activity log creation
      mockSupabaseClient.from().insert().mockResolvedValue({
        data: null,
        error: null,
      });

      await user.click(completeClosingButton);

      // Verify closing completion
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'closed_won',
            pipeline_stage: 'closed',
            close_date: '2024-02-15',
            final_commission: 45000,
            closed_by: mockUser.id,
          })
        );
      });

      // Verify commission record created
      await waitFor(() => {
        expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(
          expect.objectContaining({
            deal_id: 'deal-123',
            agent_id: mockUser.id,
            commission_amount: 45000,
            commission_percentage: expect.any(Number),
            status: 'earned',
          })
        );
      });

      // Verify success message
      await waitFor(() => {
        expect(screen.getByText(/deal closed successfully/i)).toBeInTheDocument();
      });
    });

    it('should handle closing checklist validation', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        status: 'under_contract',
        pipeline_stage: 'contract_negotiation' 
      });

      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      // Try to complete closing without required items
      const completeClosingButton = screen.getByRole('button', { name: /complete closing/i });
      await user.click(completeClosingButton);

      // Should show validation errors for missing checklist items
      await waitFor(() => {
        expect(screen.getByText(/closing checklist incomplete/i)).toBeInTheDocument();
        expect(screen.getByText(/upload purchase agreement/i)).toBeInTheDocument();
        expect(screen.getByText(/set closing date/i)).toBeInTheDocument();
        expect(screen.getByText(/verify financing/i)).toBeInTheDocument();
      });

      // Complete checklist items one by one
      const purchaseAgreementCheckbox = screen.getByRole('checkbox', { name: /purchase agreement uploaded/i });
      const financingCheckbox = screen.getByRole('checkbox', { name: /financing verified/i });
      const inspectionCheckbox = screen.getByRole('checkbox', { name: /inspection completed/i });
      const titleCheckbox = screen.getByRole('checkbox', { name: /title clear/i });

      await user.click(purchaseAgreementCheckbox);
      await user.click(financingCheckbox);
      await user.click(inspectionCheckbox);
      await user.click(titleCheckbox);

      // Now closing should be allowed
      await user.click(completeClosingButton);

      // Should not show validation errors anymore
      await waitFor(() => {
        expect(screen.queryByText(/closing checklist incomplete/i)).not.toBeInTheDocument();
      });
    });

    it('should handle closing with contingencies', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        status: 'under_contract',
        pipeline_stage: 'due_diligence',
        contingencies: ['inspection', 'financing', 'appraisal']
      });

      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      // Should show contingencies section
      expect(screen.getByText(/active contingencies/i)).toBeInTheDocument();
      expect(screen.getByText(/inspection contingency/i)).toBeInTheDocument();
      expect(screen.getByText(/financing contingency/i)).toBeInTheDocument();
      expect(screen.getByText(/appraisal contingency/i)).toBeInTheDocument();

      // Remove contingencies one by one
      const inspectionRemoveButton = screen.getByRole('button', { name: /remove inspection contingency/i });
      const financingRemoveButton = screen.getByRole('button', { name: /remove financing contingency/i });
      const appraisalRemoveButton = screen.getByRole('button', { name: /remove appraisal contingency/i });

      // Mock contingency updates
      mockSupabaseClient.from().update().eq().mockResolvedValue({
        data: null,
        error: null,
      });

      await user.click(inspectionRemoveButton);
      await user.click(financingRemoveButton);
      await user.click(appraisalRemoveButton);

      // Verify contingency removal API calls
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            contingencies: [],
          })
        );
      });

      // Should show all contingencies satisfied message
      await waitFor(() => {
        expect(screen.getByText(/all contingencies satisfied/i)).toBeInTheDocument();
      });
    });

    it('should calculate closing costs and commissions accurately', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        deal_value: 800000,
        commission_rate: 0.06,
        status: 'under_contract'
      });

      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      // Should display calculated values
      await waitFor(() => {
        expect(screen.getByText(/\$48,000\.00/)).toBeInTheDocument(); // Total commission (800k * 6%)
        expect(screen.getByText(/\$24,000\.00/)).toBeInTheDocument(); // Agent split (50%)
      });

      // Update commission rate
      const commissionRateInput = screen.getByLabelText(/commission rate/i);
      await user.clear(commissionRateInput);
      await user.type(commissionRateInput, '5.5');

      // Should recalculate automatically
      await waitFor(() => {
        expect(screen.getByText(/\$44,000\.00/)).toBeInTheDocument(); // New total (800k * 5.5%)
        expect(screen.getByText(/\$22,000\.00/)).toBeInTheDocument(); // New agent split
      });

      // Add closing costs
      const closingCostsButton = screen.getByRole('button', { name: /add closing costs/i });
      await user.click(closingCostsButton);

      const titleInsuranceInput = screen.getByLabelText(/title insurance/i);
      const escrowFeesInput = screen.getByLabelText(/escrow fees/i);
      const recordingFeesInput = screen.getByLabelText(/recording fees/i);

      await user.type(titleInsuranceInput, '2500');
      await user.type(escrowFeesInput, '1800');
      await user.type(recordingFeesInput, '300');

      // Should calculate total closing costs
      await waitFor(() => {
        expect(screen.getByText(/\$4,600\.00/)).toBeInTheDocument(); // Total closing costs
      });
    });

    it('should handle failed deal closing', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        status: 'under_contract',
        pipeline_stage: 'closing' 
      });

      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      // Click deal fell through button
      const dealFellThroughButton = screen.getByRole('button', { name: /deal fell through/i });
      await user.click(dealFellThroughButton);

      // Should show reason selection
      expect(screen.getByText(/reason for deal failure/i)).toBeInTheDocument();

      const reasonSelect = screen.getByLabelText(/failure reason/i);
      const notesInput = screen.getByLabelText(/additional notes/i);
      const confirmButton = screen.getByRole('button', { name: /confirm deal failure/i });

      await user.selectOptions(reasonSelect, 'financing_fell_through');
      await user.type(notesInput, 'Client could not secure financing due to credit issues');
      
      // Mock deal failure update
      mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
        data: { 
          ...mockDeal, 
          status: 'closed_lost',
          pipeline_stage: 'closed',
          failure_reason: 'financing_fell_through',
          failure_notes: 'Client could not secure financing due to credit issues'
        },
        error: null,
      });

      await user.click(confirmButton);

      // Verify deal failure recorded
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'closed_lost',
            pipeline_stage: 'closed',
            failure_reason: 'financing_fell_through',
            failure_notes: 'Client could not secure financing due to credit issues',
            closed_date: expect.any(String),
          })
        );
      });

      // Should show failure confirmation
      await waitFor(() => {
        expect(screen.getByText(/deal marked as closed-lost/i)).toBeInTheDocument();
      });
    });

    it('should generate closing documents and reports', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        status: 'closed_won',
        deal_value: 650000,
        final_commission: 39000
      });

      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      // Should show document generation options
      expect(screen.getByRole('button', { name: /generate closing statement/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /generate commission report/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /download all documents/i })).toBeInTheDocument();

      const generateClosingStatementButton = screen.getByRole('button', { name: /generate closing statement/i });
      
      // Mock document generation
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['PDF content'])),
        headers: new Headers({
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="closing_statement.pdf"'
        }),
      });

      // Mock URL.createObjectURL
      global.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
      
      await user.click(generateClosingStatementButton);

      // Verify document generation API call
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/documents/generate-closing-statement', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dealId: 'deal-123' }),
        });
      });

      // Should show download success
      await waitFor(() => {
        expect(screen.getByText(/closing statement generated/i)).toBeInTheDocument();
      });
    });

    it('should handle deal re-opening after closing', async () => {
      const user = userEvent.setup();
      const mockDeal = createMockDeal({ 
        status: 'closed_won',
        pipeline_stage: 'closed',
        close_date: '2024-01-15'
      });

      mockSupabaseClient.from().select().eq().single().mockResolvedValue({
        data: mockDeal,
        error: null,
      });

      render(
        <TestWrapper>
          <DealDetailsPage />
        </TestWrapper>
      );

      // Should show re-open option for admin users
      const reopenButton = screen.getByRole('button', { name: /reopen deal/i });
      await user.click(reopenButton);

      // Should show confirmation dialog
      expect(screen.getByText(/are you sure you want to reopen this deal/i)).toBeInTheDocument();
      
      const reasonInput = screen.getByLabelText(/reason for reopening/i);
      const confirmReopenButton = screen.getByRole('button', { name: /confirm reopen/i });

      await user.type(reasonInput, 'Client requested changes to commission split');
      
      // Mock deal reopen
      mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
        data: { 
          ...mockDeal, 
          status: 'under_contract',
          pipeline_stage: 'closing',
          reopen_reason: 'Client requested changes to commission split',
          reopened_by: mockUser.id,
          reopened_at: expect.any(String),
        },
        error: null,
      });

      await user.click(confirmReopenButton);

      // Verify reopen API call
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'under_contract',
            pipeline_stage: 'closing',
            reopen_reason: 'Client requested changes to commission split',
            reopened_by: mockUser.id,
          })
        );
      });

      // Should show reopen success
      await waitFor(() => {
        expect(screen.getByText(/deal reopened successfully/i)).toBeInTheDocument();
      });
    });
  });

  describe('Bulk Deal Operations', () => {
    it('should handle bulk deal closing', async () => {
      const user = userEvent.setup();
      const mockDeals = [
        createMockDeal({ id: 'deal-1', status: 'under_contract' }),
        createMockDeal({ id: 'deal-2', status: 'under_contract' }),
        createMockDeal({ id: 'deal-3', status: 'under_contract' }),
      ];

      // Mock deals fetch
      mockSupabaseClient.from().select().eq().order().mockResolvedValue({
        data: mockDeals,
        error: null,
      });

      render(
        <TestWrapper>
          <DealsPage />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getAllByTestId('deal-card')).toHaveLength(3);
      });

      // Select multiple deals
      const checkboxes = screen.getAllByRole('checkbox', { name: /select deal/i });
      await user.click(checkboxes[0]);
      await user.click(checkboxes[1]);

      // Should show bulk actions
      expect(screen.getByRole('button', { name: /bulk close deals/i })).toBeInTheDocument();

      const bulkCloseButton = screen.getByRole('button', { name: /bulk close deals/i });
      await user.click(bulkCloseButton);

      // Should show bulk close dialog
      expect(screen.getByText(/close 2 selected deals/i)).toBeInTheDocument();

      const closeDateInput = screen.getByLabelText(/closing date/i);
      const confirmBulkCloseButton = screen.getByRole('button', { name: /confirm bulk close/i });

      await user.type(closeDateInput, '2024-02-20');

      // Mock bulk update
      mockSupabaseClient.from().update().in().mockResolvedValue({
        data: null,
        error: null,
      });

      await user.click(confirmBulkCloseButton);

      // Verify bulk update API call
      await waitFor(() => {
        expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'closed_won',
            close_date: '2024-02-20',
          })
        );
        expect(mockSupabaseClient.from().update().in).toHaveBeenCalledWith('id', ['deal-1', 'deal-2']);
      });

      // Should show success message
      await waitFor(() => {
        expect(screen.getByText(/2 deals closed successfully/i)).toBeInTheDocument();
      });
    });
  });

  describe('Closing Analytics', () => {
    it('should display closing metrics and trends', async () => {
      const user = userEvent.setup();

      // Mock analytics data
      mockSupabaseClient.from().select().mockResolvedValueOnce({
        data: [
          { month: '2024-01', closed_deals: 5, total_volume: 2500000 },
          { month: '2024-02', closed_deals: 8, total_volume: 4200000 },
        ],
        error: null,
      });

      render(
        <TestWrapper>
          <DealsPage />
        </TestWrapper>
      );

      // Click analytics tab
      const analyticsTab = screen.getByRole('tab', { name: /analytics/i });
      await user.click(analyticsTab);

      // Should show closing metrics
      await waitFor(() => {
        expect(screen.getByText(/closing rate/i)).toBeInTheDocument();
        expect(screen.getByText(/average days to close/i)).toBeInTheDocument();
        expect(screen.getByText(/total closed volume/i)).toBeInTheDocument();
      });

      // Should display charts
      expect(screen.getByTestId('closing-trends-chart')).toBeInTheDocument();
      expect(screen.getByTestId('pipeline-conversion-chart')).toBeInTheDocument();
    });
  });
});
