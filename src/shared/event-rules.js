/**
 * Decides which events the extension shields from page scripts.
 * Shared by the isolated-world content script and the main-world guard.
 */

const CLIPBOARD_KEYS = Object.freeze(['a', 'c', 'v', 'x']);
const CLIPBOARD_CODES = Object.freeze(['KeyA', 'KeyC', 'KeyV', 'KeyX']);
const PASTE_INPUT_TYPES = Object.freeze(['insertFromPaste', 'insertFromPasteAsQuotation']);
const ALWAYS_UNBLOCKED = Object.freeze(['contextmenu', 'copy', 'cut', 'paste', 'selectstart']);
const MOUSE_TYPES = Object.freeze(['mousedown', 'mouseup']);
const KEY_TYPES = Object.freeze(['keydown', 'keypress', 'keyup']);
const RIGHT_BUTTON = 2;

export const UNBLOCKED_EVENT_TYPES = Object.freeze([
  ...ALWAYS_UNBLOCKED,
  ...MOUSE_TYPES,
  ...KEY_TYPES,
  'beforeinput',
]);

export function isClipboardShortcut(event) {
  const hasModifier = Boolean(event.ctrlKey || event.metaKey);
  if (!hasModifier || event.altKey) return false;
  const key = String(event.key ?? '').toLowerCase();
  return CLIPBOARD_KEYS.includes(key) || CLIPBOARD_CODES.includes(event.code);
}

export function shouldUnblock(event) {
  const { type } = event;
  if (ALWAYS_UNBLOCKED.includes(type)) return true;
  if (MOUSE_TYPES.includes(type)) return event.button === RIGHT_BUTTON;
  if (KEY_TYPES.includes(type)) return isClipboardShortcut(event);
  if (type === 'beforeinput') return PASTE_INPUT_TYPES.includes(event.inputType);
  return false;
}
