/**
 * HTML templates for the Web Store listing images. Each returns a full page
 * sized to the asset. The popup card reuses the real popup.css, so the images
 * match what users will see.
 */

const BASE_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; }
  body.asset {
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #202124;
    background: linear-gradient(135deg, #f8fafd 0%, #e8f0fe 100%);
    overflow: hidden;
  }
  .card {
    background: #ffffff;
    border-radius: 14px;
    box-shadow: 0 18px 48px rgba(32, 33, 36, 0.18), 0 2px 6px rgba(32, 33, 36, 0.08);
    overflow: hidden;
  }
  .brand { display: flex; align-items: center; gap: 16px; }
  .brand img { display: block; }
  .brand__name { font-weight: 700; letter-spacing: -0.01em; }
  .accent { color: #1a73e8; }
`;

/**
 * Fills the real popup markup (from src/popup/popup.html) with a given state,
 * so the store images always match the shipped popup.
 */
const popupCard = ({ popupCss, popupMain, site, mode, status = '', showOnce = false }) => {
  const markup = popupMain
    .replace('<section id="controls" hidden>', '<section id="controls">')
    .replace('<strong id="site" class="popup__site"></strong>', `<strong id="site" class="popup__site">${site}</strong>`)
    .replace(`value="${mode}"`, `value="${mode}" checked`)
    .replace('<p class="popup__note" id="access-note">', `<p class="popup__note" id="access-note"${mode === 'off' ? '' : ' hidden'}>`)
    .replace('<section class="once" id="once-section"', `<section class="once" id="once-section"${showOnce ? '' : ' hidden'}`)
    .replace('<p class="once__shortcut" id="once-shortcut" hidden></p>', '<p class="once__shortcut" id="once-shortcut">Keyboard shortcut: Alt+Shift+U</p>')
    .replace('aria-live="polite"></p>', `aria-live="polite">${status}</p>`);
  return `
  <style>${popupCss.replace(/:root/g, '.popup-scope').replace(/@media \(prefers-color-scheme: dark\)[\s\S]*?\n}\n/, '')}</style>
  <div class="card popup-scope" style="display: inline-block; text-align: left; font: 13px/1.45 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--fg);">
    ${markup}
  </div>`;
};

const page = (width, height, body, extraCss = '') => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>${BASE_CSS}
  body.asset { width: ${width}px; height: ${height}px; }
  ${extraCss}
</style></head><body class="asset">${body}</body></html>`;

export function screenshotOverview(ctx) {
  return page(1280, 800, `
    <div class="layout">
      <div class="copy">
        <div class="brand"><img src="${ctx.iconUri}" width="56" height="56" alt=""><span class="brand__name">Unblock Copy, Paste &amp; Right-Click</span></div>
        <h1>Right-click, select, copy and paste <span class="accent">again</span>.</h1>
        <ul>
          <li>Works on sites that disable right-click or text selection</li>
          <li>Pastes into fields that refuse pasted text</li>
          <li>Copies the real text, without added "Read more" lines</li>
          <li>Runs only on the sites you turn it on for</li>
        </ul>
      </div>
      <div class="popup-holder">${popupCard({ ...ctx, site: 'example.com', mode: 'standard', status: 'Done. Right-click, copy and paste now work on this site. If something is still blocked, reload the page.' })}</div>
    </div>`, `
    .layout { display: grid; grid-template-columns: 1fr 380px; gap: 72px; align-items: center; height: 100%; padding: 0 96px; }
    .brand__name { font-size: 22px; }
    h1 { font-size: 54px; line-height: 1.1; margin: 32px 0 28px; letter-spacing: -0.02em; }
    ul { margin: 0; padding: 0; list-style: none; font-size: 22px; line-height: 1.5; color: #3c4043; }
    li { padding-left: 34px; position: relative; margin-bottom: 12px; }
    li::before { content: ""; position: absolute; left: 0; top: 9px; width: 14px; height: 14px; border-radius: 50%; background: #1a73e8; }
    .popup-holder .card { transform: scale(1.15); transform-origin: center; }
  `);
}

export function screenshotModes(ctx) {
  const item = (title, text) => `<li><strong>${title}</strong><span>${text}</span></li>`;
  return page(1280, 800, `
    <div class="layout">
      <div class="popup-holder">${popupCard({ ...ctx, site: 'example.com', mode: 'off', showOnce: true })}</div>
      <div class="copy">
        <h1>You choose what happens on each site</h1>
        <ul>
          ${item('Off', 'The default. The site works exactly as usual.')}
          ${item('Standard', 'Unblocks right-click, text selection, copy and paste. The right choice for most sites.')}
          ${item('Aggressive', 'For stubborn sites where Standard is not enough.')}
          ${item('This page only', 'Unblock once, without saving the site. Also on Alt+Shift+U.')}
          ${item('Force paste', 'Right-click any text field to type in your clipboard text.')}
        </ul>
      </div>
    </div>`, `
    .layout { display: grid; grid-template-columns: 400px 1fr; gap: 80px; align-items: center; height: 100%; padding: 0 96px; }
    .popup-holder { display: flex; justify-content: center; }
    .popup-holder .card { transform: scale(1.05); }
    h1 { font-size: 40px; line-height: 1.15; margin: 0 0 28px; letter-spacing: -0.02em; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; flex-direction: column; gap: 2px; padding: 12px 0 12px 18px; border-left: 4px solid #1a73e8; margin-bottom: 12px; background: rgba(255, 255, 255, 0.6); border-radius: 0 8px 8px 0; }
    li strong { font-size: 21px; }
    li span { font-size: 18px; color: #3c4043; line-height: 1.4; }
  `);
}

export function promoTile(ctx) {
  return page(440, 280, `
    <div class="tile">
      <img src="${ctx.iconUri}" width="96" height="96" alt="">
      <div class="brand__name">Unblock Copy, Paste &amp;<br>Right-Click</div>
      <div class="tag">Select, copy and paste anywhere</div>
    </div>`, `
    .tile { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 10px; }
    .brand__name { font-size: 26px; line-height: 1.15; }
    .tag { font-size: 15px; color: #5f6368; }
  `);
}

export function marquee(ctx) {
  return page(1400, 560, `
    <div class="layout">
      <div>
        <div class="brand"><img src="${ctx.iconUri}" width="112" height="112" alt=""><span class="brand__name">Unblock Copy, Paste &amp;<br>Right-Click</span></div>
        <p class="tag">Right-click, select, copy and paste on sites that block them. You choose the sites.</p>
      </div>
      <div class="popup-holder">${popupCard({ ...ctx, site: 'example.com', mode: 'standard', status: '' })}</div>
    </div>`, `
    .layout { display: grid; grid-template-columns: 1fr 340px; gap: 80px; align-items: center; height: 100%; padding: 0 110px; }
    .brand__name { font-size: 44px; line-height: 1.1; }
    .tag { font-size: 26px; line-height: 1.4; color: #3c4043; margin: 28px 0 0; max-width: 680px; }
    .popup-holder .card { transform: scale(1.15); }
  `);
}
