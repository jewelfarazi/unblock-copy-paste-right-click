// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPopupView } from '../../../src/popup/popup-view.js';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(resolve(here, '../../../src/popup/popup.html'), 'utf8');
const $ = (id) => document.getElementById(id);
const radio = (value) => document.querySelector(`input[name="mode"][value="${value}"]`);
const optionFor = (value) => radio(value).closest('.mode');

describe('popup markup', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
  });

  it.each(['off', 'standard', 'aggressive'])('always shows a plain description for %s', (value) => {
    const description = optionFor(value).querySelector('.mode__description');
    expect(description.textContent.trim().length).toBeGreaterThan(20);
    expect(radio(value).getAttribute('aria-describedby')).toBe(description.id);
  });

  it('marks Standard as the recommended choice', () => {
    expect(optionFor('standard').textContent).toMatch(/recommended/i);
  });

  it('warns that Aggressive can break the site', () => {
    expect(optionFor('aggressive').textContent).toMatch(/break/i);
  });

  it('explains what the one-time option does', () => {
    expect($('once-section').textContent).toMatch(/until you reload or leave/i);
    expect($('once-section').textContent).toMatch(/nothing is saved/i);
  });
});

describe('createPopupView', () => {
  let view;

  beforeEach(() => {
    document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
    view = createPopupView(document);
  });

  it('shows the unsupported notice on protected pages', () => {
    view.render({ supported: false });
    expect($('unsupported').hidden).toBe(false);
    expect($('controls').hidden).toBe(true);
  });

  it('shows the site and checks its saved mode', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'aggressive' });
    expect($('controls').hidden).toBe(false);
    expect($('site').textContent).toBe('a.com');
    expect(radio('aggressive').checked).toBe(true);
    expect(radio('standard').checked).toBe(false);
  });

  it('warns about the access prompt only while the site is off', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    expect($('access-note').hidden).toBe(false);
    view.render({ supported: true, hostname: 'a.com', mode: 'standard' });
    expect($('access-note').hidden).toBe(true);
  });

  it('offers the one-time option only while the site is off', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'standard' });
    expect($('once-section').hidden).toBe(true);
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    expect($('once-section').hidden).toBe(false);
  });

  it('shows the real keyboard shortcut, or nothing when none is set', () => {
    view.setShortcut('Alt+Shift+U');
    expect($('once-shortcut').hidden).toBe(false);
    expect($('once-shortcut').textContent).toContain('Alt+Shift+U');
    view.setShortcut('');
    expect($('once-shortcut').hidden).toBe(true);
  });

  // Chrome caps popups at 600 px; these keep the popup short enough to never scroll.
  it('hides the access note while a status message is shown', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    view.showStatus('Chrome access was not granted, so nothing changed.', false);
    expect($('access-note').hidden).toBe(true);
    view.showStatus(null, false);
    expect($('access-note').hidden).toBe(false);
  });

  it('hides the one-time section while a reload is pending', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    view.showStatus('Turned off for this site.', true);
    expect($('once-section').hidden).toBe(true);
  });

  it('hides the one-time section once the page has been unblocked', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    view.hideOnce();
    expect($('once-section').hidden).toBe(true);
  });

  it('shows status and the reload button when needed', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    view.showStatus('Turned off.', true);
    expect($('status').textContent).toBe('Turned off.');
    expect($('reload').hidden).toBe(false);
    view.showStatus(null, false);
    expect($('status').textContent).toBe('');
    expect($('reload').hidden).toBe(true);
  });

  it('reports mode changes, once and reload clicks', () => {
    const onModeChange = vi.fn();
    const onOnce = vi.fn();
    const onReload = vi.fn();
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    view.bind({ onModeChange, onOnce, onReload });

    radio('standard').click();
    $('once').click();
    $('reload').click();

    expect(onModeChange).toHaveBeenCalledWith('standard');
    expect(onOnce).toHaveBeenCalledTimes(1);
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('can lock the controls while a change is applied', () => {
    view.setBusy(true);
    expect($('modes').disabled).toBe(true);
    expect($('once').disabled).toBe(true);
    view.setBusy(false);
    expect($('modes').disabled).toBe(false);
  });
});
