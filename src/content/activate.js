/**
 * Turns the unblocker on in one frame.
 *
 * The same frame can receive the content script more than once, for example
 * when a site is enabled (registered script) and the user also clicks
 * "Unblock this page only" (injected script). The flag below makes the second
 * run do nothing, so listeners are never added twice.
 */
import { MESSAGE_TYPES } from '../shared/messages.js';
import { startEventUnblocker } from './event-unblocker.js';

/**
 * Stored on the frame's window inside the content script's isolated world.
 * Page scripts live in a different world, so they cannot see or fake it.
 */
const ACTIVE_FLAG = '__unblockCopyRightClickActive';

/**
 * @param {Window} win The frame's window.
 * @param {typeof chrome.runtime} runtime Used to message the service worker.
 * @returns {boolean} true if it started, false if it was already running.
 */
export function activate(win, runtime) {
  if (win[ACTIVE_FLAG]) return false;
  Object.defineProperty(win, ACTIVE_FLAG, { value: true });

  startEventUnblocker(win);

  // Content scripts cannot inject CSS with "USER" origin themselves, so ask
  // the service worker to do it (see src/background/css-injector.js). If the
  // worker is unreachable, event shielding above still works, so the failure
  // is safe to ignore.
  runtime.sendMessage({ type: MESSAGE_TYPES.INJECT_CSS }).catch(() => undefined);
  return true;
}
