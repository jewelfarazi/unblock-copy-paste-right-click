/**
 * Pure helpers for the per-site settings map: { [hostname]: mode }.
 * Sites that are off are simply absent from the map.
 */

export const MODES = Object.freeze({
  OFF: 'off',
  STANDARD: 'standard',
  AGGRESSIVE: 'aggressive',
});

const VALID_MODES = Object.freeze(Object.values(MODES));
const WEB_PROTOCOLS = Object.freeze(['http:', 'https:']);
const BLOCKED_PREFIXES = Object.freeze([
  'https://chromewebstore.google.com/',
  'https://chrome.google.com/webstore',
]);

export function hostnameFromUrl(url) {
  try {
    const parsed = new URL(url);
    return WEB_PROTOCOLS.includes(parsed.protocol) ? parsed.hostname : null;
  } catch {
    return null;
  }
}

export function isSupportedUrl(url) {
  if (hostnameFromUrl(url) === null) return false;
  return !BLOCKED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function matchPatternForHost(hostname) {
  return `*://${hostname}/*`;
}

export function sanitizeMode(mode) {
  return VALID_MODES.includes(mode) ? mode : MODES.OFF;
}

export function assertMode(mode) {
  if (!VALID_MODES.includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  return mode;
}

export function withSiteMode(sites, hostname, mode) {
  assertMode(mode);
  const rest = Object.fromEntries(Object.entries(sites).filter(([host]) => host !== hostname));
  return mode === MODES.OFF ? rest : { ...rest, [hostname]: mode };
}

export function getSiteMode(sites, hostname) {
  return sanitizeMode(sites[hostname]);
}

export function hostsWithModes(sites, modes) {
  return Object.entries(sites)
    .filter(([, mode]) => modes.includes(mode))
    .map(([host]) => host)
    .sort();
}
