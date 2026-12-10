# Contributing

Thanks for helping. Bug reports, site reports and pull requests are all welcome.

## Reporting a site that is still blocked

Open a "Site still blocked" issue and include the page URL, the mode you
used (Standard or Aggressive) and what did not work. Do not include passwords,
account numbers or other personal data in screenshots or text.

## Finding your way around

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the extension is
built and which file does what. Every source file also starts with a comment
describing its job.

## Setting up

Requires Node.js 20 or later.

```sh
npm install
npx playwright install chromium   # once, for the E2E tests
npm run build
```

Load `dist/` at `chrome://extensions` with Developer mode on. After a change,
run `npm run build` again and click the reload icon on the extension's card.

## Making a change

1. Branch from `main`. Do not commit to `main` directly.
2. Write a failing test first, then the code that makes it pass.
   - Unit tests live in `tests/unit/`, mirroring `src/`.
   - Blocking techniques get a fixture page in `tests/e2e/fixtures/` and an
     E2E test that first proves the fixture blocks with the extension off.
3. Run everything before opening a pull request:
   ```sh
   npm run test:coverage   # must stay at 80% or more
   npm run test:e2e
   ```
4. Use conventional commit messages: `feat:`, `fix:`, `refactor:`, `docs:`,
   `test:`, `style:`, `chore:`.
5. Open a pull request and fill in the template.

## Code style

- Plain JavaScript (ES modules), bundled with esbuild. No minification: Web
  Store reviewers read the output.
- Small files organized by feature (`src/content`, `src/background`, ...),
  usually 200-400 lines and never more than 800.
- No mutation of objects or arrays; return new ones.
- No `console.log` in `src/`.
- No emojis in code, comments or documentation.

## Rules the extension must keep

These keep the extension private and easy for the Web Store to approve. A
pull request that breaks one will not be merged.

- **No new data collection.** No analytics, no network requests, no remote code.
- **No new install-time permissions.** Site access stays optional and per site.
- **One purpose:** unblocking right-click, selection, copy and paste.
  Unrelated features belong in a different extension.
