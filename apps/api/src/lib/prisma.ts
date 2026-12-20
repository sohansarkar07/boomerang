/**
 * Shared Prisma Client Instance
 * 
 * Creates a singleton Prisma client to prevent multiple instances
 * in development mode with hot reload.
 */

import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

// Create new PrismaClient with explicit log level for debugging
const createPrismaClient = () => {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
  
  // Verify the client has the models we need
  const hasUser = typeof (client as any).user !== 'undefined';
  const hasOrganization = typeof (client as any).organization !== 'undefined';
  
  console.log('[prisma] Initializing Prisma Client');
  console.log('[prisma] Has User model:', hasUser);
  console.log('[prisma] Has Organization model:', hasOrganization);
  
  if (!hasUser || !hasOrganization) {
    console.error('[prisma] CRITICAL: Missing required models!');
    console.error('[prisma] Please run: pnpm prisma generate');
    throw new Error('Prisma client is missing required models. Run: pnpm prisma generate');
  }
  
  return client;
};

// Use global variable to preserve Prisma client across hot reloads
// BUT force recreate if it's missing the User model (old cache)
if (global.prisma && typeof (global.prisma as any).user === 'undefined') {
  console.log('[prisma] Clearing stale cached Prisma client');
  global.prisma = undefined;
}

export const prisma = global.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
