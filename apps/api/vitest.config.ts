import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
  },
  resolve: {
    alias: {
      '@boomerang/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
      '@boomerang/recovery-engine': path.resolve(__dirname, '../../packages/recovery-engine/src/index.ts'),
      '@boomerang/gaian': path.resolve(__dirname, '../../packages/gaian/src/index.ts'),
      '@boomerang/stellar': path.resolve(__dirname, '../../packages/stellar/src/index.ts'),
      '@boomerang/evidence': path.resolve(__dirname, '../../packages/evidence/src/index.ts'),
    },
  },
});
