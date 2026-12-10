import { describe, expect, it } from 'vitest';
import {
  UNBLOCKED_EVENT_TYPES,
  isClipboardShortcut,
  shouldUnblock,
} from '../../../src/shared/event-rules.js';

const key = (overrides) => ({ type: 'keydown', key: 'c', code: 'KeyC', ...overrides });

describe('isClipboardShortcut', () => {
  it.each(['a', 'c', 'v', 'x'])('accepts Ctrl+%s', (letter) => {
    expect(isClipboardShortcut(key({ key: letter, ctrlKey: true }))).toBe(true);
  });

  it('accepts Cmd on macOS', () => {
    expect(isClipboardShortcut(key({ metaKey: true }))).toBe(true);
  });

  it('accepts Ctrl+Shift+V (paste as plain text)', () => {
    expect(isClipboardShortcut(key({ key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true }))).toBe(true);
  });

  it('uses the physical key code on non-Latin keyboard layouts', () => {
    expect(isClipboardShortcut(key({ key: 'с', code: 'KeyC', ctrlKey: true }))).toBe(true);
  });

  it('ignores the letter without a modifier', () => {
    expect(isClipboardShortcut(key({}))).toBe(false);
  });

  it('ignores combinations that include Alt', () => {
    expect(isClipboardShortcut(key({ ctrlKey: true, altKey: true }))).toBe(false);
  });

  it('ignores other shortcuts', () => {
    expect(isClipboardShortcut(key({ key: 's', code: 'KeyS', ctrlKey: true }))).toBe(false);
  });
});

describe('shouldUnblock', () => {
  it.each(['contextmenu', 'copy', 'cut', 'paste', 'selectstart'])('always unblocks %s', (type) => {
    expect(shouldUnblock({ type })).toBe(true);
  });

  it('unblocks right-button mousedown and mouseup', () => {
    expect(shouldUnblock({ type: 'mousedown', button: 2 })).toBe(true);
    expect(shouldUnblock({ type: 'mouseup', button: 2 })).toBe(true);
  });

  it('leaves left-button clicks alone', () => {
    expect(shouldUnblock({ type: 'mousedown', button: 0 })).toBe(false);
  });

  it.each(['keydown', 'keypress', 'keyup'])('unblocks clipboard shortcuts on %s', (type) => {
    expect(shouldUnblock(key({ type, ctrlKey: true }))).toBe(true);
  });

  it('leaves ordinary typing alone', () => {
    expect(shouldUnblock(key({ key: 'h', code: 'KeyH' }))).toBe(false);
  });

  it('unblocks beforeinput only for paste input types', () => {
    expect(shouldUnblock({ type: 'beforeinput', inputType: 'insertFromPaste' })).toBe(true);
    expect(shouldUnblock({ type: 'beforeinput', inputType: 'insertText' })).toBe(false);
  });

  it('ignores unrelated events', () => {
    expect(shouldUnblock({ type: 'click' })).toBe(false);
  });

  it('lists every event type it can unblock', () => {
    expect(UNBLOCKED_EVENT_TYPES).toEqual(expect.arrayContaining([
      'contextmenu', 'copy', 'cut', 'paste', 'selectstart',
      'mousedown', 'mouseup', 'keydown', 'keypress', 'keyup', 'beforeinput',
    ]));
    expect(Object.isFrozen(UNBLOCKED_EVENT_TYPES)).toBe(true);
  });
});
