/**
 * Popup entry point, bundled into dist/popup/popup.js.
 *
 * Runs each time the user clicks the toolbar icon. It connects the controller
 * (decisions, popup-controller.js) to the view (DOM, popup-view.js) and to the
 * real chrome.* APIs.
 */
import { loadSites, saveSiteMode } from '../shared/storage.js';
import { applyMode, getUnblockOnceShortcut, loadPopupState, unblockOnce } from './popup-controller.js';
import { createPopupView } from './popup-view.js';

const view = createPopupView(document);

async function start() {
  // `state` is replaced (never mutated) after each mode change.
  let state = await loadPopupState({ tabs: chrome.tabs, loadSites: () => loadSites() });
  view.render(state);
  if (!state.supported) return;
  view.setShortcut(await getUnblockOnceShortcut(chrome.commands));

  view.bind({
    async onModeChange(nextMode) {
      view.setBusy(true);
      // applyMode must stay the first await in this click handler; see its
      // comment about Chrome's permission prompt.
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

// Test hook: the E2E build exposes the view so tests can measure the real
// popup's height. The store build deletes this labeled block entirely
// (esbuild "dropLabels" in scripts/build.mjs), so it never ships.
E2E_ONLY: {
  window.__popupTestHooks = { createPopupView };
}

start();
