/**
 * Storage: saves and loads the per-site settings in chrome.storage.sync.
 *
 * Each site is stored under its own key, for example
 *   "site:example.com" -> "standard"
 * Chrome limits each sync item to 8 KB, so one key per site lets the list grow
 * to hundreds of sites without hitting that limit. A site that is off has no
 * key at all.
 *
 * chrome.storage.sync follows the user's Chrome sign-in across their own
 * browsers. Nothing here is ever sent to the developer.
 *
 * Every function takes the storage area as an optional last argument so unit
 * tests can pass a fake one.
 */
import { MODES, assertMode, sanitizeMode } from './site-settings.js';

const KEY_PREFIX = 'site:';
const SYNC_AREA = 'sync';

const keyFor = (hostname) => `${KEY_PREFIX}${hostname}`;
const isSiteKey = (key) => key.startsWith(KEY_PREFIX);

/**
 * Loads every enabled site. Unknown keys and invalid values are ignored.
 *
 * @param {chrome.storage.StorageArea} [area]
 * @returns {Promise<Record<string, string>>} e.g. { "example.com": "standard" }
 */
export async function loadSites(area = chrome.storage.sync) {
  const all = await area.get(null);
  return Object.fromEntries(
    Object.entries(all)
      .filter(([key, mode]) => isSiteKey(key) && sanitizeMode(mode) !== MODES.OFF)
      .map(([key, mode]) => [key.slice(KEY_PREFIX.length), mode]),
  );
}

/**
 * Saves one site's mode. "off" deletes the site's key.
 *
 * @param {string} hostname
 * @param {string} mode One of MODES.
 * @param {chrome.storage.StorageArea} [area]
 * @returns {Promise<void>}
 */
export async function saveSiteMode(hostname, mode, area = chrome.storage.sync) {
  assertMode(mode);
  if (mode === MODES.OFF) {
    await area.remove(keyFor(hostname));
    return;
  }
  await area.set({ [keyFor(hostname)]: mode });
}

/**
 * Calls `callback` with the full, fresh site list whenever any site's setting
 * changes, from this browser or from another synced one.
 *
 * @param {(sites: Record<string, string>) => void} callback
 * @param {typeof chrome.storage} [storageApi]
 * @returns {() => void} A function that stops listening.
 */
export function onSitesChanged(callback, storageApi = chrome.storage) {
  const listener = (changes, areaName) => {
    if (areaName !== SYNC_AREA) return;
    if (!Object.keys(changes).some(isSiteKey)) return;
    loadSites(storageApi.sync).then(callback);
  };
  storageApi.onChanged.addListener(listener);
  return () => storageApi.onChanged.removeListener(listener);
}
