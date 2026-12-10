/**
 * Shields clipboard and right-click events from page scripts.
 *
 * A capture-phase listener on window runs before any listener on document or
 * an element, including inline handlers such as oncontextmenu="return false".
 * stopImmediatePropagation() keeps the page's code from ever seeing the event,
 * while the browser's default action (native menu, copy, paste) still happens
 * because preventDefault() is never called.
 */
import { UNBLOCKED_EVENT_TYPES, shouldUnblock } from '../shared/event-rules.js';

const LISTENER_OPTIONS = Object.freeze({ capture: true });

function handleEvent(event) {
  if (shouldUnblock(event)) event.stopImmediatePropagation();
}

export function startEventUnblocker(target) {
  UNBLOCKED_EVENT_TYPES.forEach((type) => target.addEventListener(type, handleEvent, LISTENER_OPTIONS));
  return function stop() {
    UNBLOCKED_EVENT_TYPES.forEach((type) => target.removeEventListener(type, handleEvent, LISTENER_OPTIONS));
  };
}
