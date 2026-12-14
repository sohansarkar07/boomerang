/**
 * Mock API Server - Works without database
 * Provides mock responses for frontend development
 */

import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.API_PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Mock dashboard stats
app.get('/api/analytics/dashboard', (req, res) => {
  res.json({
    success: true,
    data: {
      total: 0,
      active: 0,
      completed: 0,
      refunded: 0,
      underReview: 0,
    },
  });
});

// Mock payments list
app.get('/api/payments', (req, res) => {
  res.json({
    success: true,
    data: [],
  });
});

// Mock parse QR
app.post('/api/payments/parse-qr', (req, res) => {
  const { qrString } = req.body;
  
  // Simple mock - return fake Vietnamese bank data
  res.json({
    success: true,
    data: {
      bankBin: '970422',
      bankName: 'MB Bank (Sandbox)',
      accountNumber: '0123456789',
      accountName: 'NGUYEN VAN TEST',
      amount: 500000,
      recipientQrHash: `mock_${Date.now()}`,
      isLive: false,
    },
  });
});

// Mock quote
app.post('/api/payments/quote', (req, res) => {
  const { vndAmount } = req.body;
  const exchangeRate = 25000;
  const usdcAmount = (vndAmount / exchangeRate).toFixed(6);
  const fee = '0.10';

  res.json({
    success: true,
    data: {
      quoteId: `mock_quote_${Date.now()}`,
      vndAmount,
      usdcAmount,
      exchangeRate,
      fee,
      expiresAt: new Date(Date.now() + 120000).toISOString(), // 2 minutes
      isLive: false,
      reflector: {
        available: false,
        note: 'Mock mode - Reflector disabled',
      },
    },
  });
});

// Mock create payment
app.post('/api/payments', (req, res) => {
  res.json({
    success: true,
    data: {
      paymentId: `mock_payment_${Date.now()}`,
    },
  });
});

// Mock escrow instructions
app.get('/api/payments/:id/escrow-instructions', (req, res) => {
  res.json({
    success: true,
    data: {
      contractId: '',
      paymentIntentId: req.params.id,
      usdcAmount: '20.000000',
      unsignedXdr: '',
      isLive: false,
    },
  });
});

// Mock confirm escrow
app.post('/api/payments/:id/confirm', (req, res) => {
  res.json({
    success: true,
    data: {
      paymentId: req.params.id,
      state: 'ESCROWED',
    },
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', mode: 'mock', timestamp: new Date().toISOString() });
});

// Catch-all for unimplemented endpoints
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: `Mock endpoint not implemented: ${req.method} ${req.path}`,
    },
  });
});

app.listen(PORT, () => {
  console.log('');
  console.log('🔧 Mock API Server running');
  console.log(`   http://localhost:${PORT}`);
  console.log('');
  console.log('⚠️  Running in MOCK mode - no database needed');
  console.log('   All responses are simulated for frontend development');
  console.log('');
});
