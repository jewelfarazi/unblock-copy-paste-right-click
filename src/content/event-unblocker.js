/**
 * Event unblocker: the core of Standard mode.
 *
 * How it works:
 *   A browser event travels from `window` down to the clicked element
 *   (capture phase), then back up (bubble phase). We add our listener on
 *   `window` in the capture phase, so it runs before any listener on
 *   `document`, `body` or an element, including inline handlers such as
 *   <body oncontextmenu="return false">.
 *
 *   For events that shouldUnblock() picks, we call stopImmediatePropagation().
 *   The page's own handlers then never run, so they cannot cancel anything.
 *   We never call preventDefault(), so the browser still does its normal
 *   job: shows the right-click menu, copies the text, pastes into the field.
 *
 * Runs in: the content script's isolated world (see src/content/main.js).
 */
import { UNBLOCKED_EVENT_TYPES, shouldUnblock } from '../shared/event-rules.js';

const LISTENER_OPTIONS = Object.freeze({ capture: true });

function handleEvent(event) {
  if (shouldUnblock(event)) event.stopImmediatePropagation();
}

/**
 * Starts shielding events on `target`.
 *
 * @param {Window} target Usually the frame's `window`.
 * @returns {() => void} A function that removes the listeners again.
 */
export function startEventUnblocker(target) {
  UNBLOCKED_EVENT_TYPES.forEach((type) => target.addEventListener(type, handleEvent, LISTENER_OPTIONS));
  return function stop() {
    UNBLOCKED_EVENT_TYPES.forEach((type) => target.removeEventListener(type, handleEvent, LISTENER_OPTIONS));
  };
}
