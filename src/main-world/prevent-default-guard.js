/**
 * Aggressive mode, page (MAIN) world: makes preventDefault() and
 * returnValue = false do nothing for shielded events. This catches listeners
 * the capture-phase shield cannot reach, such as ones the page added before
 * the extension was injected into an already-open tab.
 */
import { shouldUnblock } from '../shared/event-rules.js';

const isShielded = (event) => Boolean(event) && shouldUnblock(event);

export function installPreventDefaultGuard(win) {
  const proto = win.Event.prototype;
  const originalPreventDefault = proto.preventDefault;

  const guarded = {
    preventDefault() {
      if (isShielded(this)) return undefined;
      return originalPreventDefault.call(this);
    },
  };
  Object.defineProperty(proto, 'preventDefault', {
    ...Object.getOwnPropertyDescriptor(proto, 'preventDefault'),
    value: guarded.preventDefault,
  });

  const returnValue = Object.getOwnPropertyDescriptor(proto, 'returnValue');
  if (returnValue?.set) {
    Object.defineProperty(proto, 'returnValue', {
      ...returnValue,
      set(value) {
        if (value === false && isShielded(this)) return;
        returnValue.set.call(this, value);
      },
    });
  }
}
