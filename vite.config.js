import { defineConfig } from 'vite';
export default defineConfig({
  build: { rollupOptions: { input: { inicio: 'index.html', prueba: 'prueba.html' } }, chunkSizeWarningLimit: 800 },
});
