import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@vytrons/types': fileURLToPath(new URL('../../packages/types/src/index.ts', import.meta.url)),
      '@vytrons/core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      '@vytrons/services': fileURLToPath(new URL('../../packages/services/src/index.ts', import.meta.url)),
    },
  },
  server: { port: 5173, host: true },
  test: {
    include: ['src/**/*.test.ts', '../../packages/**/*.test.ts'],
    environment: 'node',
  },
});
