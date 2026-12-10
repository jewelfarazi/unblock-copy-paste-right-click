import { describe, expect, it, vi } from 'vitest';
import { badgeForMode, createBadgeUpdater } from '../../../src/background/badge.js';

const createAction = () => ({
  setBadgeText: vi.fn(async () => undefined),
  setBadgeBackgroundColor: vi.fn(async () => undefined),
});

describe('badgeForMode', () => {
  it('shows nothing when off, ON for standard and MAX for aggressive', () => {
    expect(badgeForMode('off').text).toBe('');
    expect(badgeForMode('standard').text).toBe('ON');
    expect(badgeForMode('aggressive').text).toBe('MAX');
  });
});

describe('createBadgeUpdater', () => {
  it('sets the badge for a tab on an enabled site', async () => {
    const action = createAction();
    const update = createBadgeUpdater({ action, loadSites: async () => ({ 'a.com': 'aggressive' }) });
    await update.tab({ id: 1, url: 'https://a.com/x' });
    expect(action.setBadgeText).toHaveBeenCalledWith({ tabId: 1, text: 'MAX' });
    expect(action.setBadgeBackgroundColor).toHaveBeenCalledWith({ tabId: 1, color: expect.any(String) });
  });

  it('clears the badge when the URL is unknown (no host access)', async () => {
    const action = createAction();
    const update = createBadgeUpdater({ action, loadSites: async () => ({ 'a.com': 'standard' }) });
    await update.tab({ id: 2 });
    expect(action.setBadgeText).toHaveBeenCalledWith({ tabId: 2, text: '' });
  });

  it('refreshes every open tab', async () => {
    const action = createAction();
    const tabs = { query: vi.fn(async () => [{ id: 1, url: 'https://a.com' }, { id: 2, url: 'https://b.com' }]) };
    const update = createBadgeUpdater({ action, loadSites: async () => ({ 'a.com': 'standard' }) });
    await update.all(tabs);
    expect(action.setBadgeText).toHaveBeenCalledWith({ tabId: 1, text: 'ON' });
    expect(action.setBadgeText).toHaveBeenCalledWith({ tabId: 2, text: '' });
  });

  it('ignores tabs that closed before the badge was set', async () => {
    const action = createAction();
    action.setBadgeText.mockRejectedValueOnce(new Error('No tab with id: 9'));
    const update = createBadgeUpdater({ action, loadSites: async () => ({}) });
    await expect(update.tab({ id: 9, url: 'https://a.com' })).resolves.toBeUndefined();
  });
});
