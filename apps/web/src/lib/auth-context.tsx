/**
 * Authentication Context
 * 
 * Centralized authentication state management with session validation.
 * Integrates with backend session-based authentication.
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface User {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  clearError: () => void;
}

// ══════════════════════════════════════════════════════════════════════════════
// Context
// ══════════════════════════════════════════════════════════════════════════════

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ══════════════════════════════════════════════════════════════════════════════
// API Client
// ══════════════════════════════════════════════════════════════════════════════

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

async function apiRequest<T>(
  path: string,
  options?: RequestInit,
  token?: string | null
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Merge existing headers
  if (options?.headers) {
    Object.assign(headers, options.headers);
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    // Handle 401 - invalid token
    if (response.status === 401) {
      console.warn('[api] 401 Unauthorized - clearing session');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('current_organization_id');
      
      // Redirect to login if not already there
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
      
      return {
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Session expired. Please login again.',
        },
      };
    }

    return response.json();
  } catch (error) {
    console.error('[api] Request failed:', path, error);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Network request failed',
      },
    };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Provider
// ══════════════════════════════════════════════════════════════════════════════

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  /**
   * Validate existing session on mount
   */
  const refreshSession = useCallback(async () => {
    try {
      // Try to get current user from backend
      const storedToken = localStorage.getItem('auth_token');
      
      if (!storedToken) {
        // No token - user not logged in
        setState({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
        return;
      }

      // Add timeout to prevent hanging
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Session validation timeout')), 5000)
      );
      
      const apiPromise = apiRequest<User>('/auth/me', {}, storedToken);
      const response = await Promise.race([apiPromise, timeoutPromise]);

      if (response.success && response.data) {
        setState({
          user: response.data,
          token: storedToken,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      } else {
        // Session invalid - clear local state
        console.warn('[auth] Invalid session, clearing token');
        localStorage.removeItem('auth_token');
        setState({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
      }
    } catch (error) {
      console.error('[auth] Session refresh failed:', error);
      // Clear token on any error (timeout, network, etc)
      localStorage.removeItem('auth_token');
      setState({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  }, []);

  /**
   * Initial session validation
   */
  useEffect(() => {
    // Add a safety timeout - if auth check takes too long, assume failure
    const safetyTimeout = setTimeout(() => {
      console.warn('[auth] Session validation timeout - clearing auth');
      localStorage.removeItem('auth_token');
      setState({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }, 8000);

    refreshSession().finally(() => clearTimeout(safetyTimeout));
  }, [refreshSession]);

  /**
   * Login user
   */
  const login = useCallback(async (email: string, password: string) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await apiRequest<{
        user: User;
        token: string;
        expiresAt: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (response.success && response.data) {
        const { user, token } = response.data;
        
        // Store token in localStorage (persists across page closes)
        localStorage.setItem('auth_token', token);

        setState({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      } else {
        throw new Error(response.error?.message || 'Login failed');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: message,
      }));
      throw error;
    }
  }, []);

  /**
   * Register new user
   */
  const register = useCallback(async (email: string, password: string, name?: string) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await apiRequest<{
        user: User;
        token: string;
        expiresAt: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, name }),
      });

      if (response.success && response.data) {
        const { user, token } = response.data;
        
        // Store token in localStorage
        localStorage.setItem('auth_token', token);

        setState({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      } else {
        throw new Error(response.error?.message || 'Registration failed');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: message,
      }));
      throw error;
    }
  }, []);

  /**
   * Logout user
   */
  const logout = useCallback(async () => {
    try {
      // Call backend logout endpoint with timeout
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Logout timeout')), 3000)
      );
      
      const logoutPromise = apiRequest('/auth/logout', {
        method: 'POST',
      }, state.token);

      await Promise.race([logoutPromise, timeoutPromise]);
    } catch (error) {
      console.error('[auth] Logout error:', error);
      // Continue to clear local state even if API call fails
    } finally {
      // Clear local state regardless of backend response
      localStorage.removeItem('auth_token');
      setState({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  }, [state.token]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    register,
    logout,
    refreshSession,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ══════════════════════════════════════════════════════════════════════════════
// Hook
// ══════════════════════════════════════════════════════════════════════════════

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    // In production, return a default unauthenticated state instead of throwing
    if (import.meta.env.PROD) {
      console.error('[useAuth] Called outside AuthProvider - returning default state');
      return {
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: 'Auth context not available',
        login: async () => { throw new Error('Auth not initialized'); },
        register: async () => { throw new Error('Auth not initialized'); },
        logout: async () => { throw new Error('Auth not initialized'); },
        refreshSession: async () => { throw new Error('Auth not initialized'); },
        clearError: () => {},
      };
    }
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
