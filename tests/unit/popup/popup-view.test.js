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

  it('shows the site, checks its mode and explains it', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'aggressive' });
    expect($('controls').hidden).toBe(false);
    expect($('site').textContent).toBe('a.com');
    expect(radio('aggressive').checked).toBe(true);
    expect($('hint').textContent).toMatch(/break/i);
  });

  it('hides the one-time button when the site is already enabled', () => {
    view.render({ supported: true, hostname: 'a.com', mode: 'standard' });
    expect($('once').hidden).toBe(true);
    view.render({ supported: true, hostname: 'a.com', mode: 'off' });
    expect($('once').hidden).toBe(false);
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
