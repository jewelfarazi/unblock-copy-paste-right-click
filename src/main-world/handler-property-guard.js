/**
 * Aggressive mode, page (MAIN) world: wraps handlers assigned through
 * properties such as element.oncontextmenu = () => false, so their
 * "return false" no longer cancels the event. The getter hands back the
 * page's own function, so page code that reads the property sees no change.
 */
import { shouldUnblock } from '../shared/event-rules.js';

const HANDLER_PROPERTIES = Object.freeze(['oncontextmenu', 'oncopy', 'oncut', 'onpaste', 'onselectstart']);

function wrapHandler(handler, originals) {
  const wrapped = function (event, ...rest) {
    const result = handler.call(this, event, ...rest);
    return result === false && event && shouldUnblock(event) ? undefined : result;
  };
  originals.set(wrapped, handler);
  return wrapped;
}

function guardProperty(target, property, originals) {
  const descriptor = Object.getOwnPropertyDescriptor(target, property);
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

export function installHandlerPropertyGuard(win) {
  const originals = new WeakMap();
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
