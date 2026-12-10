/**
 * Badge: the small label on the toolbar icon, set separately for each tab.
 *   (none) = Off   "ON" = Standard   "MAX" = Aggressive
 *
 * Chrome only tells an extension a tab's URL when it has access to that site.
 * We have access exactly to the enabled sites, so for every other tab the URL
 * is unknown and the badge stays empty. That is why no "tabs" permission is
 * needed.
 */
import { MODES, getSiteMode, hostnameFromUrl } from '../shared/site-settings.js';

const BADGES = Object.freeze({
  [MODES.OFF]: Object.freeze({ text: '', color: '#5f6368' }),
  [MODES.STANDARD]: Object.freeze({ text: 'ON', color: '#1a73e8' }),
  [MODES.AGGRESSIVE]: Object.freeze({ text: 'MAX', color: '#c5221f' }),
});

/**
 * @param {string} mode One of MODES.
 * @returns {{ text: string, color: string }}
 */
export function badgeForMode(mode) {
  return BADGES[mode] ?? BADGES[MODES.OFF];
}

async function applyBadge(action, tabId, badge) {
  try {
    await action.setBadgeText({ tabId, text: badge.text });
    await action.setBadgeBackgroundColor({ tabId, color: badge.color });
  } catch {
    // The tab closed between the event and this call; nothing to update.
  }
}

/**
 * @param {object} deps
 * @param {typeof chrome.action} deps.action
 * @param {() => Promise<Record<string, string>>} deps.loadSites
 * @returns {{ tab: (tab: chrome.tabs.Tab) => Promise<void>,
 *             all: (tabs: typeof chrome.tabs) => Promise<void> }}
 *   tab() updates one tab; all() updates every open tab.
 */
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
