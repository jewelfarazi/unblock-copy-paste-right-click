/**
 * Message types sent between parts of the extension with
 * chrome.runtime.sendMessage. Kept in one place so sender and receiver
 * cannot drift apart.
 */
export const MESSAGE_TYPES = Object.freeze({
  /** Content script -> service worker: "inject the selection CSS into my frame". */
  INJECT_CSS: 'ucr/inject-css',
});
