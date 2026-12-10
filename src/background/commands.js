import { injectIntoTab } from '../shared/inject.js';

// Must match the key under "commands" in manifest.json.
export const UNBLOCK_ONCE_COMMAND = 'unblock-tab-once';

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
