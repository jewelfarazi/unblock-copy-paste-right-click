/**
 * Small in-memory fakes of the chrome.* APIs, for unit tests.
 *
 * Source modules take chrome APIs as parameters (for example
 * createScriptSyncer(chrome.scripting)), so tests pass these fakes instead.
 * Each method is a vi.fn() spy, so tests can also check how it was called.
 */
import { vi } from 'vitest';

/** Fake of a chrome event (addListener / removeListener), plus emit() to fire it. */
export function createFakeEvent() {
  const listeners = new Set();
  return {
    addListener: (fn) => listeners.add(fn),
    removeListener: (fn) => listeners.delete(fn),
    hasListener: (fn) => listeners.has(fn),
    emit: (...args) => [...listeners].map((fn) => fn(...args)),
  };
}

/**
 * Fake chrome.storage area. Fires onChanged with the same shape as Chrome.
 * dump() returns the current contents.
 */
export function createFakeStorageArea(initial = {}, areaName = 'sync') {
  let data = { ...initial };
  const onChanged = createFakeEvent();

  const emitChanges = (before, after) => {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    const changes = Object.fromEntries(
      [...keys]
        .filter((k) => before[k] !== after[k])
        .map((k) => [k, { oldValue: before[k], newValue: after[k] }]),
    );
    if (Object.keys(changes).length > 0) onChanged.emit(changes, areaName);
  };

  return {
    onChanged,
    dump: () => ({ ...data }),
    get: vi.fn(async (keys) => {
      if (keys === null || keys === undefined) return { ...data };
      const list = Array.isArray(keys) ? keys : [keys];
      return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, data[k]]));
    }),
    set: vi.fn(async (items) => {
      const before = data;
      data = { ...data, ...items };
      emitChanges(before, data);
    }),
    remove: vi.fn(async (keys) => {
      const list = new Set(Array.isArray(keys) ? keys : [keys]);
      const before = data;
      data = Object.fromEntries(Object.entries(data).filter(([k]) => !list.has(k)));
      emitChanges(before, data);
    }),
  };
}

/** Fake chrome.scripting that remembers registered content scripts. */
export function createFakeScripting() {
  let registered = [];
  return {
    registered: () => registered,
    getRegisteredContentScripts: vi.fn(async (filter = {}) =>
      filter.ids ? registered.filter((s) => filter.ids.includes(s.id)) : registered),
    registerContentScripts: vi.fn(async (scripts) => {
      registered = [...registered, ...scripts];
    }),
    unregisterContentScripts: vi.fn(async (filter = {}) => {
      registered = filter.ids ? registered.filter((s) => !filter.ids.includes(s.id)) : [];
    }),
    insertCSS: vi.fn(async () => undefined),
    executeScript: vi.fn(async () => [{ result: undefined }]),
  };
}

/** Fake chrome.permissions. request() always grants, like a user clicking Allow. */
export function createFakePermissions(grantedOrigins = []) {
  let granted = new Set(grantedOrigins);
  return {
    onRemoved: createFakeEvent(),
    contains: vi.fn(async ({ origins = [] }) => origins.every((o) => granted.has(o))),
    request: vi.fn(async ({ origins = [] }) => {
      granted = new Set([...granted, ...origins]);
      return true;
    }),
    remove: vi.fn(async ({ origins = [] }) => {
      granted = new Set([...granted].filter((o) => !origins.includes(o)));
      return true;
    }),
  };
}
