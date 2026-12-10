/**
 * Popup view: shows state in popup.html and reports the user's clicks.
 *
 * No chrome.* calls and no decisions here; popup-controller.js decides, this
 * file only shows and hides elements. The mode descriptions are written in
 * popup.html so they are always visible.
 *
 * Height budget: Chrome caps extension popups at 600 px and adds a scrollbar
 * beyond that. To stay under it, a status message replaces the access note,
 * and the one-time section hides when it is not useful. The E2E test
 * "popup height" checks every state.
 */
const OFF = 'off';

/**
 * @param {Document} doc The popup's document.
 */
export function createPopupView(doc) {
  const el = (id) => doc.getElementById(id);
  const radios = () => [...doc.querySelectorAll('input[name="mode"]')];
  const checkedModeIsOff = () => radios().find((input) => input.checked)?.value === OFF;

  return Object.freeze({
    /**
     * Draws the popup for a tab.
     * @param {{ supported: boolean, hostname?: string, mode?: string }} state
     */
    render(state) {
      el('unsupported').hidden = state.supported;
      el('controls').hidden = !state.supported;
      if (!state.supported) return;

      const siteIsOff = state.mode === OFF;
      el('site').textContent = state.hostname;
      radios().forEach((input) => { input.checked = input.value === state.mode; });
      // Only relevant before the site has been turned on.
      el('access-note').hidden = !siteIsOff;
      el('once-section').hidden = !siteIsOff;
    },

    /**
     * Shows the keyboard shortcut inside the one-time button.
     * @param {string} shortcut e.g. "Alt+Shift+U"; empty hides it.
     */
    setShortcut(shortcut) {
      el('once-shortcut').hidden = !shortcut;
      el('once-shortcut').textContent = shortcut ?? '';
    },

    /**
     * Shows the result of an action.
     * @param {string | null} message Text to show; null clears it.
     * @param {boolean} needsReload Whether to show the "Reload page" button.
     */
    showStatus(message, needsReload) {
      el('status').textContent = message ?? '';
      el('reload').hidden = !needsReload;
      // The message takes the access note's place (height budget).
      el('access-note').hidden = Boolean(message) || !checkedModeIsOff();
      // The one-time option is pointless until the page reloads.
      if (needsReload) el('once-section').hidden = true;
    },

    /** Hides the one-time section after it has unblocked the page. */
    hideOnce() {
      el('once-section').hidden = true;
    },

    /**
     * Disables the controls while a change is being applied, so the user
     * cannot start a second change halfway through the first.
     * @param {boolean} busy
     */
    setBusy(busy) {
      el('modes').disabled = busy;
      el('once').disabled = busy;
    },

    /**
     * Connects the controls to the given callbacks.
     * @param {{ onModeChange: (mode: string) => void,
     *           onOnce: () => void,
     *           onReload: () => void }} handlers
     */
    bind({ onModeChange, onOnce, onReload }) {
      radios().forEach((input) => {
        input.addEventListener('change', () => onModeChange(input.value));
      });
      el('once').addEventListener('click', () => onOnce());
      el('reload').addEventListener('click', () => onReload());
    },
  });
}
