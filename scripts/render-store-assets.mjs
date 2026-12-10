/**
 * Renders the Chrome Web Store listing images into assets/store/.
 * Sizes follow the store's requirements: screenshots 1280x800, small promo
 * tile 440x280, marquee 1400x560.
 */
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marquee, promoTile, screenshotModes, screenshotOverview } from './store-assets/templates.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'assets/store');

const ASSETS = Object.freeze([
  { file: 'screenshot-1-overview.png', width: 1280, height: 800, render: screenshotOverview },
  { file: 'screenshot-2-modes.png', width: 1280, height: 800, render: screenshotModes },
  { file: 'promo-tile-440x280.png', width: 440, height: 280, render: promoTile },
  { file: 'marquee-1400x560.png', width: 1400, height: 560, render: marquee },
]);

const [popupCss, popupHtml, icon] = await Promise.all([
  readFile(resolve(root, 'src/popup/popup.css'), 'utf8'),
  readFile(resolve(root, 'src/popup/popup.html'), 'utf8'),
  readFile(resolve(root, 'assets/icons/icon-128.png')),
]);
const iconUri = `data:image/png;base64,${icon.toString('base64')}`;
const popupMain = popupHtml
  .slice(popupHtml.indexOf('<main'), popupHtml.indexOf('</main>') + '</main>'.length)
  .replace('../icons/icon-32.png', iconUri);
const ctx = Object.freeze({ popupCss, popupMain, iconUri });

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1, colorScheme: 'light' });
  for (const asset of ASSETS) {
    await page.setViewportSize({ width: asset.width, height: asset.height });
    await page.setContent(asset.render(ctx));
    // The store rejects images with transparency in screenshots and tiles.
    await page.screenshot({ path: resolve(outDir, asset.file), omitBackground: false });
  }
} finally {
  await browser.close();
}
process.stdout.write(`Rendered ${ASSETS.length} store images into ${outDir}\n`);
