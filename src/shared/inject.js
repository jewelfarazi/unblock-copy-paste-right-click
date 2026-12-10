/**
 * Injects the unblocker into a tab that is already open.
 *
 * Registered content scripts only run when a page loads. This module covers
 * the cases where the page is already open:
 *   - the user just turned a site on in the popup (takes effect immediately),
 *   - "Unblock this page only" in the popup,
 *   - the Alt+Shift+U keyboard shortcut.
 *
 * It works with either permanent host permission for the site or the
 * temporary "activeTab" grant Chrome gives after a popup click or shortcut.
 *
 * Used by: src/popup/popup-controller.js, src/background/commands.js
 */

/** File names inside the built extension (see scripts/build.mjs). */
const CONTENT_FILE = 'content.js';
const MAIN_WORLD_FILE = 'main-world.js';

/** frameId 0 is always the tab's top-level page. */
const TOP_FRAME = 0;

/**
 * Runs a script in every frame of the tab. If that fails because some frame
 * (for example a cross-origin ad iframe) is off limits, falls back to the
 * top-level page only.
 */
async function executeInFrames(scripting, tabId, details) {
  try {
    await scripting.executeScript({ target: { tabId, allFrames: true }, ...details });
  } catch {
    await scripting.executeScript({ target: { tabId, frameIds: [TOP_FRAME] }, ...details });
  }
}

/**
 * @param {object} options
 * @param {typeof chrome.scripting} options.scripting
 * @param {number} options.tabId
 * @param {boolean} [options.aggressive] Also inject the page-world guard.
 * @returns {Promise<void>} Rejects if the tab cannot be scripted at all.
 */
export async function injectIntoTab({ scripting, tabId, aggressive = false }) {
  if (aggressive) {
    // The guard must run in the page's own JavaScript world ("MAIN") to patch
    // the functions the page's scripts call.
    await executeInFrames(scripting, tabId, { files: [MAIN_WORLD_FILE], world: 'MAIN' });
  }
  await executeInFrames(scripting, tabId, { files: [CONTENT_FILE] });
}
