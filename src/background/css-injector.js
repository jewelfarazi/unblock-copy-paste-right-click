/**
 * CSS injector: answers the content script's request for the selection CSS.
 *
 * Why the service worker does this: only chrome.scripting.insertCSS can inject
 * CSS with origin "USER", which beats the page's own !important rules. Content
 * scripts cannot call it, so they send an INJECT_CSS message and we inject
 * into exactly the frame that asked.
 */
import { MESSAGE_TYPES } from '../shared/messages.js';
import { UNBLOCK_CSS } from '../shared/unblock-css.js';

/**
 * @param {object} deps
 * @param {typeof chrome.scripting} deps.scripting
 * @param {string} deps.extensionId Our own ID, to check the sender.
 * @returns {(message: any, sender: chrome.runtime.MessageSender) => boolean}
 *   A chrome.runtime.onMessage listener.
 */
export function createCssMessageHandler({ scripting, extensionId }) {
  return function handleMessage(message, sender) {
    if (message?.type !== MESSAGE_TYPES.INJECT_CSS) return false;
    // Web pages cannot message us (the manifest has no externally_connectable),
    // but check the sender anyway, as defense in depth.
    if (sender.id !== extensionId || !sender.tab) return false;

    scripting
      .insertCSS({
        target: { tabId: sender.tab.id, frameIds: [sender.frameId] },
        css: UNBLOCK_CSS,
        origin: 'USER',
      })
      // The frame may have navigated away already; nothing to recover.
      .catch(() => undefined);

    // false = we send no reply, so Chrome can close the message channel.
    return false;
  };
}
