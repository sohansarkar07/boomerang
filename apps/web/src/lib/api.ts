/**
 * API client — thin wrapper over fetch with consistent error handling.
 * Now includes authentication token and organization context.
 */

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Log the API base URL on startup (helps with debugging deployment issues)
console.log('[api] Using API base URL:', BASE);
console.log('[api] Environment:', import.meta.env.MODE);

if (typeof window !== 'undefined') {
  // Make BASE available in browser console for debugging
  (window as any).__API_BASE__ = BASE;
}

interface RequestOptions extends RequestInit {
  token?: string | null;
  organizationId?: string | null;
}

async function request<T>(
  path: string,
  options?: RequestOptions,
): Promise<{ success: true; data: T } | { success: false; error: { code: string; message: string } }> {
  const { token, organizationId, ...fetchOptions } = options || {};
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Merge any existing headers
  if (fetchOptions?.headers) {
    Object.assign(headers, fetchOptions.headers);
  }

  // Add authorization header if token provided
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Add organization context if provided
  if (organizationId) {
    headers['X-Organization-Id'] = organizationId;
  }

  try {
    const res = await fetch(`${BASE}/api${path}`, {
      ...fetchOptions,
      headers,
      credentials: 'include',
    });

    // Handle 401 - unauthorized (invalid/expired token)
    if (res.status === 401) {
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
          message: 'Session expired',
        },
      };
    }

    return res.json();
  } catch (error) {
    console.error('[api] Request error:', path, error);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: error instanceof Error ? error.message : 'Network error',
      },
    };
  }
}

export const api = {
  parseQr: (qrString: string) =>
    request('/payments/parse-qr', {
      method: 'POST',
      body: JSON.stringify({ qrString }),
    }),

  quote: (body: { qrString: string; vndAmount: number; payerWalletAddress: string }) =>
    request('/payments/quote', { method: 'POST', body: JSON.stringify(body) }),

  createPayment: (body: unknown) =>
    request('/payments', { method: 'POST', body: JSON.stringify(body) }),

  getPayment: (id: string) => request(`/payments/${id}`),

  getTimeline: (id: string) => request(`/payments/${id}/timeline`),

  getEscrowInstructions: (id: string, type: 'deposit' | 'refund' = 'deposit') =>
    request(`/payments/${id}/escrow-instructions?type=${type}`),

  confirmEscrow: (id: string, body: { stellarTxHash: string; ledgerSequence?: number }) =>
    request(`/payments/${id}/confirm`, { method: 'POST', body: JSON.stringify(body) }),

  checkStatus: (id: string) =>
    request(`/payments/${id}/check`, { method: 'POST' }),

  refund: (id: string, refundTxHash: string) =>
    request(`/payments/${id}/refund`, {
      method: 'POST',
      body: JSON.stringify({ refundTxHash }),
    }),

  retry: (id: string, body?: { correctedAccountNumber?: string; correctedBankBin?: string }) =>
    request(`/payments/${id}/retry`, { method: 'POST', body: JSON.stringify(body ?? {}) }),

  listPayments: (walletAddress: string) =>
    request(`/payments?walletAddress=${encodeURIComponent(walletAddress)}`),

  getDashboard: (walletAddress?: string) => {
    const q = walletAddress ? `?walletAddress=${encodeURIComponent(walletAddress)}` : '';
    return request(`/analytics/dashboard${q}`);
  },

  getPassport: (paymentId: string) =>
    request(`/passports/payments/${paymentId}/passport`),

  verifyPassport: (hash: string) =>
    request(`/passports/${hash}/verify`),

  // Institutional treasury endpoints - require auth and organization
  getInstitutionalBalance: (token: string, organizationId: string) => 
    request('/institutional/balance', { token, organizationId }),

  getApprovals: (token: string, organizationId: string) => 
    request('/institutional/approvals', { token, organizationId }),

  // MPC Wallet endpoints
  createMpcWallet: (name: string, token: string, organizationId: string) =>
    request('/mpc-wallets', {
      method: 'POST',
      body: JSON.stringify({ name }),
      token,
      organizationId,
    }),

  listMpcWallets: (token: string, organizationId: string) =>
    request('/mpc-wallets', { token, organizationId }),

  checkMpcCapabilities: (token: string, organizationId: string) =>
    request('/mpc-wallets/capabilities', { token, organizationId }),

  getMpcWallet: (id: string, token: string, organizationId: string) =>
    request(`/mpc-wallets/${id}`, { token, organizationId }),

  getMpcWalletBalance: (id: string, token: string, organizationId: string) =>
    request(`/mpc-wallets/${id}/balance`, { token, organizationId }),

  createWithdrawal: (
    walletId: string,
    body: { asset: string; amount: string; recipientAddress: string; paymentId?: string; notes?: string },
    token: string,
    organizationId: string
  ) =>
    request(`/mpc-wallets/${walletId}/withdrawals`, {
      method: 'POST',
      body: JSON.stringify(body),
      token,
      organizationId,
    }),

  // Sync existing Fystack wallets to database
  syncMpcWallets: (token: string, organizationId: string) =>
    request('/mpc-wallets/sync', {
      method: 'POST',
      token,
      organizationId,
    }),

  // Debug endpoint to check contract status
  getContractStatus: () =>
    request('/payments/contract-status'),
};
