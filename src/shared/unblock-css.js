/**
 * Unblock CSS: the stylesheet that makes text selectable again.
 *
 * Sites disable selection with CSS such as `user-select: none`. The background
 * service worker injects these rules with origin "USER" (see
 * src/background/css-injector.js). In the CSS cascade, user !important rules
 * beat the page's own !important rules and even its inline styles, so these
 * rules always win.
 */
export const UNBLOCK_CSS = `
*, *::before, *::after {
  -webkit-user-select: text !important;
  user-select: text !important;
}
/* Some sites hide the selection by making its background transparent. */
::selection {
  background-color: Highlight !important;
}
`;
