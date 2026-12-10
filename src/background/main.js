/**
 * Background service worker entry point, bundled into dist/background.js.
 *
 * The service worker is the extension's coordinator. It does not touch pages
 * directly; it wires Chrome events to the small modules in this folder:
 *
 *   settings change   -> script-registry.js  re-registers content scripts
 *                     -> badge.js            updates the ON / MAX badge
 *   content script    -> css-injector.js     injects the selection CSS
 *   right-click menu  -> force-paste.js      "Force paste"
 *   Alt+Shift+U       -> commands.js         unblock this page only
 *   access revoked    -> permission-sync.js  turns the site off
 *
 * Chrome stops the worker when idle and starts it again for each event, so it
 * keeps no state in memory; everything lives in chrome.storage.
 */
import { loadSites, onSitesChanged } from '../shared/storage.js';
import { createBadgeUpdater } from './badge.js';
import { createCommandHandler } from './commands.js';
import { createCssMessageHandler } from './css-injector.js';
import { createForcePasteClickHandler, registerForcePasteMenu } from './force-paste.js';
import { pruneSitesWithoutPermission, watchRemovedPermissions } from './permission-sync.js';
import { createScriptSyncer } from './script-registry.js';

const syncScripts = createScriptSyncer(chrome.scripting);
const badge = createBadgeUpdater({ action: chrome.action, loadSites: () => loadSites() });

/**
 * Brings everything in line with the saved settings: drops sites whose access
 * the user removed in Chrome's settings, re-registers content scripts, and
 * refreshes every tab's badge.
 */
async function reconcile() {
  const sites = await pruneSitesWithoutPermission({
    permissions: chrome.permissions,
    area: chrome.storage.sync,
  });
  await syncScripts(sites);
  await badge.all(chrome.tabs);
}

// Chrome only wakes the worker for listeners registered synchronously at the
// top level of this file, so every listener is added here, not inside a
// callback or after an await.

chrome.runtime.onMessage.addListener(
  createCssMessageHandler({ scripting: chrome.scripting, extensionId: chrome.runtime.id }),
);
chrome.contextMenus.onClicked.addListener(createForcePasteClickHandler(chrome.scripting));
chrome.commands.onCommand.addListener(createCommandHandler(chrome.scripting));
watchRemovedPermissions({ permissions: chrome.permissions, area: chrome.storage.sync });

// The popup saves settings to storage; this picks up the change.
onSitesChanged((sites) => {
  syncScripts(sites).catch(() => undefined);
  badge.all(chrome.tabs);
});

// A tab started loading a new page: its badge must match the new site.
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading' || changeInfo.url) badge.tab(tab);
});

// First install or update: context menus must be created once per install.
chrome.runtime.onInstalled.addListener(() => {
  registerForcePasteMenu(chrome.contextMenus);
  reconcile();
});

// Browser start: settings may have changed on another synced computer.
chrome.runtime.onStartup.addListener(() => {
  reconcile();
});
