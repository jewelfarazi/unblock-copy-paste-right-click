/**
 * Builds the extension into dist/ (or dist-e2e/ with --e2e).
 *
 * Usage:
 *   npm run build       -> dist/      (load this in Chrome, or zip it for the store)
 *   npm run build:e2e   -> dist-e2e/  (used only by the E2E tests)
 *
 * What it does:
 *   1. Bundles each entry point and its imports into one plain script with
 *      esbuild. Content scripts cannot use ES module imports, so bundling is
 *      required.
 *   2. Writes manifest.json, taking the version from package.json.
 *   3. Copies the popup's HTML and CSS and the PNG icons.
 *
 * The output is bundled but not minified: Web Store reviewers read the code,
 * and readable code is reviewed faster.
 *
 * The E2E build differs in two ways: it grants localhost access up front,
 * because automated tests cannot click Chrome's permission prompt, and it
 * keeps the popup's E2E_ONLY test hook.
 */
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isE2e = process.argv.includes('--e2e');
const outdir = resolve(root, isE2e ? 'dist-e2e' : 'dist');

const fromRoot = (path) => resolve(root, path);
const readJson = async (path) => JSON.parse(await readFile(fromRoot(path), 'utf8'));

/** Step 1: one bundled script per entry point. */
async function bundleScripts() {
  await build({
    absWorkingDir: root,
    entryPoints: {
      background: 'src/background/main.js',
      content: 'src/content/main.js',
      'main-world': 'src/main-world/main.js',
      'popup/popup': 'src/popup/main.js',
    },
    outdir,
    bundle: true,
    format: 'iife',
    target: 'chrome120',
    legalComments: 'none',
    logLevel: 'warning',
    // Deletes code inside `E2E_ONLY: { ... }` blocks from the store build.
    dropLabels: isE2e ? [] : ['E2E_ONLY'],
  });
}

/** Step 2: manifest.json, with the version from package.json. */
async function writeManifest() {
  const [pkg, template] = await Promise.all([readJson('package.json'), readJson('src/manifest.json')]);
  const manifest = {
    ...template,
    version: pkg.version,
    ...(isE2e ? { host_permissions: ['*://localhost/*'] } : {}),
  };
  await writeFile(resolve(outdir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

/** Step 3: files that need no bundling. The icon's SVG source is not shipped. */
async function copyStatic() {
  await mkdir(resolve(outdir, 'popup'), { recursive: true });
  await Promise.all([
    cp(fromRoot('src/popup/popup.html'), resolve(outdir, 'popup/popup.html')),
    cp(fromRoot('src/popup/popup.css'), resolve(outdir, 'popup/popup.css')),
    cp(fromRoot('assets/icons'), resolve(outdir, 'icons'), {
      recursive: true,
      filter: (src) => !src.endsWith('.svg'),
    }),
  ]);
}

await rm(outdir, { recursive: true, force: true });
await bundleScripts();
await Promise.all([writeManifest(), copyStatic()]);
process.stdout.write(`Built ${isE2e ? 'E2E ' : ''}extension in ${outdir}\n`);
