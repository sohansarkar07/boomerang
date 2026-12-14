/**
 * API client — thin wrapper over fetch with consistent error handling.
 */

const BASE = '/api';

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<{ success: true; data: T } | { success: false; error: { code: string; message: string } }> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  return res.json();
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

  getInstitutionalBalance: () => request('/institutional/balance'),

  getApprovals: () => request('/institutional/approvals'),
};
