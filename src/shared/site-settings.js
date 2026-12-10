/**
 * Site settings: pure helpers for the per-site settings map.
 *
 * The map looks like { "example.com": "standard", "other.org": "aggressive" }.
 * A site that is off is simply not in the map. These helpers never change the
 * map they are given; they return a new one.
 *
 * Used by: storage, the background service worker and the popup.
 */

/** The three modes a site can be in. */
export const MODES = Object.freeze({
  OFF: 'off',
  STANDARD: 'standard',
  AGGRESSIVE: 'aggressive',
});

const VALID_MODES = Object.freeze(Object.values(MODES));

/** Only ordinary web pages can be unblocked. */
const WEB_PROTOCOLS = Object.freeze(['http:', 'https:']);

/** Chrome never lets extensions script the Web Store, even with permission. */
const BLOCKED_PREFIXES = Object.freeze([
  'https://chromewebstore.google.com/',
  'https://chrome.google.com/webstore',
]);

/**
 * @param {string | undefined} url
 * @returns {string | null} The hostname of an http(s) URL, otherwise null.
 */
export function hostnameFromUrl(url) {
  try {
    const parsed = new URL(url);
    return WEB_PROTOCOLS.includes(parsed.protocol) ? parsed.hostname : null;
  } catch {
    return null;
  }
}

/**
 * @param {string | undefined} url
 * @returns {boolean} Whether the extension is able to run on this page at all.
 */
export function isSupportedUrl(url) {
  if (hostnameFromUrl(url) === null) return false;
  return !BLOCKED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

/**
 * Builds the Chrome match pattern for one site. The pattern is used both to
 * request host permission and to register content scripts.
 * "*://" covers http and https; match patterns ignore the port.
 *
 * @param {string} hostname e.g. "example.com"
 * @returns {string} e.g. "*://example.com/*"
 */
export function matchPatternForHost(hostname) {
  return `*://${hostname}/*`;
}

/**
 * @param {unknown} mode A value read from storage.
 * @returns {string} The same mode if it is valid, otherwise "off".
 */
export function sanitizeMode(mode) {
  return VALID_MODES.includes(mode) ? mode : MODES.OFF;
}

/**
 * @param {string} mode
 * @returns {string} The mode, if valid.
 * @throws {Error} For anything that is not one of MODES.
 */
export function assertMode(mode) {
  if (!VALID_MODES.includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  return mode;
}

/**
 * Returns a copy of the settings map with one site's mode changed.
 * Setting a site to "off" removes it from the map.
 *
 * @param {Record<string, string>} sites
 * @param {string} hostname
 * @param {string} mode
 * @returns {Record<string, string>} A new map; `sites` is not modified.
 */
export function withSiteMode(sites, hostname, mode) {
  assertMode(mode);
  const rest = Object.fromEntries(Object.entries(sites).filter(([host]) => host !== hostname));
  return mode === MODES.OFF ? rest : { ...rest, [hostname]: mode };
}

/**
 * @param {Record<string, string>} sites
 * @param {string} hostname
 * @returns {string} The site's mode, or "off" when it is not in the map.
 */
export function getSiteMode(sites, hostname) {
  return sanitizeMode(sites[hostname]);
}

/**
 * @param {Record<string, string>} sites
 * @param {string[]} modes Modes to look for.
 * @returns {string[]} Hostnames whose mode is one of `modes`, sorted A to Z.
 */
export function hostsWithModes(sites, modes) {
  return Object.entries(sites)
    .filter(([, mode]) => modes.includes(mode))
    .map(([host]) => host)
    .sort();
}
