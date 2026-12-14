import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Selama pengembangan, permintaan /api diteruskan ke layanan aura-web lokal
// (python3 app.py, port 8097) supaya aliran SSE tetap satu asal.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8097', changeOrigin: true, ws: false },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
  },
});
