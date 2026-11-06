/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
  },
  server: {
    port: 3000,
    proxy: {
      '/v1': { target: 'http://localhost:3001', changeOrigin: true },
      '/healthz': { target: 'http://localhost:3001', changeOrigin: true },
      '/readyz': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
});
