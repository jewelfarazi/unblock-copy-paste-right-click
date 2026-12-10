import { UNBLOCK_ONCE_COMMAND } from '../shared/command-names.js';
import { injectIntoTab } from '../shared/inject.js';

export { UNBLOCK_ONCE_COMMAND };

/**
 * The keyboard shortcut grants activeTab, so it unblocks the current page
 * without asking for permanent site access.
 */
export function createCommandHandler(scripting) {
  return async function handleCommand(command, tab) {
    if (command !== UNBLOCK_ONCE_COMMAND || !tab) return;
    try {
      await injectIntoTab({ scripting, tabId: tab.id });
    } catch {
      // Protected pages (chrome://, the Web Store) refuse injection.
    }
  };
}
