# Unblock Copy, Paste & Right-Click

Chrome extension (Manifest V3) that re-enables right-click, text selection,
copy and paste on websites that block them, on sites the user chooses.

## Use it locally

```sh
npm install
npm run build
```

Open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and
choose the `dist/` folder. Pin the extension, open a site that blocks
right-click, click the icon and pick Standard.

## How it works

| Layer | File | What it does |
|---|---|---|
| Event shield | `src/content/event-unblocker.js` | Capture-phase listener on `window` that calls `stopImmediatePropagation()` for right-click, copy, cut, paste, selection and clipboard shortcuts. The page's handlers never run; the browser's default action still happens. |
| Selection CSS | `src/shared/unblock-css.js` | `user-select: text !important`, injected by the service worker with `origin: "USER"` so it beats the page's own `!important` rules and inline styles. |
| Aggressive mode | `src/main-world/` | Runs in the page's own JavaScript context: makes `preventDefault()` and `return false` do nothing for those events, and removes inline `oncontextmenu`-style attributes. |
| Per-site control | `src/background/script-registry.js` | Registers content scripts only for enabled sites, at `document_start`, in all frames. |
| Popup | `src/popup/` | Off / Standard / Aggressive per site. Asks for host access for that one site when it is turned on, and removes it when turned off. |
| Force paste | `src/background/force-paste.js` | Right-click menu item that types in the clipboard text, for fields that undo a real paste. |

Site settings are stored in `chrome.storage.sync`, one key per site
(`site:<hostname>`).

## Scripts

| Command | Purpose |
|---|---|
| `npm test` | Unit tests (Vitest, jsdom) |
| `npm run test:coverage` | Unit tests with coverage; fails below 80% |
| `npm run test:e2e` | Builds `dist-e2e/` and runs Playwright against local fixture pages. Needs `npx playwright install chromium` once. |
| `npm run build` | Builds the extension into `dist/` |
| `npm run zip` | Builds and packs `release/unblock-copy-paste-right-click-v<version>.zip` for the Web Store |
| `npm run icons` | Renders `assets/icons/icon.svg` to PNGs |
| `npm run store-assets` | Renders the Web Store screenshots and promo tiles into `assets/store/` |

The E2E build grants `*://localhost/*` up front because automated tests
cannot click Chrome's permission prompt. Never upload `dist-e2e/`; the zip
script refuses to pack a build that has host permissions.

## Publishing

See `docs/store/submission-checklist.md` and `docs/store/listing.md`.
