/**
 * Organization Selector Component
 * 
 * Dropdown to switch between organizations with backend verification.
 */

import { useState, useRef, useEffect } from 'react';
import { useOrganization } from '../lib/organization-context';
import { cn } from '../lib/cn';

export function OrganizationSelector() {
  const {
    organizations,
    currentOrganization,
    switchOrganization,
    isLoading,
  } = useOrganization();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  if (isLoading || organizations.length === 0) {
    return null;
  }

  // Don't show selector if user only has one organization
  if (organizations.length === 1) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50">
        <svg
          className="w-5 h-5 text-gray-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
        <span className="text-sm font-medium text-gray-700">
          {currentOrganization?.name}
        </span>
      </div>
    );
  }

  const handleSwitch = (organizationId: string) => {
    switchOrganization(organizationId);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      {/* Selector Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg',
          'border border-gray-300 bg-white',
          'hover:bg-gray-50 transition-colors',
          'focus:ring-2 focus:ring-blue-500 focus:border-transparent',
          isOpen && 'ring-2 ring-blue-500 border-transparent'
        )}
      >
        <svg
          className="w-5 h-5 text-gray-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
        <span className="text-sm font-medium text-gray-900">
          {currentOrganization?.name || 'Select Organization'}
        </span>
        <svg
          className={cn(
            'w-4 h-4 text-gray-500 transition-transform',
            isOpen && 'rotate-180'
          )}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50">
          <div className="px-3 py-2 border-b border-gray-100">
            <div className="text-xs font-medium text-gray-500">
              Switch Organization
            </div>
          </div>

          <div className="py-1 max-h-64 overflow-y-auto">
            {organizations.map((org) => {
              const isSelected = org.id === currentOrganization?.id;

              return (
                <button
                  key={org.id}
                  onClick={() => handleSwitch(org.id)}
                  className={cn(
                    'w-full px-4 py-2.5 text-left',
                    'hover:bg-gray-50 transition-colors',
                    'flex items-center justify-between gap-3',
                    isSelected && 'bg-blue-50'
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <div
                      className={cn(
                        'text-sm font-medium truncate',
                        isSelected ? 'text-blue-900' : 'text-gray-900'
                      )}
                    >
                      {org.name}
                    </div>
                    <div
                      className={cn(
                        'text-xs mt-0.5',
                        isSelected ? 'text-blue-700' : 'text-gray-500'
                      )}
                    >
                      {org.role}
                    </div>
                  </div>

                  {isSelected && (
                    <svg
                      className="w-5 h-5 text-blue-600 flex-shrink-0"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
