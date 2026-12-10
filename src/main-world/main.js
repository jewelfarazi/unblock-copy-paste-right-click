import { startAttributeCleaner } from './attribute-cleaner.js';
import { installHandlerPropertyGuard } from './handler-property-guard.js';
import { installPreventDefaultGuard } from './prevent-default-guard.js';

const INSTALLED_FLAG = Symbol.for('unblock-copy-paste-right-click.main-world');

if (!window[INSTALLED_FLAG]) {
  Object.defineProperty(window, INSTALLED_FLAG, { value: true });
  installPreventDefaultGuard(window);
  installHandlerPropertyGuard(window);
  startAttributeCleaner(document);
}
