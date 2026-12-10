/**
 * Renders assets/icons/icon.svg to the PNG sizes the manifest and the
 * Web Store need. The 128 px icon keeps the 16 px transparent margin the
 * store asks for; the small toolbar sizes are cropped to the artwork so they
 * stay legible.
 */
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const iconsDir = resolve(root, 'assets/icons');

const SIZES = Object.freeze([
  { size: 16, viewBox: '16 16 96 96' },
  { size: 32, viewBox: '16 16 96 96' },
  { size: 48, viewBox: '8 8 112 112' },
  { size: 128, viewBox: '0 0 128 128' },
]);

const svg = await readFile(resolve(iconsDir, 'icon.svg'), 'utf8');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const { size, viewBox } of SIZES) {
    const sized = svg
      .replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`)
      .replace('<svg ', `<svg width="${size}" height="${size}" `);
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${sized}`);
    await page.screenshot({ path: resolve(iconsDir, `icon-${size}.png`), omitBackground: true });
  }
} finally {
  await browser.close();
}
process.stdout.write(`Rendered ${SIZES.length} icons into ${iconsDir}\n`);
