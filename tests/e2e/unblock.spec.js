/**
 * End-to-end tests: the built extension in real Chromium, against the fixture
 * pages in tests/e2e/fixtures/.
 *
 * Each blocking technique is tested twice:
 *   - on OTHER_ORIGIN (extension off), to prove the fixture really blocks;
 *   - on ENABLED_ORIGIN (extension on), to prove the extension unblocks it.
 */
import { ENABLED_ORIGIN, OTHER_ORIGIN, expect, test } from './extension-fixture.js';

/**
 * Fixture pages record each blocking handler that runs in window.__hits.
 * An empty list means the page's blockers never ran.
 */
const hits = (page) => page.evaluate(() => window.__hits);

test.describe('right-click', () => {
  test('the fixture really blocks right-click when the extension is off', async ({ context }) => {
    const page = await context.newPage();
    await page.goto(`${OTHER_ORIGIN}/context-menu.html`);
    await page.click('#target', { button: 'right' });
    expect(await hits(page)).toEqual(expect.arrayContaining(['listener', 'property', 'inline', 'right-mousedown']));
  });

  test('Standard mode keeps every right-click blocker from running', async ({ context, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/context-menu.html`);
    await page.click('#target', { button: 'right' });
    expect(await hits(page)).toEqual([]);
  });

  test('Standard mode also covers srcdoc iframes', async ({ context, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/context-menu.html`);
    await page.frameLocator('#frame').locator('#inner').click({ button: 'right' });
    expect(await page.evaluate(() => window.__frameHits)).toEqual([]);
  });

  test('the badge shows the site is on', async ({ context, worker, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/context-menu.html`);
    await expect.poll(() => worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ url: 'http://localhost/*' });
      return tab ? chrome.action.getBadgeText({ tabId: tab.id }) : null;
    })).toBe('ON');
  });
});

test.describe('copy and selection', () => {
  const copySelection = async (page) => {
    await page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById('text'));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    });
    await page.keyboard.press('ControlOrMeta+C');
    return page.evaluate(() => navigator.clipboard.readText());
  };

  test('the fixture really tampers with copied text when off', async ({ context }) => {
    const page = await context.newPage();
    await page.goto(`${OTHER_ORIGIN}/copy.html`);
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    expect(await copySelection(page)).not.toBe('Original text');
  });

  test('Standard mode copies the real text', async ({ context, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/copy.html`);
    expect(await copySelection(page)).toBe('Original text');
    expect(await hits(page)).toEqual([]);
  });

  test('Standard mode overrides user-select: none, even inline !important', async ({ context, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/copy.html`);
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('text')).userSelect))
      .toBe('text');
  });

  test('user-select stays none when off', async ({ context }) => {
    const page = await context.newPage();
    await page.goto(`${OTHER_ORIGIN}/copy.html`);
    expect(await page.evaluate(() => getComputedStyle(document.getElementById('text')).userSelect)).toBe('none');
  });
});

test.describe('paste', () => {
  const pasteInto = async (page) => {
    await page.evaluate(() => navigator.clipboard.writeText('pasted text'));
    await page.focus('#box');
    await page.keyboard.press('ControlOrMeta+V');
    return page.inputValue('#box');
  };

  test('the fixture really blocks paste when off', async ({ context }) => {
    const page = await context.newPage();
    await page.goto(`${OTHER_ORIGIN}/paste.html`);
    expect(await pasteInto(page)).toBe('');
  });

  test('Standard mode lets the paste through', async ({ context, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/paste.html`);
    expect(await pasteInto(page)).toBe('pasted text');
    expect(await hits(page)).toEqual([]);
  });
});

test.describe('injecting into an open tab', () => {
  test('works after the page has loaded, as the popup and shortcut do', async ({ context, worker }) => {
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/context-menu.html`);
    await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ url: 'http://localhost/*' });
      await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['content.js'] });
    });
    await page.click('#target', { button: 'right' });
    expect(await hits(page)).toEqual([]);
  });
});

test.describe('popup', () => {
  test('loads without errors and refuses to act on extension pages', async ({ context, worker }) => {
    const extensionId = new URL(worker.url()).host;
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`chrome-extension://${extensionId}/popup/popup.html`);
    await expect(page.locator('#unsupported')).toBeVisible();
    await expect(page.locator('#controls')).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test.describe('popup height', () => {
  // Chrome caps extension popups at 600 px and adds a scrollbar beyond that.
  const POPUP_MAX_HEIGHT = 600;
  const STATES = [
    { name: 'off, nothing done yet', mode: 'off', status: '', reload: false },
    { name: 'access refused', mode: 'off', status: 'Chrome access was not granted, so nothing changed.', reload: false },
    { name: 'turned off, reload pending', mode: 'off', status: 'Turned off for this site. Reload the page to put it back to normal.', reload: true },
    { name: 'unblocked once', mode: 'off', status: 'Unblocked on this page until you reload or leave it.', reload: false, onceDone: true },
    { name: 'standard enabled', mode: 'standard', status: 'Done. Right-click, copy and paste now work on this site. If something is still blocked, reload the page.', reload: false },
    { name: 'aggressive, reload pending', mode: 'standard', status: 'Switched to Standard. Reload the page to finish turning Aggressive off.', reload: true },
  ];

  for (const state of STATES) {
    test(`never scrolls: ${state.name}`, async ({ context, worker }) => {
      const extensionId = new URL(worker.url()).host;
      const page = await context.newPage();
      await page.setViewportSize({ width: 800, height: 1200 });
      await page.goto(`chrome-extension://${extensionId}/popup/popup.html`);
      await expect(page.locator('#unsupported')).toBeVisible();
      const height = await page.evaluate(async (s) => {
        const { createPopupView } = window.__popupTestHooks;
        const view = createPopupView(document);
        view.render({ supported: true, hostname: 'a-fairly-long-subdomain.example-site.com', mode: s.mode });
        view.setShortcut('Alt+Shift+U');
        view.showStatus(s.status || null, s.reload);
        if (s.onceDone) view.hideOnce();
        return Math.ceil(document.body.getBoundingClientRect().height);
      }, state);
      console.log(`popup height (${state.name}): ${height}px`);
      expect(height).toBeLessThanOrEqual(POPUP_MAX_HEIGHT);
    });
  }
});

test.describe('aggressive mode', () => {
  test('Standard mode cannot reach listeners off the window event path', async ({ context, setMode }) => {
    await setMode('standard');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/aggressive.html`);
    expect(await page.evaluate(() => window.__viaListener())).toBe(true);
  });

  test('Aggressive mode neutralizes preventDefault, return false and inline attributes', async ({ context, setMode }) => {
    await setMode('aggressive');
    const page = await context.newPage();
    await page.goto(`${ENABLED_ORIGIN}/aggressive.html`);
    expect(await page.evaluate(() => window.__viaListener())).toBe(false);
    expect(await page.evaluate(() => window.__viaProperty())).toBe(false);
    expect(await page.evaluate(() => window.__clickStillCancels())).toBe(true);
    expect(await page.getAttribute('#target', 'oncopy')).toBeNull();
  });

  test('turning the site off unregisters every script', async ({ setMode }) => {
    await setMode('aggressive');
    await setMode('off');
  });
});
