/**
 * Popup controller: what happens when the user uses the popup.
 *
 * This file holds the decisions (ask for access, save, inject, which message
 * to show) and no DOM code, so it can be unit tested with fake chrome.* APIs.
 * popup-view.js draws the result; main.js connects the two.
 */
import { UNBLOCK_ONCE_COMMAND } from '../shared/command-names.js';
import { injectIntoTab } from '../shared/inject.js';
import {
  MODES,
  getSiteMode,
  hostnameFromUrl,
  isSupportedUrl,
  matchPatternForHost,
} from '../shared/site-settings.js';

/** Every status message the popup can show, in one place for easy editing. */
const MESSAGES = Object.freeze({
  enabled: 'Done. Right-click, copy and paste now work on this site. If something is still blocked, reload the page.',
  injectFailed: 'Saved. Reload the page to apply it.',
  steppedDown: 'Switched to Standard. Reload the page to finish turning Aggressive off.',
  turnedOff: 'Turned off for this site. Reload the page to put it back to normal.',
  denied: 'Chrome access was not granted, so nothing changed.',
  once: 'Unblocked on this page until you reload or leave it.',
  onceFailed: 'Could not unblock this page. Try reloading it, then try again.',
});

/**
 * The outcome of a mode change, for the view to display.
 * @typedef {{ mode: string, message: string | null, needsReload: boolean }} ModeResult
 */
const result = (mode, message, needsReload) => Object.freeze({ mode, message, needsReload });

/**
 * Reads the active tab and its saved mode when the popup opens.
 *
 * @param {object} deps
 * @param {typeof chrome.tabs} deps.tabs
 * @param {() => Promise<Record<string, string>>} deps.loadSites
 * @returns {Promise<{ supported: false } |
 *   { supported: true, tabId: number, hostname: string, mode: string }>}
 *   supported is false on pages extensions cannot run on (chrome://, Web Store).
 */
export async function loadPopupState({ tabs, loadSites }) {
  const [tab] = await tabs.query({ active: true, currentWindow: true });
  if (!tab || !isSupportedUrl(tab.url)) return { supported: false };
  const hostname = hostnameFromUrl(tab.url);
  const sites = await loadSites();
  return { supported: true, tabId: tab.id, hostname, mode: getSiteMode(sites, hostname) };
}

/** Switching to Off: forget the site and give its access back to Chrome. */
async function turnOff({ state, permissions, saveSiteMode }) {
  await saveSiteMode(state.hostname, MODES.OFF);
  // Harmless if Chrome refuses (for example in the E2E build, where access is
  // granted by the manifest and cannot be removed).
  await permissions.remove({ origins: [matchPatternForHost(state.hostname)] }).catch(() => false);
  // Already-running scripts cannot be removed from a page; a reload clears them.
  return result(MODES.OFF, MESSAGES.turnedOff, true);
}

/**
 * Changes the current site's mode.
 *
 * IMPORTANT: Chrome only shows its "allow access" prompt while the user's click
 * is still being handled. permissions.request() must therefore be the first
 * thing awaited after the click; awaiting anything before it makes Chrome
 * reject the request.
 *
 * @param {object} deps
 * @param {{ hostname: string, tabId: number, mode: string }} deps.state
 * @param {string} deps.nextMode The mode the user picked.
 * @param {typeof chrome.permissions} deps.permissions
 * @param {typeof chrome.scripting} deps.scripting
 * @param {(hostname: string, mode: string) => Promise<void>} deps.saveSiteMode
 * @returns {Promise<ModeResult>}
 */
export async function applyMode({ state, nextMode, permissions, scripting, saveSiteMode }) {
  const { hostname, tabId, mode: previous } = state;
  if (nextMode === previous) return result(previous, null, false);
  if (nextMode === MODES.OFF) return turnOff({ state, permissions, saveSiteMode });

  // Off -> Standard or Aggressive: we need access to the site first.
  if (previous === MODES.OFF) {
    const granted = await permissions.request({ origins: [matchPatternForHost(hostname)] });
    if (!granted) return result(MODES.OFF, MESSAGES.denied, false);
  }

  // Saving triggers the service worker to register scripts for future loads.
  await saveSiteMode(hostname, nextMode);

  // Aggressive -> Standard: the page-world guard is already running in this
  // page and cannot be removed, so a reload is needed.
  if (previous === MODES.AGGRESSIVE && nextMode === MODES.STANDARD) {
    return result(nextMode, MESSAGES.steppedDown, true);
  }

  // Also inject into the open page, so the user does not have to reload.
  try {
    await injectIntoTab({ scripting, tabId, aggressive: nextMode === MODES.AGGRESSIVE });
    return result(nextMode, MESSAGES.enabled, false);
  } catch {
    return result(nextMode, MESSAGES.injectFailed, true);
  }
}

/**
 * "Unblock this page only": injects into the current page without saving
 * anything. Relies on the temporary activeTab grant from opening the popup.
 *
 * @param {object} deps
 * @param {{ tabId: number }} deps.state
 * @param {typeof chrome.scripting} deps.scripting
 * @returns {Promise<{ ok: boolean, message: string }>}
 */
export async function unblockOnce({ state, scripting }) {
  try {
    await injectIntoTab({ scripting, tabId: state.tabId });
    return { ok: true, message: MESSAGES.once };
  } catch {
    return { ok: false, message: MESSAGES.onceFailed };
  }
}

/**
 * Users can change or remove shortcuts at chrome://extensions/shortcuts, so we
 * read the real one instead of assuming Alt+Shift+U.
 *
 * @param {typeof chrome.commands} commands
 * @returns {Promise<string>} e.g. "Alt+Shift+U", or "" when none is set.
 */
export async function getUnblockOnceShortcut(commands) {
  try {
    const all = await commands.getAll();
    return all.find((command) => command.name === UNBLOCK_ONCE_COMMAND)?.shortcut ?? '';
  } catch {
    return '';
  }
}
