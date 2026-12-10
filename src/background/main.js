import { loadSites, onSitesChanged } from '../shared/storage.js';
import { createBadgeUpdater } from './badge.js';
import { createCommandHandler } from './commands.js';
import { createCssMessageHandler } from './css-injector.js';
import { createForcePasteClickHandler, registerForcePasteMenu } from './force-paste.js';
import { pruneSitesWithoutPermission, watchRemovedPermissions } from './permission-sync.js';
import { createScriptSyncer } from './script-registry.js';

const syncScripts = createScriptSyncer(chrome.scripting);
const badge = createBadgeUpdater({ action: chrome.action, loadSites: () => loadSites() });

async function reconcile() {
  const sites = await pruneSitesWithoutPermission({
    permissions: chrome.permissions,
    area: chrome.storage.sync,
  });
  await syncScripts(sites);
  await badge.all(chrome.tabs);
}

// Listeners must be registered synchronously at the top level so Chrome can
// wake the service worker for them.
chrome.runtime.onMessage.addListener(
  createCssMessageHandler({ scripting: chrome.scripting, extensionId: chrome.runtime.id }),
);
chrome.contextMenus.onClicked.addListener(createForcePasteClickHandler(chrome.scripting));
chrome.commands.onCommand.addListener(createCommandHandler(chrome.scripting));
watchRemovedPermissions({ permissions: chrome.permissions, area: chrome.storage.sync });

onSitesChanged((sites) => {
  syncScripts(sites).catch(() => undefined);
  badge.all(chrome.tabs);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading' || changeInfo.url) badge.tab(tab);
});

chrome.runtime.onInstalled.addListener(() => {
  registerForcePasteMenu(chrome.contextMenus);
  reconcile();
});

chrome.runtime.onStartup.addListener(() => {
  reconcile();
});
