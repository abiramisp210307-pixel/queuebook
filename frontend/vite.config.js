import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';

// Use the same port as the backend (PORT in backend/.env)
const envFile = new URL('../backend/.env', import.meta.url);
const port = (existsSync(envFile) && readFileSync(envFile, 'utf8').match(/^PORT=(\d+)/m)?.[1]) || 5050;

export default defineConfig({
  plugins: [react()],
  // During development, requests to /api are forwarded to the Node server
  server: { port: 5173, proxy: { '/api': `http://localhost:${port}` } },
});
