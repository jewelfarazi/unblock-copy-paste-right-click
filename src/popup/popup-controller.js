/**
 * Popup logic, kept free of DOM code so it can be unit tested.
 *
 * Chrome only shows the permission prompt while a user gesture is active, so
 * applyMode() must call permissions.request() before awaiting anything else.
 */
import { injectIntoTab } from '../shared/inject.js';
import {
  MODES,
  getSiteMode,
  hostnameFromUrl,
  isSupportedUrl,
  matchPatternForHost,
} from '../shared/site-settings.js';

const MESSAGES = Object.freeze({
  enabled: 'Unblocked. If something is still blocked, reload the page.',
  injectFailed: 'Saved. Reload the page to apply it.',
  steppedDown: 'Switched to Standard. Reload the page to remove Aggressive mode.',
  turnedOff: 'Turned off. Reload the page to restore its original behavior.',
  denied: 'Access to this site was not granted, so nothing changed.',
  once: 'Unblocked until you reload or leave this page.',
  onceFailed: 'Could not unblock this page.',
});

const result = (mode, message, needsReload) => Object.freeze({ mode, message, needsReload });

export async function loadPopupState({ tabs, loadSites }) {
  const [tab] = await tabs.query({ active: true, currentWindow: true });
  if (!tab || !isSupportedUrl(tab.url)) return { supported: false };
  const hostname = hostnameFromUrl(tab.url);
  const sites = await loadSites();
  return { supported: true, tabId: tab.id, hostname, mode: getSiteMode(sites, hostname) };
}

async function turnOff({ state, permissions, saveSiteMode }) {
  await saveSiteMode(state.hostname, MODES.OFF);
  // Give the site access back; harmless if Chrome refuses.
  await permissions.remove({ origins: [matchPatternForHost(state.hostname)] }).catch(() => false);
  return result(MODES.OFF, MESSAGES.turnedOff, true);
}

export async function applyMode({ state, nextMode, permissions, scripting, saveSiteMode }) {
  const { hostname, tabId, mode: previous } = state;
  if (nextMode === previous) return result(previous, null, false);
  if (nextMode === MODES.OFF) return turnOff({ state, permissions, saveSiteMode });

  if (previous === MODES.OFF) {
    const granted = await permissions.request({ origins: [matchPatternForHost(hostname)] });
    if (!granted) return result(MODES.OFF, MESSAGES.denied, false);
  }

  await saveSiteMode(hostname, nextMode);

  if (previous === MODES.AGGRESSIVE && nextMode === MODES.STANDARD) {
    return result(nextMode, MESSAGES.steppedDown, true);
  }

  try {
    await injectIntoTab({ scripting, tabId, aggressive: nextMode === MODES.AGGRESSIVE });
    return result(nextMode, MESSAGES.enabled, false);
  } catch {
    return result(nextMode, MESSAGES.injectFailed, true);
  }
}

export async function unblockOnce({ state, scripting }) {
  try {
    await injectIntoTab({ scripting, tabId: state.tabId });
    return { message: MESSAGES.once };
  } catch {
    return { message: MESSAGES.onceFailed };
  }
}
