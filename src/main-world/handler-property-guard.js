/**
 * Aggressive mode, part 2: neutralizes "return false" in on* handlers.
 *
 * A page can block right-click with
 *   element.oncontextmenu = () => false;
 * Returning false from such a handler cancels the event inside the browser,
 * without calling preventDefault(), so part 1 cannot catch it.
 *
 * This file wraps the setters of those on* properties. Each handler the page
 * assigns still runs, but if it returns false for a shielded event, the
 * wrapper returns undefined instead, so nothing is cancelled. Reading the
 * property gives back the page's own function, so page code that checks it
 * sees no difference.
 *
 * Runs in: the page's own JavaScript world ("MAIN").
 */
import { shouldUnblock } from '../shared/event-rules.js';

/** The handler properties sites use to block right-click, copy and paste. */
const HANDLER_PROPERTIES = Object.freeze(['oncontextmenu', 'oncopy', 'oncut', 'onpaste', 'onselectstart']);

/**
 * Wraps one page handler. `originals` remembers wrapper -> original so the
 * getter can return the original.
 */
function wrapHandler(handler, originals) {
  const wrapped = function (event, ...rest) {
    const result = handler.call(this, event, ...rest);
    return result === false && event && shouldUnblock(event) ? undefined : result;
  };
  originals.set(wrapped, handler);
  return wrapped;
}

/** Replaces one on* property on one prototype with the wrapping version. */
function guardProperty(target, property, originals) {
  const descriptor = Object.getOwnPropertyDescriptor(target, property);
  // The property may not exist on this prototype, or may be locked.
  if (!descriptor?.set || !descriptor.configurable) return;

  Object.defineProperty(target, property, {
    ...descriptor,
    get() {
      const current = descriptor.get.call(this);
      return originals.get(current) ?? current;
    },
    set(value) {
      const next = typeof value === 'function' ? wrapHandler(value, originals) : value;
      descriptor.set.call(this, next);
    },
  });
}

/**
 * @param {Window} win The page's window.
 */
export function installHandlerPropertyGuard(win) {
  const originals = new WeakMap();

  // On* properties are defined on several prototypes; guard each that exists.
  const targets = [
    win.HTMLElement?.prototype,
    win.SVGElement?.prototype,
    win.Document?.prototype,
    win.Window?.prototype,
    win,
  ].filter(Boolean);

  targets.forEach((target) => {
    HANDLER_PROPERTIES.forEach((property) => guardProperty(target, property, originals));
  });
}
