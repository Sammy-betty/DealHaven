import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { useDeals, useCreateDeal, useUpdateDeal, useDeleteDeal } from '../useDeals';
import { createMockDeal, mockSupabaseClient, mockUser } from '../../lib/testing/test-utils';

// Mock the supabase client
vi.mock('../../integrations/supabase/client', () => ({
  supabase: mockSupabaseClient,
}));

// Mock the auth context
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
  }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useDeals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch deals successfully', async () => {
    const mockDeals = [
      createMockDeal({ id: 'deal-1', title: 'Deal 1' }),
      createMockDeal({ id: 'deal-2', title: 'Deal 2' }),
    ];

    mockSupabaseClient.from().select().eq().order().mockResolvedValue({
      data: mockDeals,
      error: null,
    });

    const { result } = renderHook(() => useDeals(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockDeals);
    expect(mockSupabaseClient.from).toHaveBeenCalledWith('deals');
  });

  it('should handle fetch error', async () => {
    const mockError = new Error('Failed to fetch deals');
    
    mockSupabaseClient.from().select().eq().order().mockResolvedValue({
      data: null,
      error: mockError,
    });

    const { result } = renderHook(() => useDeals(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeTruthy();
  });

  it('should filter deals by status', async () => {
    const mockDeals = [
      createMockDeal({ id: 'deal-1', status: 'qualified' }),
      createMockDeal({ id: 'deal-2', status: 'closed_won' }),
    ];

    mockSupabaseClient.from().select().eq().order().mockResolvedValue({
      data: mockDeals,
      error: null,
    });

    const { result } = renderHook(
      () => useDeals({ status: 'qualified' }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockSupabaseClient.from().select().eq).toHaveBeenCalledWith('status', 'qualified');
  });

  it('should filter deals by agent', async () => {
    const agentId = 'agent-123';
    
    mockSupabaseClient.from().select().eq().order().mockResolvedValue({
      data: [],
      error: null,
    });

    renderHook(
      () => useDeals({ agentId }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(mockSupabaseClient.from().select().eq).toHaveBeenCalledWith('assigned_agent_id', agentId);
    });
  });
});

describe('useCreateDeal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create deal successfully', async () => {
    const newDeal = createMockDeal({ title: 'New Deal' });
    
    mockSupabaseClient.from().insert().select().single().mockResolvedValue({
      data: newDeal,
      error: null,
    });

    const { result } = renderHook(() => useCreateDeal(), {
      wrapper: createWrapper(),
    });

    const dealData = {
      title: 'New Deal',
      description: 'Test deal',
      deal_value: 500000,
      client_id: 'client-123',
    };

    await result.current.mutateAsync(dealData);

    expect(mockSupabaseClient.from).toHaveBeenCalledWith('deals');
    expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith({
      ...dealData,
      tenant_id: mockUser.user_metadata.tenant_id,
      status: 'lead',
      probability: 25,
      pipeline_stage: 'initial_contact',
      created_at: expect.any(String),
      updated_at: expect.any(String),
    });
  });

  it('should handle create error', async () => {
    const mockError = new Error('Failed to create deal');
    
    mockSupabaseClient.from().insert().select().single().mockResolvedValue({
      data: null,
      error: mockError,
    });

    const { result } = renderHook(() => useCreateDeal(), {
      wrapper: createWrapper(),
    });

    const dealData = { title: 'New Deal' };

    await expect(result.current.mutateAsync(dealData)).rejects.toThrow('Failed to create deal');
  });

  it('should validate required fields', async () => {
    const { result } = renderHook(() => useCreateDeal(), {
      wrapper: createWrapper(),
    });

    await expect(result.current.mutateAsync({})).rejects.toThrow();
  });
});

