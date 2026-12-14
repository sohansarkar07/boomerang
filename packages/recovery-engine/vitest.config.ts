import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
  },
  resolve: {
    alias: {
      '@boomerang/shared': new URL('../shared/src/index.ts', import.meta.url).pathname,
    },
  },
});
