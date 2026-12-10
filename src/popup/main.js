import { loadSites, saveSiteMode } from '../shared/storage.js';
import { applyMode, getUnblockOnceShortcut, loadPopupState, unblockOnce } from './popup-controller.js';
import { createPopupView } from './popup-view.js';

const view = createPopupView(document);

async function start() {
  let state = await loadPopupState({ tabs: chrome.tabs, loadSites: () => loadSites() });
  view.render(state);
  if (!state.supported) return;
  view.setShortcut(await getUnblockOnceShortcut(chrome.commands));

  view.bind({
    async onModeChange(nextMode) {
      view.setBusy(true);
      const outcome = await applyMode({
        state,
        nextMode,
        permissions: chrome.permissions,
        scripting: chrome.scripting,
        saveSiteMode: (host, mode) => saveSiteMode(host, mode),
      });
      state = { ...state, mode: outcome.mode };
      view.render(state);
      view.showStatus(outcome.message, outcome.needsReload);
      view.setBusy(false);
    },

    async onOnce() {
      view.setBusy(true);
      const outcome = await unblockOnce({ state, scripting: chrome.scripting });
      if (outcome.ok) view.hideOnce();
      view.showStatus(outcome.message, false);
      view.setBusy(false);
    },

    async onReload() {
      await chrome.tabs.reload(state.tabId);
      window.close();
    },
  });
}

// The E2E build exposes the view so tests can measure real popup layouts.
// The store build removes this labeled block entirely (esbuild dropLabels).
E2E_ONLY: {
  window.__popupTestHooks = { createPopupView };
}

start();
