import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load .env from project root
// Try multiple paths to ensure we find it
const envPaths = [
  resolve(process.cwd(), '.env'),  // Project root when running from monorepo root
  resolve(process.cwd(), '../../.env'),  // When running from apps/api
  'D:\\Boomerang\\.env'  // Absolute fallback
];

for (const envPath of envPaths) {
  const result = config({ path: envPath });
  if (!result.error) {
    console.log('[env] Loaded .env from:', envPath);
    break;
  }
}

// Log DATABASE_URL status (without exposing the actual value)
console.log('[env] DATABASE_URL present:', !!process.env.DATABASE_URL);

// Log escrow contract configuration
console.log('[env] ========================================');
console.log('[env] ESCROW CONTRACT CONFIGURATION:');
console.log('[env] ESCROW_CONTRACT_ID:', process.env.ESCROW_CONTRACT_ID || 'NOT SET');
console.log('[env] VERIFIER_SECRET_KEY:', process.env.VERIFIER_SECRET_KEY ? `SET (length: ${process.env.VERIFIER_SECRET_KEY.length})` : 'NOT SET');
console.log('[env] ========================================');

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { paymentsRouter } from './routes/payments';
import { analyticsRouter } from './routes/analytics';
import { passportsRouter } from './routes/passports';
import { institutionalRouter } from './routes/institutional';
import { mpcWalletsRouter } from './routes/mpc-wallets';
import { webhooksRouter } from './routes/webhooks';
import { authRouter } from './routes/auth';
import { organizationsRouter } from './routes/organizations';
import { requestIdMiddleware } from './middleware/request-id';
import { errorHandler } from './middleware/error-handler';
import { startVerificationPoller } from './services/verification-poller';
import { startMpcApprovalPoller } from './services/mpc-approval-poller';

const app = express();
const PORT = process.env.API_PORT ?? 3001;

// Trust proxy - Required for Render.com and other reverse proxies
app.set('trust proxy', 1);

// Security
app.use(helmet());

// CORS - allow multiple origins
const allowedOrigins = [
  process.env.FRONTEND_URL?.replace(/\/$/, ''), // Remove trailing slash if present
  'http://localhost:5173',
  'http://localhost:4173',
  'https://boomerang-t8kd.vercel.app',
  'https://boomerang-1r3-kappas.vercel.app', // Add your Vercel deployment URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Normalize origin (remove trailing slash)
    const normalizedOrigin = origin.replace(/\/$/, '');
    
    // Check if origin matches allowed list or is a vercel.app subdomain
    const isVercelApp = normalizedOrigin.match(/^https:\/\/boomerang-.*\.vercel\.app$/);
    
    if (allowedOrigins.includes(normalizedOrigin) || isVercelApp) {
      callback(null, true);
    } else {
      console.warn(`[cors] Blocked origin: ${origin} (normalized: ${normalizedOrigin})`);
      console.warn(`[cors] Allowed origins:`, allowedOrigins);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Rate limiting
app.use('/api', rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
}));

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Request tracking
app.use(requestIdMiddleware);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/organizations', organizationsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/passports', passportsRouter);
app.use('/api/institutional', institutionalRouter);
app.use('/api/mpc-wallets', mpcWalletsRouter);
app.use('/api/webhooks', webhooksRouter);

// Error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[boomerang-api] Listening on port ${PORT}`);
  console.log(`[boomerang-api] Gaian: ${process.env.GAIAN_USE_LIVE === 'true' ? 'LIVE' : 'SIMULATED'}`);
  console.log(`[boomerang-api] Reflector: ${process.env.REFLECTOR_ENABLED === 'true' ? 'ENABLED' : 'DISABLED'}`);
  console.log(`[boomerang-api] Fystack: ${process.env.FYSTACK_ENABLED === 'true' ? 'ENABLED' : 'DISABLED'}`);
  console.log(`[boomerang-api] Contract: ${process.env.ESCROW_CONTRACT_ID || 'NOT DEPLOYED'}`);

  // Start background services
  startVerificationPoller();
  
  if (process.env.FYSTACK_ENABLED === 'true') {
    startMpcApprovalPoller();
  }
});

export default app;
