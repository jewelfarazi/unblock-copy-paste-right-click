import { describe, expect, it, vi } from 'vitest';
import { applyMode, getUnblockOnceShortcut, loadPopupState, unblockOnce } from '../../../src/popup/popup-controller.js';
import { createFakePermissions, createFakeScripting } from '../../helpers/fake-chrome.js';

const tabsWith = (tab) => ({ query: vi.fn(async () => (tab ? [tab] : [])) });
const baseState = Object.freeze({ supported: true, tabId: 9, hostname: 'a.com', mode: 'off' });

const deps = (overrides = {}) => ({
  permissions: createFakePermissions(),
  scripting: createFakeScripting(),
  saveSiteMode: vi.fn(async () => undefined),
  ...overrides,
});

describe('loadPopupState', () => {
  it('describes the active tab and its saved mode', async () => {
    const state = await loadPopupState({
      tabs: tabsWith({ id: 9, url: 'https://a.com/page' }),
      loadSites: async () => ({ 'a.com': 'aggressive' }),
    });
    expect(state).toEqual({ supported: true, tabId: 9, hostname: 'a.com', mode: 'aggressive' });
  });

  it('marks protected pages and missing tabs as unsupported', async () => {
    const loadSites = async () => ({});
    expect(await loadPopupState({ tabs: tabsWith({ id: 1, url: 'chrome://extensions' }), loadSites }))
      .toEqual({ supported: false });
    expect(await loadPopupState({ tabs: tabsWith(undefined), loadSites })).toEqual({ supported: false });
  });
});

describe('applyMode', () => {
  it('asks for site access first, then saves and injects right away', async () => {
    const d = deps();
    const result = await applyMode({ ...d, state: baseState, nextMode: 'standard' });
    expect(d.permissions.request).toHaveBeenCalledWith({ origins: ['*://a.com/*'] });
    expect(d.saveSiteMode).toHaveBeenCalledWith('a.com', 'standard');
    expect(d.scripting.executeScript).toHaveBeenCalledWith(expect.objectContaining({ files: ['content.js'] }));
    expect(result).toMatchObject({ mode: 'standard', needsReload: false });
  });

  it('calls permissions.request before anything else is awaited', async () => {
    const order = [];
    const permissions = { request: vi.fn(async () => { order.push('request'); return true; }) };
    const saveSiteMode = vi.fn(async () => { order.push('save'); });
    await applyMode({ ...deps({ permissions, saveSiteMode }), state: baseState, nextMode: 'standard' });
    expect(order[0]).toBe('request');
  });

  it('changes nothing when access is refused', async () => {
    const permissions = { request: vi.fn(async () => false) };
    const d = deps({ permissions });
    const result = await applyMode({ ...d, state: baseState, nextMode: 'aggressive' });
    expect(d.saveSiteMode).not.toHaveBeenCalled();
    expect(result).toMatchObject({ mode: 'off', needsReload: false });
    expect(result.message).toMatch(/not granted/i);
  });

  it('injects the main-world guard when switching to aggressive', async () => {
    const d = deps();
    await applyMode({ ...d, state: { ...baseState, mode: 'standard' }, nextMode: 'aggressive' });
    expect(d.permissions.request).not.toHaveBeenCalled();
    expect(d.scripting.executeScript).toHaveBeenCalledWith(expect.objectContaining({ world: 'MAIN' }));
  });

  it('asks for a reload when stepping down from aggressive to standard', async () => {
    const d = deps();
    const result = await applyMode({ ...d, state: { ...baseState, mode: 'aggressive' }, nextMode: 'standard' });
    expect(d.scripting.executeScript).not.toHaveBeenCalled();
    expect(result).toMatchObject({ mode: 'standard', needsReload: true });
  });

  it('turns the site off, gives back site access and asks for a reload', async () => {
    const d = deps();
    const result = await applyMode({ ...d, state: { ...baseState, mode: 'standard' }, nextMode: 'off' });
    expect(d.saveSiteMode).toHaveBeenCalledWith('a.com', 'off');
    expect(d.permissions.remove).toHaveBeenCalledWith({ origins: ['*://a.com/*'] });
    expect(result).toMatchObject({ mode: 'off', needsReload: true });
  });

  it('still reports success when giving back access fails', async () => {
    const permissions = { remove: vi.fn(async () => { throw new Error('required permission'); }) };
    const d = deps({ permissions });
    const result = await applyMode({ ...d, state: { ...baseState, mode: 'standard' }, nextMode: 'off' });
    expect(result.mode).toBe('off');
  });

  it('does nothing when the mode is unchanged', async () => {
    const d = deps();
    const result = await applyMode({ ...d, state: baseState, nextMode: 'off' });
    expect(d.saveSiteMode).not.toHaveBeenCalled();
    expect(result).toEqual({ mode: 'off', message: null, needsReload: false });
  });

  it('suggests a reload when immediate injection fails', async () => {
    const scripting = createFakeScripting();
    scripting.executeScript.mockRejectedValue(new Error('tab gone'));
    const result = await applyMode({ ...deps({ scripting }), state: baseState, nextMode: 'standard' });
    expect(result).toMatchObject({ mode: 'standard', needsReload: true });
  });
});

describe('unblockOnce', () => {
  it('injects into the tab without saving anything', async () => {
    const scripting = createFakeScripting();
    const result = await unblockOnce({ scripting, state: baseState });
    expect(scripting.executeScript).toHaveBeenCalledWith(expect.objectContaining({ files: ['content.js'] }));
    expect(result.message).toMatch(/until you reload/i);
    expect(result.ok).toBe(true);
  });

  it('reports failure', async () => {
    const scripting = createFakeScripting();
    scripting.executeScript.mockRejectedValue(new Error('nope'));
    const result = await unblockOnce({ scripting, state: baseState });
    expect(result.message).toMatch(/could not/i);
    expect(result.ok).toBe(false);
  });
});

describe('getUnblockOnceShortcut', () => {
  it('returns the shortcut the user has assigned', async () => {
    const commands = { getAll: vi.fn(async () => [
      { name: '_execute_action', shortcut: '' },
      { name: 'unblock-tab-once', shortcut: '⌥⇧U' },
    ]) };
    expect(await getUnblockOnceShortcut(commands)).toBe('⌥⇧U');
  });

  it('returns an empty string when no shortcut is set or the call fails', async () => {
    expect(await getUnblockOnceShortcut({ getAll: async () => [{ name: 'unblock-tab-once' }] })).toBe('');
    expect(await getUnblockOnceShortcut({ getAll: async () => { throw new Error('x'); } })).toBe('');
  });
});
