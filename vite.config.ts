import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the same build run at any GitHub Pages address.
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  worker: { format: 'es' },
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
    // Loaded later by the worker or on demand. Finding them late makes the dev server reload and lose the song.
    include: ['@spotify/basic-pitch', 'demucs-web', 'opensheetmusicdisplay', 'jspdf', 'svg2pdf.js'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.{test,stories}.*', 'src/**/*.d.ts', 'src/test/**'],
      reporter: ['text', 'html'],
    },
  },
});
