/**
 * Injected with origin "USER", so these !important rules beat the page's own
 * !important rules and inline styles.
 */
export const UNBLOCK_CSS = `
*, *::before, *::after {
  -webkit-user-select: text !important;
  user-select: text !important;
}
::selection {
  background-color: Highlight !important;
}
`;
