/**
 * Organization Context
 * 
 * Manages organization membership, role-based permissions, and organization switching.
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useAuth } from './auth-context';

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export type OrganizationRole = 'ADMIN' | 'OPERATOR' | 'APPROVER' | 'VIEWER';

export interface Organization {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: OrganizationRole;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  joinedAt: string;
  user?: {
    email: string;
    name: string | null;
  };
}

export interface OrganizationMembership extends Organization {
  role: OrganizationRole;
  status: string;
}

export interface OrganizationContextValue {
  organizations: OrganizationMembership[];
  currentOrganization: OrganizationMembership | null;
  isLoading: boolean;
  error: string | null;
  switchOrganization: (organizationId: string) => void;
  createOrganization: (name: string) => Promise<Organization>;
  refreshOrganizations: () => Promise<void>;
  hasRole: (role: OrganizationRole | OrganizationRole[]) => boolean;
  isAdmin: boolean;
  isOperator: boolean;
  isApprover: boolean;
  isViewer: boolean;
}

// ══════════════════════════════════════════════════════════════════════════════
// Context
// ══════════════════════════════════════════════════════════════════════════════

const OrganizationContext = createContext<OrganizationContextValue | undefined>(undefined);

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

  const response = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  return response.json();
}

// ══════════════════════════════════════════════════════════════════════════════
// Provider
// ══════════════════════════════════════════════════════════════════════════════

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, token } = useAuth();
  const [organizations, setOrganizations] = useState<OrganizationMembership[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<OrganizationMembership | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch user's organizations
   */
  const refreshOrganizations = useCallback(async () => {
    if (!isAuthenticated || !token) {
      setOrganizations([]);
      setCurrentOrganization(null);
      return;
    }

    // Always try to load from localStorage first
    const storedOrgId = localStorage.getItem('current_organization_id');
    if (storedOrgId) {
      console.log('[org] Found cached org ID:', storedOrgId);
      // Create placeholder immediately so page can load
      const placeholderOrg: OrganizationMembership = {
        id: storedOrgId,
        name: 'orqesta',
        role: 'ADMIN',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setOrganizations([placeholderOrg]);
      setCurrentOrganization(placeholderOrg);
    }

    setIsLoading(true);
    setError(null);

    try {
      // Add timeout
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 8000)
      );
      
      const apiPromise = apiRequest<OrganizationMembership[]>('/organizations', {}, token);
      const response = await Promise.race([apiPromise, timeoutPromise]);

      if (response.success && response.data) {
        setOrganizations(response.data);
        console.log('[org] Loaded organizations from API:', response.data);

        // Update with real data
        const selectedOrg = response.data.find(org => org.id === storedOrgId) || response.data[0] || null;
        
        console.log('[org] Selected organization:', selectedOrg?.name, selectedOrg?.id);
        setCurrentOrganization(selectedOrg);
        if (selectedOrg) {
          localStorage.setItem('current_organization_id', selectedOrg.id);
        }
      } else {
        throw new Error(response.error?.message || 'Failed to fetch organizations');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load organizations';
      setError(message);
      console.error('[org] Failed to fetch organizations:', err);
      
      // Keep the placeholder if API failed
      console.log('[org] API failed, keeping placeholder org');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, token]);

  /**
   * Load organizations when authenticated
   */
  useEffect(() => {
    if (isAuthenticated) {
      refreshOrganizations();
    } else {
      setOrganizations([]);
      setCurrentOrganization(null);
      localStorage.removeItem('current_organization_id');
    }
  }, [isAuthenticated, refreshOrganizations]);

  /**
   * Switch current organization
   */
  const switchOrganization = useCallback((organizationId: string) => {
    const org = organizations.find(o => o.id === organizationId);
    if (org) {
      setCurrentOrganization(org);
      localStorage.setItem('current_organization_id', organizationId);
    } else {
      console.error('[org] Organization not found:', organizationId);
    }
  }, [organizations]);

  /**
   * Create new organization
   */
  const createOrganization = useCallback(async (name: string): Promise<Organization> => {
    if (!token) {
      throw new Error('Not authenticated');
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiRequest<{
        organization: Organization;
        membership: OrganizationMember;
      }>('/organizations', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }, token);

      if (response.success && response.data) {
        const { organization, membership } = response.data;
        console.log('[org] Organization created successfully:', organization);
        
        // Add to organizations list
        const newMembership: OrganizationMembership = {
          ...organization,
          role: membership.role,
          status: membership.status,
        };

        setOrganizations(prev => [...prev, newMembership]);
        setCurrentOrganization(newMembership);
        localStorage.setItem('current_organization_id', organization.id);
        console.log('[org] Set current organization to:', organization.id);

        return organization;
      } else {
        throw new Error(response.error?.message || 'Failed to create organization');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create organization';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  /**
   * Check if user has specific role(s)
   */
  const hasRole = useCallback((role: OrganizationRole | OrganizationRole[]): boolean => {
    if (!currentOrganization) return false;
    
    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(currentOrganization.role);
  }, [currentOrganization]);

  /**
   * Role convenience getters
   */
  const isAdmin = currentOrganization?.role === 'ADMIN';
  const isOperator = currentOrganization?.role === 'ADMIN' || currentOrganization?.role === 'OPERATOR';
  const isApprover = currentOrganization?.role === 'ADMIN' || currentOrganization?.role === 'APPROVER';
  const isViewer = !!currentOrganization; // Any role means viewer access

  const value: OrganizationContextValue = {
    organizations,
    currentOrganization,
    isLoading,
    error,
    switchOrganization,
    createOrganization,
    refreshOrganizations,
    hasRole,
    isAdmin,
    isOperator,
    isApprover,
    isViewer,
  };

  return <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>;
}

// ══════════════════════════════════════════════════════════════════════════════
// Hook
// ══════════════════════════════════════════════════════════════════════════════

export function useOrganization(): OrganizationContextValue {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error('useOrganization must be used within OrganizationProvider');
  }
  return context;
}
