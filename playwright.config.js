import { defineConfig } from '@playwright/test';

export const FIXTURE_PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  webServer: {
    command: 'node tests/e2e/fixture-server.mjs',
    port: FIXTURE_PORT,
    reuseExistingServer: !process.env.CI,
  },
});
