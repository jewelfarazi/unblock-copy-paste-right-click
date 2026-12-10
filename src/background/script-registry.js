/**
 * Keeps chrome.scripting's registered content scripts in step with the
 * per-site settings, so scripts run only on sites the user enabled.
 */
import { MODES, hostsWithModes, matchPatternForHost } from '../shared/site-settings.js';

export const SCRIPT_IDS = Object.freeze({
  CONTENT: 'ucr-content',
  MAIN_WORLD: 'ucr-main-world',
});

export const SCRIPT_FILES = Object.freeze({
  CONTENT: 'content.js',
  MAIN_WORLD: 'main-world.js',
});

const ALL_IDS = Object.freeze(Object.values(SCRIPT_IDS));

const COMMON_OPTIONS = Object.freeze({
  runAt: 'document_start',
  allFrames: true,
  matchOriginAsFallback: true,
  persistAcrossSessions: true,
});

export function buildContentScripts(sites) {
  const enabled = hostsWithModes(sites, [MODES.STANDARD, MODES.AGGRESSIVE]).map(matchPatternForHost);
  const aggressive = hostsWithModes(sites, [MODES.AGGRESSIVE]).map(matchPatternForHost);

  const content = enabled.length === 0 ? [] : [{
    ...COMMON_OPTIONS,
    id: SCRIPT_IDS.CONTENT,
    js: [SCRIPT_FILES.CONTENT],
    matches: enabled,
  }];

  const mainWorld = aggressive.length === 0 ? [] : [{
    ...COMMON_OPTIONS,
    id: SCRIPT_IDS.MAIN_WORLD,
    js: [SCRIPT_FILES.MAIN_WORLD],
    matches: aggressive,
    world: 'MAIN',
  }];

  return [...content, ...mainWorld];
}

async function replaceScripts(scripting, sites) {
  const existing = await scripting.getRegisteredContentScripts({ ids: [...ALL_IDS] });
  if (existing.length > 0) {
    await scripting.unregisterContentScripts({ ids: existing.map((script) => script.id) });
  }
  const desired = buildContentScripts(sites);
  if (desired.length > 0) await scripting.registerContentScripts(desired);
}

/**
 * Returns sync(sites). Calls are queued so two quick setting changes cannot
 * interleave their unregister/register steps.
 */
export function createScriptSyncer(scripting) {
  let queue = Promise.resolve();
  return function sync(sites) {
    const run = queue.then(() => replaceScripts(scripting, sites));
    queue = run.catch(() => undefined);
    return run;
  };
}
