/**
 * Force paste: a "Force paste" item in the right-click menu of text fields.
 *
 * Some fields undo a real paste (for example by clearing themselves when they
 * see one). Force paste reads the clipboard and inserts the text as if it had
 * been typed, which those fields accept.
 *
 * Clicking a menu item gives Chrome's temporary "activeTab" grant, so this
 * works on any site, whether or not the user enabled it.
 */

/** Our menu item's ID. "ucr" stands for the extension's original name. */
export const FORCE_PASTE_MENU_ID = 'ucr-force-paste';

/**
 * Creates the menu item. Called once per install or update, because Chrome
 * remembers context menu items between browser restarts.
 *
 * @param {typeof chrome.contextMenus} contextMenus
 */
export async function registerForcePasteMenu(contextMenus) {
  await contextMenus.removeAll();
  contextMenus.create({
    id: FORCE_PASTE_MENU_ID,
    title: 'Force paste',
    contexts: ['editable'],
  });
}

/**
 * @param {typeof chrome.scripting} scripting
 * @returns {(info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) => void}
 *   A chrome.contextMenus.onClicked listener.
 */
export function createForcePasteClickHandler(scripting) {
  return function handleClick(info, tab) {
    if (info.menuItemId !== FORCE_PASTE_MENU_ID || !tab) return;
    scripting
      // Run forcePaste() in the exact frame that was right-clicked.
      .executeScript({ target: { tabId: tab.id, frameIds: [info.frameId] }, func: forcePaste })
      // Protected pages (chrome://, the Web Store) refuse injection; nothing to do.
      .catch(() => undefined);
  };
}

/**
 * Inserts the clipboard text into the focused field.
 *
 * IMPORTANT: this function runs inside the web page, not here. Chrome copies
 * its source code into the page, so it must not use anything from outside
 * its own body (no imports, no outer variables).
 *
 * @returns {Promise<{ ok: boolean, reason?: string }>}
 */
export async function forcePaste() {
  const fail = (reason, message) => {
    window.alert(`Unblock Copy, Paste & Right-Click: ${message}`);
    return { ok: false, reason };
  };

  const field = document.activeElement;
  let text;
  try {
    // The first time on a site, Chrome asks the user to allow clipboard access.
    text = await navigator.clipboard.readText();
  } catch {
    return fail('clipboard-denied', 'Chrome did not allow reading the clipboard. Allow clipboard access for this site and try again.');
  }

  // Preferred path: behaves like typing, so undo and the site's input
  // handling work normally. Works in inputs, textareas and rich text editors.
  if (document.execCommand('insertText', false, text)) return { ok: true };

  // Fallback for fields where insertText is refused: splice the text into
  // the value at the cursor ourselves.
  const canSetValue = field && typeof field.value === 'string' && typeof field.selectionStart === 'number';
  if (!canSetValue) return fail('unsupported-field', 'This field does not accept pasted text.');

  const start = field.selectionStart;
  const end = field.selectionEnd ?? start;
  const nextValue = field.value.slice(0, start) + text + field.value.slice(end);
  // Use the prototype's value setter, not field.value = ..., so frameworks
  // like React, which track the value themselves, notice the change.
  const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value');
  set.call(field, nextValue);
  // Put the cursor right after the inserted text.
  field.setSelectionRange(start + text.length, start + text.length);
  // Tell the page the value changed, as a real paste would.
  field.dispatchEvent(new Event('input', { bubbles: true }));
  return { ok: true };
}
