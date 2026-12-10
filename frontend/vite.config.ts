import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Proxy /api → backend so browser stays same-origin and CORS is not required for local/LAN use.
// Backend still listens on 0.0.0.0:4001; change target if your API host differs.
const API_TARGET = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:4001';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // 0.0.0.0 — reachable as http://192.168.x.x:5173
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
