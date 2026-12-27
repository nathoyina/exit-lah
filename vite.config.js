import { defineConfig } from 'vite';

export default defineConfig({
  server: { host: '127.0.0.1', port: 4387, strictPort: true },
  preview: { host: '127.0.0.1', port: 4388 },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
