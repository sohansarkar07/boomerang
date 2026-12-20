/**
 * Protected Route Component
 * 
 * Enforces authentication and organization membership for protected pages.
 */

import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth-context';
import { useOrganization } from '../lib/organization-context';

interface ProtectedRouteProps {
  children: ReactNode;
  requireOrganization?: boolean;
}

export function ProtectedRoute({ children, requireOrganization = false }: ProtectedRouteProps) {
  const location = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { currentOrganization, isLoading: orgLoading, organizations } = useOrganization();

  // Show loading state while checking authentication (max 5 seconds)
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg
            className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <p className="text-sm text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If organization is required, check organization membership
  if (requireOrganization) {
    // Show loading while organizations are being fetched
    if (orgLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
          <div className="text-center">
            <svg
              className="animate-spin h-8 w-8 mx-auto mb-4"
              style={{ color: '#111' }}
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-sm" style={{ color: '#111' }}>Loading organizations...</p>
          </div>
        </div>
      );
    }

    // REMOVED: Don't redirect to onboarding automatically
    // Let the user navigate manually if they truly need to create an org
    
    // If we have organizations but no current org is selected, wait a moment
    if (!orgLoading && organizations.length > 0 && !currentOrganization) {
      console.log('[ProtectedRoute] Organizations exist but none selected, waiting...');
      // This should not happen, but if it does, show loading briefly
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
          <div className="text-center">
            <svg
              className="animate-spin h-8 w-8 mx-auto mb-4"
              style={{ color: '#111' }}
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-sm" style={{ color: '#111' }}>Setting up organization...</p>
          </div>
        </div>
      );
    }
  }

  // User is authenticated and has required organization membership
  return <>{children}</>;
}
