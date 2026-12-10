import { describe, expect, it } from 'vitest';
import {
  MODES,
  getSiteMode,
  hostnameFromUrl,
  hostsWithModes,
  isSupportedUrl,
  matchPatternForHost,
  sanitizeMode,
  withSiteMode,
} from '../../../src/shared/site-settings.js';

describe('hostnameFromUrl', () => {
  it('returns the hostname of http and https pages', () => {
    expect(hostnameFromUrl('https://example.com/a?b=1')).toBe('example.com');
    expect(hostnameFromUrl('http://localhost:4173/page')).toBe('localhost');
  });

  it('returns null for other schemes and junk', () => {
    expect(hostnameFromUrl('chrome://extensions')).toBeNull();
    expect(hostnameFromUrl('file:///tmp/a.html')).toBeNull();
    expect(hostnameFromUrl('not a url')).toBeNull();
    expect(hostnameFromUrl(undefined)).toBeNull();
  });
});

describe('isSupportedUrl', () => {
  it('accepts ordinary web pages', () => {
    expect(isSupportedUrl('https://example.com/')).toBe(true);
  });

  it('rejects pages Chrome never lets extensions script', () => {
    expect(isSupportedUrl('https://chromewebstore.google.com/detail/x')).toBe(false);
    expect(isSupportedUrl('https://chrome.google.com/webstore/detail/x')).toBe(false);
    expect(isSupportedUrl('chrome://settings')).toBe(false);
  });

  it('still accepts other chrome.google.com pages', () => {
    expect(isSupportedUrl('https://chrome.google.com/other')).toBe(true);
  });
});

describe('matchPatternForHost', () => {
  it('covers http and https on any path', () => {
    expect(matchPatternForHost('example.com')).toBe('*://example.com/*');
  });
});

describe('sanitizeMode', () => {
  it('keeps valid modes and maps anything else to off', () => {
    expect(sanitizeMode('standard')).toBe(MODES.STANDARD);
    expect(sanitizeMode('aggressive')).toBe(MODES.AGGRESSIVE);
    expect(sanitizeMode('bogus')).toBe(MODES.OFF);
    expect(sanitizeMode(undefined)).toBe(MODES.OFF);
  });
});

describe('withSiteMode', () => {
  it('returns a new object with the site added', () => {
    const sites = Object.freeze({ 'a.com': MODES.STANDARD });
    const next = withSiteMode(sites, 'b.com', MODES.AGGRESSIVE);
    expect(next).toEqual({ 'a.com': 'standard', 'b.com': 'aggressive' });
    expect(next).not.toBe(sites);
  });

  it('removes the site when set to off', () => {
    const sites = Object.freeze({ 'a.com': MODES.STANDARD, 'b.com': MODES.STANDARD });
    expect(withSiteMode(sites, 'a.com', MODES.OFF)).toEqual({ 'b.com': 'standard' });
  });

  it('rejects unknown modes', () => {
    expect(() => withSiteMode({}, 'a.com', 'loud')).toThrow(/Unknown mode/);
  });
});

describe('getSiteMode', () => {
  it('defaults to off', () => {
    expect(getSiteMode({}, 'a.com')).toBe(MODES.OFF);
    expect(getSiteMode({ 'a.com': MODES.AGGRESSIVE }, 'a.com')).toBe(MODES.AGGRESSIVE);
  });
});

describe('hostsWithModes', () => {
  it('lists hosts whose mode is in the given set, sorted', () => {
    const sites = { 'c.com': 'standard', 'a.com': 'aggressive', 'b.com': 'standard' };
    expect(hostsWithModes(sites, [MODES.STANDARD])).toEqual(['b.com', 'c.com']);
    expect(hostsWithModes(sites, [MODES.STANDARD, MODES.AGGRESSIVE])).toEqual(['a.com', 'b.com', 'c.com']);
  });
});
