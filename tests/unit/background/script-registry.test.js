import { describe, expect, it } from 'vitest';
import {
  SCRIPT_FILES,
  SCRIPT_IDS,
  buildContentScripts,
  createScriptSyncer,
} from '../../../src/background/script-registry.js';
import { createFakeScripting } from '../../helpers/fake-chrome.js';

describe('buildContentScripts', () => {
  it('returns nothing when no site is enabled', () => {
    expect(buildContentScripts({})).toEqual([]);
  });

  it('registers the content script at document_start in every frame of enabled sites', () => {
    const [script] = buildContentScripts({ 'b.com': 'standard', 'a.com': 'aggressive' });
    expect(script).toMatchObject({
      id: SCRIPT_IDS.CONTENT,
      js: [SCRIPT_FILES.CONTENT],
      matches: ['*://a.com/*', '*://b.com/*'],
      runAt: 'document_start',
      allFrames: true,
      matchOriginAsFallback: true,
      persistAcrossSessions: true,
    });
  });

  it('adds the main-world guard only for aggressive sites', () => {
    const scripts = buildContentScripts({ 'a.com': 'aggressive', 'b.com': 'standard' });
    expect(scripts).toHaveLength(2);
    expect(scripts[1]).toMatchObject({
      id: SCRIPT_IDS.MAIN_WORLD,
      js: [SCRIPT_FILES.MAIN_WORLD],
      matches: ['*://a.com/*'],
      world: 'MAIN',
      runAt: 'document_start',
    });
  });
});

describe('createScriptSyncer', () => {
  it('replaces previously registered scripts with the current set', async () => {
    const scripting = createFakeScripting();
    const sync = createScriptSyncer(scripting);

    await sync({ 'a.com': 'aggressive' });
    expect(scripting.registered().map((s) => s.id)).toEqual([SCRIPT_IDS.CONTENT, SCRIPT_IDS.MAIN_WORLD]);

    await sync({ 'a.com': 'standard' });
    expect(scripting.registered().map((s) => s.id)).toEqual([SCRIPT_IDS.CONTENT]);

    await sync({});
    expect(scripting.registered()).toEqual([]);
  });

  it('runs overlapping syncs one after another so the last one wins', async () => {
    const scripting = createFakeScripting();
    const sync = createScriptSyncer(scripting);
    await Promise.all([sync({ 'a.com': 'standard' }), sync({ 'b.com': 'standard' })]);
    expect(scripting.registered()).toHaveLength(1);
    expect(scripting.registered()[0].matches).toEqual(['*://b.com/*']);
  });

  it('keeps working after a failed sync', async () => {
    const scripting = createFakeScripting();
    scripting.registerContentScripts.mockRejectedValueOnce(new Error('boom'));
    const sync = createScriptSyncer(scripting);
    await expect(sync({ 'a.com': 'standard' })).rejects.toThrow('boom');
    await sync({ 'b.com': 'standard' });
    expect(scripting.registered()[0].matches).toEqual(['*://b.com/*']);
  });
});
