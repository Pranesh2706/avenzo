import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // Routes are lazy-loaded from Phase 3, which splits this bundle further.
    chunkSizeWarningLimit: 650,
  },
  server: {
    port: 5174,
    strictPort: true,
    // Calls to /api go to the Express API, so cookies stay same-origin in development.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
