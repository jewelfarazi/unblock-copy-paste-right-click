/**
 * Packs dist/ into release/unblock-copy-paste-right-click-v<version>.zip for upload
 * to the Chrome Web Store. Run through "npm run zip", which builds first.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(root, 'dist');
const releaseDir = resolve(root, 'release');

const manifest = JSON.parse(await readFile(resolve(distDir, 'manifest.json'), 'utf8'));
if ('host_permissions' in manifest) {
  throw new Error('dist/ looks like an E2E build (it grants host permissions). Run "npm run build" first.');
}

const zipPath = resolve(releaseDir, `unblock-copy-paste-right-click-v${manifest.version}.zip`);
await mkdir(releaseDir, { recursive: true });
if (existsSync(zipPath)) await rm(zipPath);

execFileSync('zip', ['-r', '-X', '-q', zipPath, '.', '-x', '.*'], { cwd: distDir, stdio: 'inherit' });
process.stdout.write(`Created ${zipPath}\n`);
