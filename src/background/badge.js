/**
 * Toolbar badge per tab. Chrome only reveals tab.url for sites we hold host
 * access to, which are exactly the enabled sites, so no "tabs" permission is
 * needed.
 */
import { MODES, getSiteMode, hostnameFromUrl } from '../shared/site-settings.js';

const BADGES = Object.freeze({
  [MODES.OFF]: Object.freeze({ text: '', color: '#5f6368' }),
  [MODES.STANDARD]: Object.freeze({ text: 'ON', color: '#1a73e8' }),
  [MODES.AGGRESSIVE]: Object.freeze({ text: 'MAX', color: '#c5221f' }),
});

export function badgeForMode(mode) {
  return BADGES[mode] ?? BADGES[MODES.OFF];
}

async function applyBadge(action, tabId, badge) {
  try {
    await action.setBadgeText({ tabId, text: badge.text });
    await action.setBadgeBackgroundColor({ tabId, color: badge.color });
  } catch {
    // The tab closed between the event and this call.
  }
}

export function createBadgeUpdater({ action, loadSites }) {
  const updateTab = async (tab, sites) => {
    const hostname = hostnameFromUrl(tab.url);
    const mode = hostname ? getSiteMode(sites, hostname) : MODES.OFF;
    await applyBadge(action, tab.id, badgeForMode(mode));
  };

  return Object.freeze({
    tab: async (tab) => updateTab(tab, await loadSites()),
    all: async (tabs) => {
      const [openTabs, sites] = await Promise.all([tabs.query({}), loadSites()]);
      await Promise.all(openTabs.map((tab) => updateTab(tab, sites)));
    },
  });
}
