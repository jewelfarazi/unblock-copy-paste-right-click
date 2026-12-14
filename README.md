# Unblock Copy, Paste & Right-Click

[![CI](https://github.com/jewelfarazi/unblock-copy-paste-right-click/actions/workflows/ci.yml/badge.svg)](https://github.com/jewelfarazi/unblock-copy-paste-right-click/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/iklnmejadakcadellcllbmijnlgjkpbn?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/unblock-copy-paste-right/iklnmejadakcadellcllbmijnlgjkpbn)

A Chrome extension that re-enables right-click, text selection, copy and paste
on websites that block them. It runs only on the sites you choose.

![The popup and its three modes](assets/store/screenshot-2-modes.png)

## Features

- **Right-click** works again, with Chrome's normal menu.
- **Text selection** works again, even where the site forces `user-select: none`.
- **Copy** gives you the text you selected, without "Read more at..." lines added by the site.
- **Paste** works in fields that refuse it, such as "confirm email" boxes.
- **Force paste** from the right-click menu, for fields that undo a normal paste.
- **This page only:** unblock the current page once, without saving the site (Alt+Shift+U).

## Privacy

- No data is collected or sent anywhere. No analytics, no servers, no remote code.
- No permission warning at install. The extension asks Chrome for access to a
  site only when you turn it on there, and gives the access back when you turn it off.
- Your list of enabled sites stays in Chrome's own sync storage.

Full policy: [jewelfarazi.me/unblock-copy-paste-right-click/privacy-policy](https://jewelfarazi.me/unblock-copy-paste-right-click/privacy-policy/)
(source: [docs/privacy-policy.md](docs/privacy-policy.md)).

## Install

**From the Chrome Web Store:** [Unblock Copy, Paste & Right-Click](https://chromewebstore.google.com/detail/unblock-copy-paste-right/iklnmejadakcadellcllbmijnlgjkpbn).

**From source:**

```sh
git clone https://github.com/jewelfarazi/unblock-copy-paste-right-click.git
cd unblock-copy-paste-right-click
npm install
npm run build
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load
unpacked** and choose the `dist/` folder.

## How to use it

Click the extension icon on a site that blocks copying and pick a mode:

| Mode | What it does |
|---|---|
| **Off** | The default. Does nothing; the site works as usual. |
| **Standard** (recommended) | Unblocks right-click, text selection, copy and paste. Works on most sites. |
| **Aggressive** | Also overrides the site's own code. Use only if Standard did not work; some site features may break. |

Your choice is remembered per site. The toolbar badge shows **ON** for
Standard and **MAX** for Aggressive.

## How it works

For a full walkthrough of the code, start with
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

| Layer | File | What it does |
|---|---|---|
| Event shield | `src/content/event-unblocker.js` | Capture-phase listener on `window` that calls `stopImmediatePropagation()` for right-click, copy, cut, paste, selection and clipboard shortcuts. The page's handlers never run; the browser's default action still happens. |
| Selection CSS | `src/shared/unblock-css.js` | `user-select: text !important`, injected with `origin: "USER"` so it beats the page's own `!important` rules and inline styles. |
| Aggressive mode | `src/main-world/` | Runs in the page's own JavaScript context: makes `preventDefault()` and `return false` do nothing for those events, and removes inline `oncontextmenu`-style attributes. |
| Per-site control | `src/background/script-registry.js` | Registers content scripts only for enabled sites, at `document_start`, in all frames. |
| Popup | `src/popup/` | Off / Standard / Aggressive per site, plus the one-time unblock. |
| Force paste | `src/background/force-paste.js` | Right-click menu item that types in the clipboard text. |

## Development

Requires Node.js 20 or later.

| Command | Purpose |
|---|---|
| `npm test` | Unit tests (Vitest, jsdom) |
| `npm run test:coverage` | Unit tests with coverage; fails below 80% |
| `npm run test:e2e` | Builds `dist-e2e/` and runs Playwright against local fixture pages. Run `npx playwright install chromium` once first. |
| `npm run build` | Builds the extension into `dist/` |
| `npm run zip` | Builds and packs `release/unblock-copy-paste-right-click-v<version>.zip` for the Web Store |
| `npm run icons` | Renders `assets/icons/icon.svg` to PNGs |
| `npm run store-assets` | Renders the Web Store screenshots and promo tiles into `assets/store/` |

The E2E build grants `*://localhost/*` up front because automated tests cannot
click Chrome's permission prompt. Never upload `dist-e2e/`; the zip script
refuses to pack a build that has host permissions.

## Contributing

Bug reports, site reports and pull requests are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, see
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) (c) 2026 Jewel Farazi
