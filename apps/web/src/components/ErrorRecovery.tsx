/**
 * Error Recovery Component
 * 
 * Shows when app is in a bad state with quick recovery options
 */

import { AlertTriangle } from 'lucide-react';

interface ErrorRecoveryProps {
  title?: string;
  message?: string;
  onReset?: () => void;
}

export function ErrorRecovery({ 
  title = 'Something went wrong',
  message = 'The application encountered an error. Try one of these recovery options:',
  onReset 
}: ErrorRecoveryProps) {
  
  const handleClearSession = () => {
    sessionStorage.clear();
    localStorage.removeItem('current_organization_id');
    window.location.href = '/login';
  };

  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8 text-red-600" />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
        <p className="text-sm text-gray-600 mb-6">{message}</p>

        <div className="space-y-3">
          <button
            onClick={handleClearSession}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Clear Session & Login Again
          </button>

          <button
            onClick={handleReload}
            className="w-full px-4 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
          >
            Reload Page
          </button>

          <button
            onClick={handleGoHome}
            className="w-full px-4 py-3 bg-white text-gray-700 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            Go to Home
          </button>

          {onReset && (
            <button
              onClick={onReset}
              className="w-full px-4 py-3 bg-white text-gray-700 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              Try Again
            </button>
          )}
        </div>

        <div className="mt-6 p-3 bg-blue-50 rounded-lg text-left">
          <p className="text-xs text-blue-800">
            <strong>Note:</strong> "Clear Session & Login Again" will log you out and clear all cached data. 
            This usually fixes authentication issues.
          </p>
        </div>
      </div>
    </div>
  );
}
