import { MESSAGE_TYPES } from '../shared/messages.js';
import { startEventUnblocker } from './event-unblocker.js';

// Lives in the content script's isolated world, so the page cannot see or fake it.
const ACTIVE_FLAG = '__unblockCopyRightClickActive';

export function activate(win, runtime) {
  if (win[ACTIVE_FLAG]) return false;
  Object.defineProperty(win, ACTIVE_FLAG, { value: true });

  startEventUnblocker(win);

  // The background injects the selection CSS with USER origin, which beats
  // even the page's own !important rules. If the worker is unreachable the
  // event shielding above still works, so the failure is safe to ignore.
  runtime.sendMessage({ type: MESSAGE_TYPES.INJECT_CSS }).catch(() => undefined);
  return true;
}
