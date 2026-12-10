import { MESSAGE_TYPES } from '../shared/messages.js';
import { UNBLOCK_CSS } from '../shared/unblock-css.js';

/**
 * Handles the content script's request for the selection CSS. Only our own
 * content scripts can reach this handler (no externally_connectable), but the
 * sender is still checked.
 */
export function createCssMessageHandler({ scripting, extensionId }) {
  return function handleMessage(message, sender) {
    if (message?.type !== MESSAGE_TYPES.INJECT_CSS) return false;
    if (sender.id !== extensionId || !sender.tab) return false;

    scripting
      .insertCSS({
        target: { tabId: sender.tab.id, frameIds: [sender.frameId] },
        css: UNBLOCK_CSS,
        origin: 'USER',
      })
      // The frame may have navigated away already; nothing to recover.
      .catch(() => undefined);
    return false;
  };
}
