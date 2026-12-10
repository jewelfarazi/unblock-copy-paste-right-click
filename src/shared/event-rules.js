/**
 * Event rules: decides which browser events the extension shields from the
 * page's own scripts.
 *
 * Websites block right-click, copy and paste by listening for these events and
 * cancelling them. Both the content script (Standard mode) and the page-world
 * guard (Aggressive mode) ask shouldUnblock(event) whether to step in.
 *
 * Used by: src/content/event-unblocker.js, src/main-world/*.js
 */

/** Letters of the clipboard shortcuts: Select all, Copy, Paste, Cut. */
const CLIPBOARD_KEYS = Object.freeze(['a', 'c', 'v', 'x']);

/**
 * The same shortcuts by physical key. event.key is a different letter on
 * non-Latin keyboard layouts (for example Cyrillic), but event.code is not.
 */
const CLIPBOARD_CODES = Object.freeze(['KeyA', 'KeyC', 'KeyV', 'KeyX']);

/** InputEvent.inputType values that mean "the user is pasting". */
const PASTE_INPUT_TYPES = Object.freeze(['insertFromPaste', 'insertFromPasteAsQuotation']);

/** Events that only ever relate to right-click, selection or the clipboard. */
const ALWAYS_UNBLOCKED = Object.freeze(['contextmenu', 'copy', 'cut', 'paste', 'selectstart']);

/** Mouse events that we shield only for the right button. */
const MOUSE_TYPES = Object.freeze(['mousedown', 'mouseup']);

/** Keyboard events that we shield only for clipboard shortcuts. */
const KEY_TYPES = Object.freeze(['keydown', 'keypress', 'keyup']);

/** MouseEvent.button value for the right (secondary) button. */
const RIGHT_BUTTON = 2;

/** Every event type the extension listens for. */
export const UNBLOCKED_EVENT_TYPES = Object.freeze([
  ...ALWAYS_UNBLOCKED,
  ...MOUSE_TYPES,
  ...KEY_TYPES,
  'beforeinput',
]);

/**
 * True for Ctrl or Cmd plus A, C, V or X (Shift allowed, so Ctrl+Shift+V,
 * "paste as plain text", counts). Combinations with Alt are left alone because
 * they are usually unrelated app shortcuts.
 *
 * @param {KeyboardEvent} event
 * @returns {boolean}
 */
export function isClipboardShortcut(event) {
  const hasModifier = Boolean(event.ctrlKey || event.metaKey);
  if (!hasModifier || event.altKey) return false;
  const key = String(event.key ?? '').toLowerCase();
  return CLIPBOARD_KEYS.includes(key) || CLIPBOARD_CODES.includes(event.code);
}

/**
 * Decides whether the page should be kept from seeing or cancelling an event.
 * Ordinary clicks and typing always return false, so normal page behavior is
 * untouched.
 *
 * @param {Event} event
 * @returns {boolean} true to shield the event from the page.
 */
export function shouldUnblock(event) {
  const { type } = event;
  if (ALWAYS_UNBLOCKED.includes(type)) return true;
  if (MOUSE_TYPES.includes(type)) return event.button === RIGHT_BUTTON;
  if (KEY_TYPES.includes(type)) return isClipboardShortcut(event);
  // Some sites block paste by cancelling "beforeinput" instead of "paste".
  if (type === 'beforeinput') return PASTE_INPUT_TYPES.includes(event.inputType);
  return false;
}
