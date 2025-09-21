import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';

import { AuthProvider } from '../../contexts/AuthContext';
import { LoginPage } from '../../pages/auth/LoginPage';
import { SignupPage } from '../../pages/auth/SignupPage';
import { Dashboard } from '../../pages/Dashboard';
import { mockSupabaseClient, mockUser, cleanup } from '../../lib/testing/test-utils';

// Mock Supabase
vi.mock('../../integrations/supabase/client', () => ({
  supabase: mockSupabaseClient,
}));

// Mock router
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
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
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Authentication Flow Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Login Flow', () => {
    it('should complete successful login flow', async () => {
      const user = userEvent.setup();

      // Mock successful login
      mockSupabaseClient.auth.signInWithPassword.mockResolvedValue({
        data: {
          user: mockUser,
          session: {
            access_token: 'mock-token',
            refresh_token: 'mock-refresh-token',
            expires_in: 3600,
          },
        },
        error: null,
      });

      // Mock user data fetch
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      render(
        <TestWrapper>
          <LoginPage />
        </TestWrapper>
      );

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);

      // Verify API calls
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password123',
        });
      });

      // Should redirect to dashboard
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
      });
    });

    it('should handle login errors', async () => {
      const user = userEvent.setup();

      // Mock failed login
      mockSupabaseClient.auth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials' },
      });

      render(
        <TestWrapper>
          <LoginPage />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(loginButton);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/invalid login credentials/i)).toBeInTheDocument();
      });

      // Should not redirect
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('should validate form inputs', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <LoginPage />
        </TestWrapper>
      );

      const loginButton = screen.getByRole('button', { name: /sign in/i });

      // Try to submit empty form
      await user.click(loginButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/email is required/i)).toBeInTheDocument();
        expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(mockSupabaseClient.auth.signInWithPassword).not.toHaveBeenCalled();
    });

    it('should handle 2FA requirement', async () => {
      const user = userEvent.setup();

      // Mock 2FA required response
      mockSupabaseClient.auth.signInWithPassword.mockResolvedValue({
        data: {
          user: mockUser,
          session: null, // No session indicates 2FA required
        },
        error: null,
      });

      render(
        <TestWrapper>
          <LoginPage />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelLabel(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);

      // Should show 2FA form
      await waitFor(() => {
        expect(screen.getByText(/enter your 2fa code/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/verification code/i)).toBeInTheDocument();
      });
    });
  });

  describe('Signup Flow', () => {
    it('should complete successful signup flow', async () => {
      const user = userEvent.setup();

      // Mock successful signup
      mockSupabaseClient.auth.signUp.mockResolvedValue({
        data: {
          user: mockUser,
          session: null, // Email confirmation required
        },
        error: null,
      });

      render(
        <TestWrapper>
          <SignupPage />
        </TestWrapper>
      );

      // Fill in signup form
      const companyNameInput = screen.getByLabelText(/company name/i);
      const fullNameInput = screen.getByLabelText(/full name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const signupButton = screen.getByRole('button', { name: /create account/i });

      await user.type(companyNameInput, 'Test Company');
      await user.type(fullNameInput, 'John Doe');
      await user.type(emailInput, 'john@testcompany.com');
      await user.type(passwordInput, 'SecurePass123!');
      await user.type(confirmPasswordInput, 'SecurePass123!');
      await user.click(signupButton);

      // Verify API calls
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signUp).toHaveBeenCalledWith({
          email: 'john@testcompany.com',
          password: 'SecurePass123!',
          options: {
            data: {
              full_name: 'John Doe',
              company_name: 'Test Company',
            },
          },
        });
      });

      // Should show confirmation message
      await waitFor(() => {
        expect(screen.getByText(/check your email/i)).toBeInTheDocument();
      });
    });

    it('should validate password requirements', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <SignupPage />
        </TestWrapper>
      );

      const passwordInput = screen.getByLabelText(/password/i);
      const signupButton = screen.getByRole('button', { name: /create account/i });

      // Test weak password
      await user.type(passwordInput, 'weak');
      await user.click(signupButton);

      await waitFor(() => {
        expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
        expect(screen.getByText(/password must contain uppercase/i)).toBeInTheDocument();
        expect(screen.getByText(/password must contain numbers/i)).toBeInTheDocument();
        expect(screen.getByText(/password must contain special characters/i)).toBeInTheDocument();
      });
    });

    it('should validate password confirmation', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <SignupPage />
        </TestWrapper>
      );

      const passwordInput = screen.getByLabelText(/password/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const signupButton = screen.getByRole('button', { name: /create account/i });

      await user.type(passwordInput, 'SecurePass123!');
      await user.type(confirmPasswordInput, 'DifferentPass123!');
      await user.click(signupButton);

      await waitFor(() => {
        expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
      });
    });

    it('should handle duplicate email error', async () => {
      const user = userEvent.setup();

      // Mock duplicate email error
      mockSupabaseClient.auth.signUp.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'User already registered' },
      });

      render(
        <TestWrapper>
          <SignupPage />
        </TestWrapper>
      );

      const companyNameInput = screen.getByLabelText(/company name/i);
      const fullNameInput = screen.getByLabelText(/full name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const signupButton = screen.getByRole('button', { name: /create account/i });

      await user.type(companyNameInput, 'Test Company');
      await user.type(fullNameInput, 'John Doe');
      await user.type(emailInput, 'existing@testcompany.com');
      await user.type(passwordInput, 'SecurePass123!');
      await user.type(confirmPasswordInput, 'SecurePass123!');
      await user.click(signupButton);

      await waitFor(() => {
        expect(screen.getByText(/user already registered/i)).toBeInTheDocument();
      });
    });
  });

  describe('Logout Flow', () => {
    it('should complete logout flow', async () => {
      const user = userEvent.setup();

      // Mock successful logout
      mockSupabaseClient.auth.signOut.mockResolvedValue({
        error: null,
      });

      // Mock authenticated state
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Find and click logout button
      const logoutButton = screen.getByRole('button', { name: /logout/i });
      await user.click(logoutButton);

      // Should confirm logout
      if (screen.queryByText(/are you sure/i)) {
        const confirmButton = screen.getByRole('button', { name: /confirm/i });
        await user.click(confirmButton);
      }

      // Verify API call
      await waitFor(() => {
        expect(mockSupabaseClient.auth.signOut).toHaveBeenCalled();
      });

      // Should redirect to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });
  });

  describe('Protected Route Flow', () => {
    it('should redirect unauthenticated users to login', async () => {
      // Mock unauthenticated state
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should redirect to login
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });

    it('should allow authenticated users to access protected routes', async () => {
      // Mock authenticated state
      mockSupabaseClient.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      // Mock dashboard data
      mockSupabaseClient.from().select().eq().mockResolvedValue({
        data: [],
        error: null,
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should render dashboard content
      await waitFor(() => {
        expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
      });

      // Should not redirect
      expect(mockNavigate).not.toHaveBeenCalledWith('/login');
    });
  });

  describe('Session Management', () => {
    it('should handle session expiry', async () => {
      // Mock session expiry
      mockSupabaseClient.auth.onAuthStateChange.mockImplementation((callback) => {
        // Simulate session expiry
        setTimeout(() => {
          callback('SIGNED_OUT', null);
        }, 100);

        return {
          data: { subscription: { unsubscribe: vi.fn() } },
        };
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Should redirect to login after session expiry
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      }, { timeout: 200 });
    });

    it('should refresh token automatically', async () => {
      const mockRefreshToken = vi.fn().mockResolvedValue({
        data: { session: { access_token: 'new-token' } },
        error: null,
      });

      mockSupabaseClient.auth.refreshSession = mockRefreshToken;

      // Mock token refresh scenario
      mockSupabaseClient.auth.onAuthStateChange.mockImplementation((callback) => {
        setTimeout(() => {
          callback('TOKEN_REFRESHED', {
            access_token: 'new-token',
            user: mockUser,
          });
        }, 100);

        return {
          data: { subscription: { unsubscribe: vi.fn() } },
        };
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockRefreshToken).toHaveBeenCalled();
      }, { timeout: 200 });
    });
  });

  describe('Multi-tenant Authentication', () => {
    it('should handle tenant selection after login', async () => {
      const userWithMultipleTenants = {
        ...mockUser,
        user_metadata: {
          ...mockUser.user_metadata,
          tenant_id: null, // No default tenant
        },
      };

      // Mock login with multiple tenants
      mockSupabaseClient.auth.signInWithPassword.mockResolvedValue({
        data: {
          user: userWithMultipleTenants,
          session: { access_token: 'mock-token' },
        },
        error: null,
      });

      // Mock tenant list
      mockSupabaseClient.from().select().eq().mockResolvedValue({
        data: [
          { id: 'tenant-1', name: 'Company A' },
          { id: 'tenant-2', name: 'Company B' },
        ],
        error: null,
      });

      const user = userEvent.setup();

      render(
        <TestWrapper>
          <LoginPage />
        </TestWrapper>
      );

      // Complete login
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);

      // Should show tenant selection
      await waitFor(() => {
        expect(screen.getByText(/select your organization/i)).toBeInTheDocument();
        expect(screen.getByText(/company a/i)).toBeInTheDocument();
        expect(screen.getByText(/company b/i)).toBeInTheDocument();
      });

      // Select tenant
      const tenantOption = screen.getByText(/company a/i);
      await user.click(tenantOption);

      // Should update user metadata and redirect
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
      });
    });
  });
});
