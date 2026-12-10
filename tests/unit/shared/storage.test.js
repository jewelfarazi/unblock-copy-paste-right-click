import { describe, expect, it, vi } from 'vitest';
import { loadSites, onSitesChanged, saveSiteMode } from '../../../src/shared/storage.js';
import { createFakeStorageArea } from '../../helpers/fake-chrome.js';

describe('loadSites', () => {
  it('reads one key per site and ignores unrelated keys and bad values', async () => {
    const area = createFakeStorageArea({
      'site:a.com': 'standard',
      'site:b.com': 'aggressive',
      'site:c.com': 'nonsense',
      theme: 'dark',
    });
    expect(await loadSites(area)).toEqual({ 'a.com': 'standard', 'b.com': 'aggressive' });
  });
});

describe('saveSiteMode', () => {
  it('stores an enabled site under its own key', async () => {
    const area = createFakeStorageArea();
    await saveSiteMode('a.com', 'standard', area);
    expect(area.dump()).toEqual({ 'site:a.com': 'standard' });
  });

  it('removes the key when the site is turned off', async () => {
    const area = createFakeStorageArea({ 'site:a.com': 'standard' });
    await saveSiteMode('a.com', 'off', area);
    expect(area.dump()).toEqual({});
  });

  it('rejects unknown modes', async () => {
    await expect(saveSiteMode('a.com', 'loud', createFakeStorageArea())).rejects.toThrow(/Unknown mode/);
  });
});

describe('onSitesChanged', () => {
  it('reloads sites when a site key changes in sync storage', async () => {
    const area = createFakeStorageArea({ 'site:a.com': 'standard' });
    const storageApi = { sync: area, onChanged: area.onChanged };
    const callback = vi.fn();
    onSitesChanged(callback, storageApi);

    await saveSiteMode('b.com', 'aggressive', area);
    await vi.waitFor(() => expect(callback).toHaveBeenCalledWith({ 'a.com': 'standard', 'b.com': 'aggressive' }));
  });

  it('ignores changes in other areas or to unrelated keys', async () => {
    const area = createFakeStorageArea();
    const storageApi = { sync: area, onChanged: area.onChanged };
    const callback = vi.fn();
    onSitesChanged(callback, storageApi);

    area.onChanged.emit({ 'site:a.com': { newValue: 'standard' } }, 'local');
    area.onChanged.emit({ theme: { newValue: 'dark' } }, 'sync');
    await Promise.resolve();
    expect(callback).not.toHaveBeenCalled();
  });
});
