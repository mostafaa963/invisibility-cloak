import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// the API and the socket live on the same origin as the page when FastAPI serves
// the build, so the app needs no host baked in
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', target: 'es2020' },
  server: {
    port: 5175,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
      '/ws': { target: 'ws://127.0.0.1:8000', ws: true },
    },
  },
});
