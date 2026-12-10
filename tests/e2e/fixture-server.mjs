/**
 * Tiny static server for the E2E fixture pages in tests/e2e/fixtures/.
 * Started automatically by Playwright (see playwright.config.js).
 * Serves only .html files from that folder.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.FIXTURE_PORT ?? 4173);
const fixturesDir = resolve(dirname(fileURLToPath(import.meta.url)), 'fixtures');

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, `http://localhost:${PORT}`);
  const filePath = normalize(join(fixturesDir, pathname));
  if (!filePath.startsWith(fixturesDir) || !filePath.endsWith('.html')) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(filePath);
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

server.listen(PORT, () => process.stdout.write(`Fixtures on http://localhost:${PORT}\n`));
