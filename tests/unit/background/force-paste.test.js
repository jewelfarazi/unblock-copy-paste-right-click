// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FORCE_PASTE_MENU_ID,
  createForcePasteClickHandler,
  forcePaste,
  registerForcePasteMenu,
} from '../../../src/background/force-paste.js';
import { createFakeScripting } from '../../helpers/fake-chrome.js';

const mockClipboard = (readText) => {
  Object.defineProperty(navigator, 'clipboard', { value: { readText }, configurable: true });
};

describe('registerForcePasteMenu', () => {
  it('creates a single menu item for editable fields', async () => {
    const contextMenus = { removeAll: vi.fn(async () => undefined), create: vi.fn() };
    await registerForcePasteMenu(contextMenus);
    expect(contextMenus.removeAll).toHaveBeenCalled();
    expect(contextMenus.create).toHaveBeenCalledWith({
      id: FORCE_PASTE_MENU_ID,
      title: 'Force paste',
      contexts: ['editable'],
    });
  });
});

describe('createForcePasteClickHandler', () => {
  it('runs forcePaste in the clicked frame', () => {
    const scripting = createFakeScripting();
    const handle = createForcePasteClickHandler(scripting);
    handle({ menuItemId: FORCE_PASTE_MENU_ID, frameId: 5 }, { id: 3 });
    expect(scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 3, frameIds: [5] },
      func: forcePaste,
    });
  });

  it('ignores other menu items and clicks without a tab', () => {
    const scripting = createFakeScripting();
    const handle = createForcePasteClickHandler(scripting);
    handle({ menuItemId: 'other', frameId: 0 }, { id: 3 });
    handle({ menuItemId: FORCE_PASTE_MENU_ID, frameId: 0 }, undefined);
    expect(scripting.executeScript).not.toHaveBeenCalled();
  });

  it('swallows injection failures on pages Chrome protects', async () => {
    const scripting = createFakeScripting();
    scripting.executeScript.mockRejectedValueOnce(new Error('Cannot access a chrome:// URL'));
    const handle = createForcePasteClickHandler(scripting);
    expect(() => handle({ menuItemId: FORCE_PASTE_MENU_ID, frameId: 0 }, { id: 3 })).not.toThrow();
    await Promise.resolve();
  });
});

describe('forcePaste', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('inserts clipboard text with insertText when the browser supports it', async () => {
    document.body.innerHTML = '<input id="f">';
    document.getElementById('f').focus();
    mockClipboard(async () => 'hello');
    document.execCommand = vi.fn(() => true);
    expect(await forcePaste()).toEqual({ ok: true });
    expect(document.execCommand).toHaveBeenCalledWith('insertText', false, 'hello');
  });

  it('falls back to setting the value at the cursor and firing input', async () => {
    document.body.innerHTML = '<input id="f" value="ab">';
    const field = document.getElementById('f');
    field.focus();
    field.setSelectionRange(1, 1);
    const onInput = vi.fn();
    field.addEventListener('input', onInput);
    mockClipboard(async () => 'XY');
    document.execCommand = vi.fn(() => false);

    expect(await forcePaste()).toEqual({ ok: true });
    expect(field.value).toBe('aXYb');
    expect(field.selectionStart).toBe(3);
    expect(onInput).toHaveBeenCalledTimes(1);
  });

  it('explains when clipboard access is denied', async () => {
    document.body.innerHTML = '<input id="f">';
    document.getElementById('f').focus();
    mockClipboard(async () => { throw new Error('denied'); });
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    expect(await forcePaste()).toEqual({ ok: false, reason: 'clipboard-denied' });
    expect(alertSpy).toHaveBeenCalledWith(expect.stringMatching(/clipboard/i));
  });

  it('reports fields it cannot write to', async () => {
    document.body.innerHTML = '<div id="d" tabindex="0"></div>';
    document.getElementById('d').focus();
    mockClipboard(async () => 'x');
    document.execCommand = vi.fn(() => false);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    expect(await forcePaste()).toEqual({ ok: false, reason: 'unsupported-field' });
    expect(alertSpy).toHaveBeenCalled();
  });
});
