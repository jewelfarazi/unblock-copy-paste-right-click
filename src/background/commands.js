/**
 * Keyboard shortcut handler: Alt+Shift+U unblocks the current page once.
 *
 * Pressing an extension shortcut gives Chrome's temporary "activeTab" grant
 * for the current tab, so this works on any site without asking for
 * permanent access. The unblock lasts until the page reloads.
 */
import { UNBLOCK_ONCE_COMMAND } from '../shared/command-names.js';
import { injectIntoTab } from '../shared/inject.js';

export { UNBLOCK_ONCE_COMMAND };

/**
 * @param {typeof chrome.scripting} scripting
 * @returns {(command: string, tab?: chrome.tabs.Tab) => Promise<void>}
 *   A chrome.commands.onCommand listener.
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
