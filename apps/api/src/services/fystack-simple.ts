/**
 * Simple Fystack HTTP API Integration
 * 
 * Uses direct HTTP calls with API key authentication instead of SDK
 */

export interface FystackWallet {
  wallet_id: string;
  name: string;
  wallet_type: string;
  created_at?: string;
}

export class SimpleFystackClient {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.FYSTACK_API_KEY || '';
    // Try different possible base URLs
    this.baseUrl = process.env.FYSTACK_BASE_URL || 'https://api.enterprise-sandbox.fystack.io';

    if (!this.apiKey) {
      throw new Error('FYSTACK_API_KEY not configured');
    }

    console.log('[fystack-simple] Initialized with API key:', this.apiKey.substring(0, 8) + '...');
    console.log('[fystack-simple] Base URL:', this.baseUrl);
  }

  /**
   * List all wallets using simple HTTP request
   */
  async listWallets(): Promise<FystackWallet[]> {
    console.log('[fystack-simple] Listing wallets...');
    
    // Try multiple possible endpoints
    const possibleEndpoints = [
      `/api/v1/wallets`,
      `/v1/wallets`,
      `/wallets`,
      `/api/wallets`,
    ];

    for (const endpoint of possibleEndpoints) {
      const url = `${this.baseUrl}${endpoint}`;
      console.log('[fystack-simple] Trying endpoint:', url);
      
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        });

        console.log('[fystack-simple] Response status:', response.status);
        console.log('[fystack-simple] Response content-type:', response.headers.get('content-type'));
        
        // Get response as text first to see what we're getting
        const responseText = await response.text();
        console.log('[fystack-simple] Response body length:', responseText.length);
        console.log('[fystack-simple] Response body (first 500 chars):', responseText.substring(0, 500));

        if (!response.ok) {
          console.warn('[fystack-simple] Endpoint failed:', endpoint, response.status);
          if (endpoint === possibleEndpoints[possibleEndpoints.length - 1]) {
            // Last endpoint, throw error
            throw new Error(`Fystack API error: ${response.status} - ${responseText}`);
          }
          continue; // Try next endpoint
        }

        // Try to parse as JSON
        let data;
        try {
          data = responseText ? JSON.parse(responseText) : {};
          console.log('[fystack-simple] Parsed JSON successfully');
          console.log('[fystack-simple] Response structure:', Object.keys(data));
        } catch (parseError) {
          console.error('[fystack-simple] Failed to parse JSON:', parseError);
          console.error('[fystack-simple] Raw response:', responseText);
          if (endpoint === possibleEndpoints[possibleEndpoints.length - 1]) {
            throw new Error(`Invalid JSON response from Fystack API: ${parseError}`);
          }
          continue; // Try next endpoint
        }
        
        // Handle different response formats
        let wallets: FystackWallet[] = [];
        if (Array.isArray(data)) {
          console.log('[fystack-simple] Response is array, length:', data.length);
          wallets = data;
        } else if (data.wallets && Array.isArray(data.wallets)) {
          console.log('[fystack-simple] Response has wallets array, length:', data.wallets.length);
          wallets = data.wallets;
        } else if (data.data && Array.isArray(data.data)) {
          console.log('[fystack-simple] Response has data array, length:', data.data.length);
          wallets = data.data;
        } else if (data.items && Array.isArray(data.items)) {
          console.log('[fystack-simple] Response has items array, length:', data.items.length);
          wallets = data.items;
        } else {
          console.warn('[fystack-simple] Unexpected response format:', data);
          if (endpoint === possibleEndpoints[possibleEndpoints.length - 1]) {
            return [];
          }
          continue; // Try next endpoint
        }

        // Success! Return the wallets
        console.log('[fystack-simple] Successfully fetched', wallets.length, 'wallets');
        return wallets;
        
      } catch (error) {
        console.error('[fystack-simple] Error with endpoint', endpoint, ':', error);
        if (endpoint === possibleEndpoints[possibleEndpoints.length - 1]) {
          throw error;
        }
        continue; // Try next endpoint
      }
    }

    throw new Error('All Fystack API endpoints failed');
  }

  /**
   * Create a new wallet
   */
  async createWallet(name: string): Promise<{ wallet_id: string }> {
    console.log('[fystack-simple] Creating wallet:', name);
    
    try {
      const response = await fetch(`${this.baseUrl}/v1/wallets`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          wallet_type: 'MPC',
          wallet_purpose: 'General',
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[fystack-simple] Create wallet failed:', response.status, errorText);
        
        // Parse error message
        try {
          const errorJson = JSON.parse(errorText);
          if (errorJson.message || errorJson.error) {
            throw new Error(errorJson.message || errorJson.error);
          }
        } catch {}
        
        throw new Error(`Fystack API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('[fystack-simple] Wallet created:', data);
      return data;
    } catch (error) {
      console.error('[fystack-simple] Error creating wallet:', error);
      throw error;
    }
  }
}

export function createSimpleFystackClient(): SimpleFystackClient {
  return new SimpleFystackClient();
}
