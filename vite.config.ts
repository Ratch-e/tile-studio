import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/lib/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts', 'src/shared/lib/image/**'],
      reporter: ['text', 'html'],
      thresholds: { lines: 90, branches: 85 },
    },
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
