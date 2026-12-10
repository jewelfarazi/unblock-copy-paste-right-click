/**
 * Popup DOM rendering and event wiring. No chrome.* calls here.
 * The mode descriptions live in popup.html so they are always visible.
 */
const OFF = 'off';

export function createPopupView(doc) {
  const el = (id) => doc.getElementById(id);
  const radios = () => [...doc.querySelectorAll('input[name="mode"]')];
  const isOff = () => radios().find((input) => input.checked)?.value === OFF;

  return Object.freeze({
    render(state) {
      el('unsupported').hidden = state.supported;
      el('controls').hidden = !state.supported;
      if (!state.supported) return;

      const isOff = state.mode === OFF;
      el('site').textContent = state.hostname;
      radios().forEach((input) => { input.checked = input.value === state.mode; });
      el('access-note').hidden = !isOff;
      el('once-section').hidden = !isOff;
    },

    setShortcut(shortcut) {
      el('once-shortcut').hidden = !shortcut;
      el('once-shortcut').textContent = shortcut ?? '';
    },

    // Chrome caps popups at 600 px. A status message takes the place of the
    // access note, and the one-time option steps aside while a reload is
    // pending, so the popup never needs a scrollbar.
    showStatus(message, needsReload) {
      el('status').textContent = message ?? '';
      el('reload').hidden = !needsReload;
      el('access-note').hidden = Boolean(message) || !isOff();
      if (needsReload) el('once-section').hidden = true;
    },

    hideOnce() {
      el('once-section').hidden = true;
    },

    setBusy(busy) {
      el('modes').disabled = busy;
      el('once').disabled = busy;
    },

    bind({ onModeChange, onOnce, onReload }) {
      radios().forEach((input) => {
        input.addEventListener('change', () => onModeChange(input.value));
      });
      el('once').addEventListener('click', () => onOnce());
      el('reload').addEventListener('click', () => onReload());
    },
  });
}
