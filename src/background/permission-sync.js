/**
 * Permission sync: keeps the site list honest when the user removes a site's
 * access from Chrome's own extension settings instead of from our popup.
 *
 * Without this, the site would still show as enabled in the popup while the
 * extension no longer has access to it.
 */
import { MODES, matchPatternForHost } from '../shared/site-settings.js';
import { loadSites, saveSiteMode } from '../shared/storage.js';

/** Matches our own per-site patterns, e.g. "*://example.com/*". */
const SITE_PATTERN = /^\*:\/\/([^/]+)\/\*$/;

/** "*://example.com/*" -> "example.com"; anything else -> null. */
function hostFromPattern(pattern) {
  const match = SITE_PATTERN.exec(pattern);
  return match ? match[1] : null;
}

/**
 * Turns off every saved site the extension no longer has access to.
 * Runs when the browser starts and when the extension is installed or updated.
 *
 * @param {object} deps
 * @param {typeof chrome.permissions} deps.permissions
 * @param {chrome.storage.StorageArea} deps.area
 * @returns {Promise<Record<string, string>>} The sites that are still enabled.
 */
export async function pruneSitesWithoutPermission({ permissions, area }) {
  const sites = await loadSites(area);
  const checks = await Promise.all(
    Object.keys(sites).map(async (host) => ({
      host,
      granted: await permissions.contains({ origins: [matchPatternForHost(host)] }),
    })),
  );
  const revoked = checks.filter((check) => !check.granted).map((check) => check.host);
  await Promise.all(revoked.map((host) => saveSiteMode(host, MODES.OFF, area)));
  return Object.fromEntries(Object.entries(sites).filter(([host]) => !revoked.includes(host)));
}

/**
 * Turns a site off as soon as Chrome reports its access was removed.
 *
 * @param {object} deps
 * @param {typeof chrome.permissions} deps.permissions
 * @param {chrome.storage.StorageArea} deps.area
 */
export function watchRemovedPermissions({ permissions, area }) {
  permissions.onRemoved.addListener(({ origins = [] }) => {
    const hosts = origins.map(hostFromPattern).filter(Boolean);
    return Promise.all(hosts.map((host) => saveSiteMode(host, MODES.OFF, area)));
  });
}
