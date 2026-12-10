import { test as base, chromium, expect } from '@playwright/test';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../dist-e2e');

export const ENABLED_ORIGIN = 'http://localhost:4173';
// Same server, but a hostname the extension is never enabled for.
export const OTHER_ORIGIN = 'http://127.0.0.1:4173';

export const test = base.extend({
  // Playwright requires the destructuring pattern even when no fixture is used.
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${extensionDir}`, `--load-extension=${extensionDir}`],
    });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ENABLED_ORIGIN });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: OTHER_ORIGIN });
    await use(context);
    await context.close();
  },

  worker: async ({ context }, use) => {
    const [existing] = context.serviceWorkers();
    await use(existing ?? (await context.waitForEvent('serviceworker')));
  },

  setMode: async ({ worker }, use) => {
    await use(async (mode) => {
      await worker.evaluate(async (m) => {
        if (m === 'off') await chrome.storage.sync.remove('site:localhost');
        else await chrome.storage.sync.set({ 'site:localhost': m });
      }, mode);
      const expected = { off: 0, standard: 1, aggressive: 2 }[mode];
      await expect.poll(() => worker.evaluate(async () =>
        (await chrome.scripting.getRegisteredContentScripts()).length)).toBe(expected);
    });
  },
});

export { expect };
