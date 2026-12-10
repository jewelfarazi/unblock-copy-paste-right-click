/**
 * HTML templates for the Web Store listing images. Each returns a full page
 * sized to the asset. The popup card reuses the real popup.css, so the images
 * match what users will see.
 */

const MODE_HINTS = Object.freeze({
  off: 'The site behaves as its owner intended.',
  standard: 'Restores right-click, text selection, copy and paste. Works on most sites.',
  aggressive: 'Also overrides the page\'s own scripts. Use it only when Standard is not enough; it can break parts of the site.',
});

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

const popupCard = ({ popupCss, iconUri, site, mode, status }) => {
  const option = (value, label) => `
    <label class="modes__option">
      <input type="radio" name="mode" value="${value}" ${value === mode ? 'checked' : ''}>
      <span>${label}</span>
    </label>`;
  return `
  <style>${popupCss.replace(/:root/g, '.popup-scope').replace(/@media \(prefers-color-scheme: dark\)[\s\S]*?\n}\n/, '')}</style>
  <div class="card popup-scope" style="display: inline-block; font: 13px/1.45 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--fg);">
    <main class="popup">
      <header class="popup__header">
        <img src="${iconUri}" width="20" height="20" alt="">
        <h1>Unblock Copy &amp; Right-Click</h1>
      </header>
      <section>
        <p class="popup__site">${site}</p>
        <fieldset class="modes">
          <legend>On this site</legend>
          ${option('off', 'Off')}${option('standard', 'Standard')}${option('aggressive', 'Aggressive')}
        </fieldset>
        <p class="popup__hint">${MODE_HINTS[mode]}</p>
        ${status ? `<p class="popup__status">${status}</p>` : ''}
      </section>
    </main>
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
        <div class="brand"><img src="${ctx.iconUri}" width="56" height="56" alt=""><span class="brand__name">Unblock Copy &amp; Right-Click</span></div>
        <h1>Right-click, select, copy and paste <span class="accent">again</span>.</h1>
        <ul>
          <li>Works on sites that disable right-click or text selection</li>
          <li>Pastes into fields that refuse pasted text</li>
          <li>Copies the real text, without added "Read more" lines</li>
          <li>Runs only on the sites you turn it on for</li>
        </ul>
      </div>
      <div class="popup-holder">${popupCard({ ...ctx, site: 'example.com', mode: 'standard', status: 'Unblocked. If something is still blocked, reload the page.' })}</div>
    </div>`, `
    .layout { display: grid; grid-template-columns: 1fr 380px; gap: 72px; align-items: center; height: 100%; padding: 0 96px; }
    .brand__name { font-size: 22px; }
    h1 { font-size: 54px; line-height: 1.1; margin: 32px 0 28px; letter-spacing: -0.02em; }
    ul { margin: 0; padding: 0; list-style: none; font-size: 22px; line-height: 1.5; color: #3c4043; }
    li { padding-left: 34px; position: relative; margin-bottom: 12px; }
    li::before { content: ""; position: absolute; left: 0; top: 9px; width: 14px; height: 14px; border-radius: 50%; background: #1a73e8; }
    .popup-holder .card { transform: scale(1.25); transform-origin: center; }
  `);
}

export function screenshotModes(ctx) {
  const mode = (name, title, text) => `
    <div class="mode card">
      <h2>${title}</h2>
      <p>${text}</p>
      <div class="mini">${popupCard({ ...ctx, site: 'example.com', mode: name, status: '' })}</div>
    </div>`;
  return page(1280, 800, `
    <div class="wrap">
      <h1>You choose how much to unblock, site by site</h1>
      <div class="modes-row">
        ${mode('off', 'Off', 'The default. The extension does nothing on the site.')}
        ${mode('standard', 'Standard', 'Shields right-click, selection, copy and paste from the page\'s blocking code.')}
        ${mode('aggressive', 'Aggressive', 'For stubborn sites. Also neutralizes the page\'s own blocking scripts.')}
      </div>
      <p class="extras"><strong>Force paste</strong> from the right-click menu &nbsp;·&nbsp; <strong>Alt+Shift+U</strong> to unblock a tab once</p>
    </div>`, `
    .wrap { padding: 0 72px; height: 100%; display: flex; flex-direction: column; justify-content: center; }
    h1 { font-size: 40px; margin: 0 0 40px; letter-spacing: -0.02em; }
    .modes-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; align-items: stretch; }
    .mode { padding: 28px; display: flex; flex-direction: column; }
    .mode h2 { margin: 0 0 8px; font-size: 26px; color: #1a73e8; }
    .mode > p { margin: 0 0 20px; font-size: 17px; line-height: 1.45; color: #3c4043; min-height: 74px; }
    .mini { display: flex; justify-content: center; align-items: flex-start; flex: 1; }
    .mini .card { box-shadow: 0 4px 16px rgba(32, 33, 36, 0.14); }
    .extras { margin: 36px 0 0; font-size: 20px; color: #3c4043; text-align: center; }
  `);
}

export function promoTile(ctx) {
  return page(440, 280, `
    <div class="tile">
      <img src="${ctx.iconUri}" width="96" height="96" alt="">
      <div class="brand__name">Unblock Copy &amp;<br>Right-Click</div>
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
        <div class="brand"><img src="${ctx.iconUri}" width="112" height="112" alt=""><span class="brand__name">Unblock Copy &amp; Right-Click</span></div>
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
