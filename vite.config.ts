import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * What the page may load: only its own files. If something harmful ever got into the page, it could not run other
 * code or send a song anywhere. Models are downloaded by the worker, which these rules do not cover.
 */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self'",
  // The notation library writes style attributes.
  "style-src-attr 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/** GitHub Pages cannot send headers, so the rules go in the page. The development server needs looser ones. */
const securityPolicy: Plugin = {
  name: 'security-policy',
  apply: 'build',
  transformIndexHtml: (_, { path }) =>
    // Storybook builds its own page with these settings.
    path === '/index.html'
      ? [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY },
            injectTo: 'head-prepend',
          },
        ]
      : [],
};

export default defineConfig({
  // Relative paths let the same build run at any GitHub Pages address.
  base: './',
  plugins: [react(), securityPolicy],
  // The licences of everything the app includes, published next to it.
  build: { license: { fileName: 'licenses.md' } },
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
