// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startEventUnblocker } from '../../../src/content/event-unblocker.js';

const fire = (target, event) => {
  target.dispatchEvent(event);
  return event;
};

describe('startEventUnblocker', () => {
  let stop;
  let box;

  beforeEach(() => {
    document.body.innerHTML = '<p id="text">Some text</p><input id="box">';
    box = document.getElementById('box');
    stop = startEventUnblocker(window);
  });

  afterEach(() => {
    stop();
    document.body.oncontextmenu = null;
    document.oncopy = null;
  });

  it('keeps addEventListener blockers from running', () => {
    const blocker = vi.fn((e) => e.preventDefault());
    document.addEventListener('contextmenu', blocker);
    const event = fire(document.body, new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(blocker).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    document.removeEventListener('contextmenu', blocker);
  });

  it('keeps "return false" property handlers from cancelling the event', () => {
    document.body.oncontextmenu = () => false;
    const event = fire(document.body, new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(event.defaultPrevented).toBe(false);
  });

  it('keeps copy handlers from rewriting the clipboard', () => {
    const tamper = vi.fn();
    document.oncopy = tamper;
    fire(document.getElementById('text'), new Event('copy', { bubbles: true, cancelable: true }));
    expect(tamper).not.toHaveBeenCalled();
  });

  it('keeps paste blockers on inputs from running', () => {
    const blocker = vi.fn((e) => e.preventDefault());
    box.addEventListener('paste', blocker);
    const event = fire(box, new Event('paste', { bubbles: true, cancelable: true }));
    expect(blocker).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('keeps blockers of Ctrl+V on keydown from running', () => {
    const blocker = vi.fn((e) => e.preventDefault());
    box.addEventListener('keydown', blocker);
    fire(box, new KeyboardEvent('keydown', { key: 'v', code: 'KeyV', ctrlKey: true, bubbles: true, cancelable: true }));
    expect(blocker).not.toHaveBeenCalled();
  });

  it('keeps blockers of paste through beforeinput from running', () => {
    const blocker = vi.fn((e) => e.preventDefault());
    box.addEventListener('beforeinput', blocker);
    fire(box, new InputEvent('beforeinput', { inputType: 'insertFromPaste', bubbles: true, cancelable: true }));
    expect(blocker).not.toHaveBeenCalled();
  });

  it('lets ordinary typing reach the page', () => {
    const handler = vi.fn();
    box.addEventListener('keydown', handler);
    fire(box, new KeyboardEvent('keydown', { key: 'h', code: 'KeyH', bubbles: true }));
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('lets left clicks reach the page', () => {
    const handler = vi.fn();
    document.addEventListener('mousedown', handler);
    fire(document.body, new MouseEvent('mousedown', { button: 0, bubbles: true }));
    expect(handler).toHaveBeenCalledTimes(1);
    document.removeEventListener('mousedown', handler);
  });

  it('stops shielding after stop() is called', () => {
    stop();
    const blocker = vi.fn();
    document.addEventListener('contextmenu', blocker);
    fire(document.body, new MouseEvent('contextmenu', { bubbles: true }));
    expect(blocker).toHaveBeenCalledTimes(1);
    document.removeEventListener('contextmenu', blocker);
    stop = startEventUnblocker(window);
  });
});
