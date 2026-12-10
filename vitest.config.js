/**
 * Unit test settings (npm test). Tests run in Node by default; files that need
 * a DOM opt in with a "// @vitest-environment jsdom" comment on their first line.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      // Entry points only wire modules to the real chrome.* APIs; the E2E suite covers them.
      exclude: ['src/**/main.js'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
