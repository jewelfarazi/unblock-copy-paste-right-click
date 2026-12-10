// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { installPreventDefaultGuard } from '../../../src/main-world/prevent-default-guard.js';
import { installHandlerPropertyGuard } from '../../../src/main-world/handler-property-guard.js';
import { startAttributeCleaner } from '../../../src/main-world/attribute-cleaner.js';

// A detached element is not on window's event path, so only the guards
// (not the capture-phase shield) can stop the page from cancelling these.
const dispatchDetached = (setup, event) => {
  const el = document.createElement('div');
  setup(el);
  el.dispatchEvent(event);
  return event;
};

describe('installPreventDefaultGuard', () => {
  beforeAll(() => installPreventDefaultGuard(window));

  it('ignores preventDefault() on shielded events', () => {
    const event = dispatchDetached(
      (el) => el.addEventListener('contextmenu', (e) => e.preventDefault()),
      new MouseEvent('contextmenu', { cancelable: true }),
    );
    expect(event.defaultPrevented).toBe(false);
  });

  it('ignores returnValue = false on shielded events', () => {
    const event = dispatchDetached(
      (el) => el.addEventListener('copy', (e) => { e.returnValue = false; }),
      new Event('copy', { cancelable: true }),
    );
    expect(event.defaultPrevented).toBe(false);
  });

  it('still lets the page cancel other events', () => {
    const event = dispatchDetached(
      (el) => el.addEventListener('click', (e) => e.preventDefault()),
      new MouseEvent('click', { cancelable: true }),
    );
    expect(event.defaultPrevented).toBe(true);
  });

  it('still lets the page set returnValue on other events', () => {
    const event = dispatchDetached(
      (el) => el.addEventListener('submit', (e) => { e.returnValue = false; }),
      new Event('submit', { cancelable: true }),
    );
    expect(event.defaultPrevented).toBe(true);
  });

  it('keeps the native function name so pages cannot spot the patch easily', () => {
    expect(Event.prototype.preventDefault.name).toBe('preventDefault');
  });
});

describe('installHandlerPropertyGuard', () => {
  beforeAll(() => installHandlerPropertyGuard(window));

  it('ignores "return false" from on* property handlers of shielded events', () => {
    const event = dispatchDetached(
      (el) => { el.oncontextmenu = () => false; },
      new MouseEvent('contextmenu', { cancelable: true }),
    );
    expect(event.defaultPrevented).toBe(false);
  });

  it('still runs the handler and passes through other return values', () => {
    let calls = 0;
    const el = document.createElement('div');
    el.oncopy = () => { calls += 1; return 'kept'; };
    el.dispatchEvent(new Event('copy'));
    expect(calls).toBe(1);
    expect(el.oncopy()).toBe('kept');
  });

  it('allows clearing the handler', () => {
    const el = document.createElement('div');
    el.onpaste = () => false;
    el.onpaste = null;
    expect(el.onpaste).toBeNull();
  });

  it('guards handlers set on document', () => {
    document.onselectstart = () => false;
    const event = new Event('selectstart', { cancelable: true });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    document.onselectstart = null;
  });

  it('returns the page its own function from the getter', () => {
    const handler = () => false;
    const el = document.createElement('div');
    el.oncut = handler;
    expect(el.oncut).toBe(handler);
  });
});

describe('startAttributeCleaner', () => {
  it('removes blocking inline attributes already in the page', () => {
    document.body.innerHTML = '<div id="a" oncontextmenu="return false" onclick="1"></div>';
    const stop = startAttributeCleaner(document);
    const el = document.getElementById('a');
    expect(el.hasAttribute('oncontextmenu')).toBe(false);
    expect(el.hasAttribute('onclick')).toBe(true);
    stop();
  });

  it('removes blocking attributes added later', async () => {
    document.body.innerHTML = '';
    const stop = startAttributeCleaner(document);
    const el = document.createElement('p');
    el.setAttribute('onpaste', 'return false');
    document.body.appendChild(el);
    document.body.setAttribute('oncopy', 'return false');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.hasAttribute('onpaste')).toBe(false);
    expect(document.body.hasAttribute('oncopy')).toBe(false);
    stop();
  });
});
