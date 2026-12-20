import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 5_000 },
  use: {
    actionTimeout: 5_000,
    baseURL: 'http://127.0.0.1:4216',
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/servers.mjs',
    url: 'http://127.0.0.1:4217',
    timeout: 100_000,
  },
})
