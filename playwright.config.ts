import { defineConfig, devices } from '@playwright/test';

const PORT = 4179;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 960 } },
      grepInvert: /@real/,
    },
    { name: 'phone', use: { ...devices['Pixel 7'] }, grepInvert: /@real/, testIgnore: /edit\.spec/ },
    // Only where a tablet differs: touch in the editor, and whether pages fit.
    {
      name: 'tablet',
      use: { ...devices['Desktop Chrome'], viewport: { width: 834, height: 1112 }, hasTouch: true },
      testMatch: /(edit|quality)\.spec/,
    },
    // Downloads about 260 MB and needs a graphics chip: npm run e2e:real
    ...(process.env.REAL_MODELS
      ? [{ name: 'real', use: { ...devices['Desktop Chrome'], channel: 'chrome', headless: false }, grep: /@real/ }]
      : []),
  ],
  webServer: {
    command: `npm run build:e2e && npx vite preview --mode e2e --outDir dist-e2e --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
