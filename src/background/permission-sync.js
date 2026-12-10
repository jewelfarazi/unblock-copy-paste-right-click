/**
 * Keeps the site list honest when the user revokes a site's access from
 * Chrome's own extension settings instead of from our popup.
 */
import { MODES, matchPatternForHost } from '../shared/site-settings.js';
import { loadSites, saveSiteMode } from '../shared/storage.js';

const SITE_PATTERN = /^\*:\/\/([^/]+)\/\*$/;

function hostFromPattern(pattern) {
  const match = SITE_PATTERN.exec(pattern);
  return match ? match[1] : null;
}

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

export function watchRemovedPermissions({ permissions, area }) {
  permissions.onRemoved.addListener(({ origins = [] }) => {
    const hosts = origins.map(hostFromPattern).filter(Boolean);
    return Promise.all(hosts.map((host) => saveSiteMode(host, MODES.OFF, area)));
  });
}
