/**
 * Popup DOM rendering and event wiring. No chrome.* calls here.
 */
const HINTS = Object.freeze({
  off: 'The site behaves as its owner intended.',
  standard: 'Restores right-click, text selection, copy and paste. Works on most sites.',
  aggressive: 'Also overrides the page\'s own scripts. Use it only when Standard is not enough; it can break parts of the site.',
});

export function createPopupView(doc) {
  const el = (id) => doc.getElementById(id);
  const radios = () => [...doc.querySelectorAll('input[name="mode"]')];

  return Object.freeze({
    render(state) {
      el('unsupported').hidden = state.supported;
      el('controls').hidden = !state.supported;
      if (!state.supported) return;

      el('site').textContent = state.hostname;
      radios().forEach((input) => { input.checked = input.value === state.mode; });
      el('hint').textContent = HINTS[state.mode];
      el('once').hidden = state.mode !== 'off';
    },

    showStatus(message, needsReload) {
      el('status').textContent = message ?? '';
      el('reload').hidden = !needsReload;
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
