# Architecture

A guide to how the extension is put together, for anyone reading or changing
the code. Start here, then read the files in the order of the sections below.

## The problem

Websites block right-click, selection, copy and paste in three ways:

1. **JavaScript event handlers** that cancel the event:
   `document.addEventListener('contextmenu', e => e.preventDefault())`,
   `element.oncopy = () => false`, or `<body oncontextmenu="return false">`.
2. **CSS** that turns off selection: `user-select: none`.
3. **Paste-specific tricks:** cancelling `paste`, `beforeinput` or Ctrl+V, or
   clearing a field after a paste.

## The four parts of a Chrome extension

The code is split by where it runs. Chrome keeps these apart; they can only
talk through `chrome.*` APIs and messages.

| Folder | Runs in | Can do | Bundled into |
|---|---|---|---|
| `src/background/` | The service worker, in the background | Use most `chrome.*` APIs; cannot touch pages | `background.js` |
| `src/content/` | Each web page, in an "isolated world" | See and change the page's DOM; cannot see the page's JavaScript variables | `content.js` |
| `src/main-world/` | Each web page, in the page's own JavaScript ("MAIN" world) | Change the functions the page's scripts call | `main-world.js` |
| `src/popup/` | The popup that opens from the toolbar icon | Use `chrome.*` APIs; show the settings | `popup/popup.js` |
| `src/shared/` | Imported by the parts above | Pure helpers and constants | (inside each bundle) |

`scripts/build.mjs` bundles each part with esbuild into `dist/`.

## How unblocking works

### Standard mode: shield events (`src/content/`)

A browser event travels from `window` down to the target element, then back
up. `event-unblocker.js` listens on `window` in the capture phase, so it sees
the event first, before any of the page's handlers. For right-click, copy,
paste and the rest, it calls `stopImmediatePropagation()`: the page's handlers
never run, so they cannot cancel the event. The browser's own action (menu,
copy, paste) still happens because we never call `preventDefault()`.

`src/shared/event-rules.js` decides which events count. Ordinary clicks and
typing are never touched.

### Selection CSS (`src/shared/unblock-css.js`, `src/background/css-injector.js`)

`user-select: text !important` is injected with origin `"USER"`. In the CSS
cascade, user `!important` rules beat the page's `!important` rules and inline
styles. Only the service worker can inject with that origin, so the content
script asks it to with an `INJECT_CSS` message.

### Aggressive mode: patch the page (`src/main-world/`)

For sites that get around Standard, three patches run in the page's own world:

- `prevent-default-guard.js`: `preventDefault()` and `returnValue = false`
  do nothing for shielded events.
- `handler-property-guard.js`: `return false` from `oncontextmenu`-style
  properties no longer cancels.
- `attribute-cleaner.js`: removes `oncontextmenu="..."`-style attributes from
  the HTML.

## When the code runs

```
User picks Standard in the popup
  popup-controller.js  asks Chrome for access to the site (permission prompt)
                       saves "site:example.com" = "standard" in chrome.storage.sync
                       injects content.js into the open page right away
  background/main.js   notices the storage change
    script-registry.js   registers content.js for *://example.com/* at document_start
    badge.js             shows "ON" on the toolbar icon

User opens a page on example.com later
  Chrome runs content.js before the page's own scripts
    activate.js          starts the event shield
                         asks the service worker for the selection CSS
```

"Unblock this page only" and Alt+Shift+U skip the saving and registration:
they inject `content.js` into the current page once (`src/shared/inject.js`).

## Permissions (`src/manifest.json`)

JSON cannot hold comments, so the manifest is explained here.

| Entry | Why |
|---|---|
| `permissions: storage` | Save the per-site settings. |
| `permissions: scripting` | Register and inject content scripts, inject CSS. |
| `permissions: activeTab` | Temporary access to the current tab after a popup click, menu click or shortcut, for "Unblock this page only" and "Force paste". |
| `permissions: contextMenus` | The "Force paste" menu item. |
| `optional_host_permissions: *://*/*` | Lets the popup request access one site at a time. Nothing is granted at install, so Chrome shows no warning. |
| `commands: unblock-tab-once` | The Alt+Shift+U shortcut. |
| `minimum_chrome_version: 120` | Needed for the `world` and `matchOriginAsFallback` options of registered scripts. |

The `version` in `src/manifest.json` is a placeholder; the build copies the
real one from `package.json`.

## Testing

| Kind | Where | What it proves |
|---|---|---|
| Unit | `tests/unit/`, mirroring `src/` | Each module's logic, with fake `chrome.*` APIs (`tests/helpers/fake-chrome.js`). |
| End to end | `tests/e2e/` | The built extension in real Chromium, against fixture pages that use each blocking technique. Every technique has an "extension off" test proving the fixture really blocks. |

## Conventions

- Files stay small and do one thing. Entry points (`main.js`) only wire
  modules to the real `chrome.*` APIs.
- Modules receive `chrome.*` APIs as parameters, so tests can pass fakes.
- Objects and arrays are never mutated; functions return new ones.
- Comments explain why, not what. Every file starts with a comment saying what
  it is for and where it runs.
