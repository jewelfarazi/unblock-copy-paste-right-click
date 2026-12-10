/**
 * Site settings live in chrome.storage.sync, one key per site ("site:<hostname>").
 * One key per site keeps every item far below the 8 KB per-item sync quota.
 */
import { MODES, assertMode, sanitizeMode } from './site-settings.js';

const KEY_PREFIX = 'site:';
const SYNC_AREA = 'sync';

const keyFor = (hostname) => `${KEY_PREFIX}${hostname}`;
const isSiteKey = (key) => key.startsWith(KEY_PREFIX);

export async function loadSites(area = chrome.storage.sync) {
  const all = await area.get(null);
  return Object.fromEntries(
    Object.entries(all)
      .filter(([key, mode]) => isSiteKey(key) && sanitizeMode(mode) !== MODES.OFF)
      .map(([key, mode]) => [key.slice(KEY_PREFIX.length), mode]),
  );
}

export async function saveSiteMode(hostname, mode, area = chrome.storage.sync) {
  assertMode(mode);
  if (mode === MODES.OFF) {
    await area.remove(keyFor(hostname));
    return;
  }
  await area.set({ [keyFor(hostname)]: mode });
}

export function onSitesChanged(callback, storageApi = chrome.storage) {
  const listener = (changes, areaName) => {
    if (areaName !== SYNC_AREA) return;
    if (!Object.keys(changes).some(isSiteKey)) return;
    loadSites(storageApi.sync).then(callback);
  };
  storageApi.onChanged.addListener(listener);
  return () => storageApi.onChanged.removeListener(listener);
}
