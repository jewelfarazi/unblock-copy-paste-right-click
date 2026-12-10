/**
 * Aggressive-mode entry point, bundled into dist/main-world.js.
 *
 * Chrome runs it in the page's own JavaScript world ("MAIN") on sites set to
 * Aggressive, alongside the normal content script. See the three imported
 * files for what each part does.
 */
import { startAttributeCleaner } from './attribute-cleaner.js';
import { installHandlerPropertyGuard } from './handler-property-guard.js';
import { installPreventDefaultGuard } from './prevent-default-guard.js';

// Guards against installing twice in the same frame (for example, registered
// script plus an injection from the popup), which would wrap functions twice.
const INSTALLED_FLAG = Symbol.for('unblock-copy-paste-right-click.main-world');

if (!window[INSTALLED_FLAG]) {
  Object.defineProperty(window, INSTALLED_FLAG, { value: true });
  installPreventDefaultGuard(window);
  installHandlerPropertyGuard(window);
  startAttributeCleaner(document);
}
