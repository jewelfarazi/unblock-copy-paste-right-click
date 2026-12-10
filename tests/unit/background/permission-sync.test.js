import { describe, expect, it } from 'vitest';
import {
  pruneSitesWithoutPermission,
  watchRemovedPermissions,
} from '../../../src/background/permission-sync.js';
import { createFakePermissions, createFakeStorageArea } from '../../helpers/fake-chrome.js';

describe('pruneSitesWithoutPermission', () => {
  it('turns off sites whose host permission was revoked', async () => {
    const area = createFakeStorageArea({ 'site:a.com': 'standard', 'site:b.com': 'aggressive' });
    const permissions = createFakePermissions(['*://b.com/*']);
    const remaining = await pruneSitesWithoutPermission({ permissions, area });
    expect(remaining).toEqual({ 'b.com': 'aggressive' });
    expect(area.dump()).toEqual({ 'site:b.com': 'aggressive' });
  });
});

describe('watchRemovedPermissions', () => {
  it('turns off the matching site when Chrome reports a removed origin', async () => {
    const area = createFakeStorageArea({ 'site:a.com': 'standard', 'site:b.com': 'standard' });
    const permissions = createFakePermissions();
    watchRemovedPermissions({ permissions, area });

    await Promise.all(permissions.onRemoved.emit({ origins: ['*://a.com/*'] }));
    expect(area.dump()).toEqual({ 'site:b.com': 'standard' });
  });

  it('ignores removals that are not site patterns', async () => {
    const area = createFakeStorageArea({ 'site:a.com': 'standard' });
    const permissions = createFakePermissions();
    watchRemovedPermissions({ permissions, area });

    await Promise.all(permissions.onRemoved.emit({ permissions: ['clipboardRead'] }));
    await Promise.all(permissions.onRemoved.emit({ origins: ['<all_urls>'] }));
    expect(area.dump()).toEqual({ 'site:a.com': 'standard' });
  });
});
