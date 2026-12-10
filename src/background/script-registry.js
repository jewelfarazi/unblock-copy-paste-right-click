/**
 * Script registry: keeps Chrome's registered content scripts in step with the
 * per-site settings.
 *
 * Instead of listing content scripts in manifest.json (which would run them on
 * every site), we register them at runtime with chrome.scripting, only for the
 * sites the user enabled. Whenever settings change, sync() replaces the old
 * registration with a fresh one.
 */
import { MODES, hostsWithModes, matchPatternForHost } from '../shared/site-settings.js';

/**
 * IDs Chrome stores for our registered scripts. "ucr" stands for the
 * extension's original name; the IDs stay unchanged because Chrome keeps
 * registrations across browser restarts and we must be able to find them.
 */
export const SCRIPT_IDS = Object.freeze({
  CONTENT: 'ucr-content',
  MAIN_WORLD: 'ucr-main-world',
});

/** Bundled files in dist/ (see scripts/build.mjs). */
export const SCRIPT_FILES = Object.freeze({
  CONTENT: 'content.js',
  MAIN_WORLD: 'main-world.js',
});

const ALL_IDS = Object.freeze(Object.values(SCRIPT_IDS));

const COMMON_OPTIONS = Object.freeze({
  // Run before the page's own scripts, so our listeners are first in line.
  runAt: 'document_start',
  // Also run inside iframes of the same site.
  allFrames: true,
  // Also run in about:blank and srcdoc iframes created by the site.
  matchOriginAsFallback: true,
  // Keep the registration after the browser restarts.
  persistAcrossSessions: true,
});

/**
 * Works out which content scripts should be registered for these settings.
 *
 * @param {Record<string, string>} sites e.g. { "a.com": "standard" }
 * @returns {object[]} Registrations for chrome.scripting.registerContentScripts.
 *   Empty when no site is enabled.
 */
export function buildContentScripts(sites) {
  const enabled = hostsWithModes(sites, [MODES.STANDARD, MODES.AGGRESSIVE]).map(matchPatternForHost);
  const aggressive = hostsWithModes(sites, [MODES.AGGRESSIVE]).map(matchPatternForHost);

  // Standard shield: on every enabled site, in both modes.
  const content = enabled.length === 0 ? [] : [{
    ...COMMON_OPTIONS,
    id: SCRIPT_IDS.CONTENT,
    js: [SCRIPT_FILES.CONTENT],
    matches: enabled,
  }];

  // Page-world guard: only on Aggressive sites.
  const mainWorld = aggressive.length === 0 ? [] : [{
    ...COMMON_OPTIONS,
    id: SCRIPT_IDS.MAIN_WORLD,
    js: [SCRIPT_FILES.MAIN_WORLD],
    matches: aggressive,
    world: 'MAIN',
  }];

  return [...content, ...mainWorld];
}

/** Removes our existing registrations, then registers the current set. */
async function replaceScripts(scripting, sites) {
  const existing = await scripting.getRegisteredContentScripts({ ids: [...ALL_IDS] });
  if (existing.length > 0) {
    await scripting.unregisterContentScripts({ ids: existing.map((script) => script.id) });
  }
  const desired = buildContentScripts(sites);
  if (desired.length > 0) await scripting.registerContentScripts(desired);
}

/**
 * Creates sync(sites). Calls are queued, so two quick setting changes cannot
 * interleave their unregister and register steps; the last call always wins.
 *
 * @param {typeof chrome.scripting} scripting
 * @returns {(sites: Record<string, string>) => Promise<void>}
 */
export function createScriptSyncer(scripting) {
  let queue = Promise.resolve();
  return function sync(sites) {
    const run = queue.then(() => replaceScripts(scripting, sites));
    // A failed sync must not block the ones after it.
    queue = run.catch(() => undefined);
    return run;
  };
}
