/**
 * Content script entry point, bundled into dist/content.js.
 *
 * Chrome runs it in every frame of enabled sites at "document_start", before
 * the page's own scripts (see src/background/script-registry.js). It also runs
 * on demand when the popup or keyboard shortcut injects it (src/shared/inject.js).
 */
import { activate } from './activate.js';

activate(window, chrome.runtime);
