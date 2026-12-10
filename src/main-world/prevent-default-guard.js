/**
 * Aggressive mode, part 1: makes the page unable to cancel shielded events.
 *
 * Pages cancel an event in two ways: calling event.preventDefault(), or the
 * older event.returnValue = false. This file replaces both on
 * Event.prototype, so for right-click, copy, paste and the other shielded
 * events they quietly do nothing. All other events behave normally.
 *
 * This catches listeners the Standard shield cannot reach, for example ones
 * the page attached before the extension was injected into an open tab.
 *
 * Runs in: the page's own JavaScript world ("MAIN"), because it must patch the
 * same Event.prototype the page's scripts use.
 */
import { shouldUnblock } from '../shared/event-rules.js';

const isShielded = (event) => Boolean(event) && shouldUnblock(event);

/**
 * @param {Window} win The page's window.
 */
export function installPreventDefaultGuard(win) {
  const proto = win.Event.prototype;
  const originalPreventDefault = proto.preventDefault;

  // Defined as an object method so the function keeps the name
  // "preventDefault", like the built-in one.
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
        // Setting returnValue to false is the legacy way to cancel an event.
        if (value === false && isShielded(this)) return;
        returnValue.set.call(this, value);
      },
    });
  }
}