describe('useUpdateDeal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should update deal successfully', async () => {
    const dealId = 'deal-123';
    const updatedDeal = createMockDeal({ id: dealId, title: 'Updated Deal' });
    
    mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
      data: updatedDeal,
      error: null,
    });

    const { result } = renderHook(() => useUpdateDeal(), {
      wrapper: createWrapper(),
    });

    const updates = { title: 'Updated Deal' };

    await result.current.mutateAsync({ id: dealId, updates });

    expect(mockSupabaseClient.from().update).toHaveBeenCalledWith({
      ...updates,
      updated_at: expect.any(String),
    });
    expect(mockSupabaseClient.from().update().eq).toHaveBeenCalledWith('id', dealId);
  });

  it('should handle update error', async () => {
    const mockError = new Error('Failed to update deal');
    
    mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
      data: null,
      error: mockError,
    });

    const { result } = renderHook(() => useUpdateDeal(), {
      wrapper: createWrapper(),
    });

    await expect(
      result.current.mutateAsync({ id: 'deal-123', updates: { title: 'Updated' } })
    ).rejects.toThrow('Failed to update deal');
  });

  it('should track status changes', async () => {
    const dealId = 'deal-123';
    const updatedDeal = createMockDeal({ id: dealId, status: 'closed_won' });
    
    mockSupabaseClient.from().update().eq().select().single().mockResolvedValue({
      data: updatedDeal,
      error: null,
    });

    // Mock status history insert
    mockSupabaseClient.from().insert().mockResolvedValue({
      data: null,
      error: null,
    });

    const { result } = renderHook(() => useUpdateDeal(), {
      wrapper: createWrapper(),
    });

    const updates = { status: 'closed_won', close_date: '2024-01-01' };

    await result.current.mutateAsync({ id: dealId, updates });

    // Should insert status change history
    expect(mockSupabaseClient.from).toHaveBeenCalledWith('deal_status_history');
    expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith({
      deal_id: dealId,
      previous_status: expect.any(String),
      new_status: 'closed_won',
      changed_by: mockUser.id,
      changed_at: expect.any(String),
    });
  });
});

describe('useDeleteDeal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should delete deal successfully', async () => {
    mockSupabaseClient.from().delete().eq().mockResolvedValue({
      data: null,
      error: null,
    });

    const { result } = renderHook(() => useDeleteDeal(), {
      wrapper: createWrapper(),
    });

    const dealId = 'deal-123';

    await result.current.mutateAsync(dealId);

    expect(mockSupabaseClient.from).toHaveBeenCalledWith('deals');
    expect(mockSupabaseClient.from().delete().eq).toHaveBeenCalledWith('id', dealId);
  });

  it('should handle delete error', async () => {
    const mockError = new Error('Failed to delete deal');
    
    mockSupabaseClient.from().delete().eq().mockResolvedValue({
      data: null,
      error: mockError,
    });

    const { result } = renderHook(() => useDeleteDeal(), {
      wrapper: createWrapper(),
    });

    await expect(result.current.mutateAsync('deal-123')).rejects.toThrow('Failed to delete deal');
  });

  it('should require confirmation for closed deals', async () => {
    // Mock getting deal info
    mockSupabaseClient.from().select().eq().single().mockResolvedValue({
      data: createMockDeal({ status: 'closed_won' }),
      error: null,
    });

    const { result } = renderHook(() => useDeleteDeal(), {
      wrapper: createWrapper(),
    });

    await expect(
      result.current.mutateAsync('deal-123')
    ).rejects.toThrow('Cannot delete closed deals without admin confirmation');
  });

  it('should soft delete instead of hard delete', async () => {
    mockSupabaseClient.from().update().eq().mockResolvedValue({
      data: null,
      error: null,
    });

    const { result } = renderHook(() => useDeleteDeal(true), {
      wrapper: createWrapper(),
    });

    const dealId = 'deal-123';

    await result.current.mutateAsync(dealId);

    // Should update with deleted flag instead of actual delete
    expect(mockSupabaseClient.from().update).toHaveBeenCalledWith({
      deleted_at: expect.any(String),
      deleted_by: mockUser.id,
    });
    expect(mockSupabaseClient.from().update().eq).toHaveBeenCalledWith('id', dealId);
  });
});
