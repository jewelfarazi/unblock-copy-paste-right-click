// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { activate } from '../../../src/content/activate.js';
import { MESSAGE_TYPES } from '../../../src/shared/messages.js';

const createWindowStub = () => ({ addEventListener: vi.fn(), removeEventListener: vi.fn() });
const createRuntime = (result = Promise.resolve()) => ({ sendMessage: vi.fn(() => result) });

describe('activate', () => {
  it('starts the unblocker and asks the background to inject the CSS', () => {
    const win = createWindowStub();
    const runtime = createRuntime();
    expect(activate(win, runtime)).toBe(true);
    expect(win.addEventListener).toHaveBeenCalledWith('contextmenu', expect.any(Function), { capture: true });
    expect(runtime.sendMessage).toHaveBeenCalledWith({ type: MESSAGE_TYPES.INJECT_CSS });
  });

  it('does nothing the second time in the same frame', () => {
    const win = createWindowStub();
    const runtime = createRuntime();
    activate(win, runtime);
    const listenerCount = win.addEventListener.mock.calls.length;
    expect(activate(win, runtime)).toBe(false);
    expect(win.addEventListener.mock.calls.length).toBe(listenerCount);
    expect(runtime.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('survives the background being unreachable', async () => {
    const runtime = createRuntime(Promise.reject(new Error('Receiving end does not exist')));
    expect(() => activate(createWindowStub(), runtime)).not.toThrow();
    await Promise.resolve();
  });
});
