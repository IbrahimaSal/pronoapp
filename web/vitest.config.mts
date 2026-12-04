import path from 'node:path';
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [tsconfigPaths({ root: import.meta.dirname })],
  resolve: {
    alias: {
      'server-only': path.join(import.meta.dirname, 'src/server/testing/server-only-stub.ts'),
    },
  },
  test: {
    environment: 'node',
    watch: false,
    include: ['src/**/*.spec.ts'],
  },
});
