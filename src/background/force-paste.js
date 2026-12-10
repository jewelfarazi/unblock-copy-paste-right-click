/**
 * "Force paste" right-click item for editable fields. It types the clipboard
 * text in as if the user had typed it, which gets past fields that clear
 * themselves after a real paste. Clicking the menu item grants activeTab, so
 * it works on any site, enabled or not.
 */
export const FORCE_PASTE_MENU_ID = 'ucr-force-paste';

export async function registerForcePasteMenu(contextMenus) {
  await contextMenus.removeAll();
  contextMenus.create({
    id: FORCE_PASTE_MENU_ID,
    title: 'Force paste',
    contexts: ['editable'],
  });
}

export function createForcePasteClickHandler(scripting) {
  return function handleClick(info, tab) {
    if (info.menuItemId !== FORCE_PASTE_MENU_ID || !tab) return;
    scripting
      .executeScript({ target: { tabId: tab.id, frameIds: [info.frameId] }, func: forcePaste })
      // Protected pages (chrome://, the Web Store) refuse injection; nothing to do.
      .catch(() => undefined);
  };
}

/**
 * Runs inside the page. Chrome serializes this function on its own, so it
 * must not use anything from outside its body.
 */
export async function forcePaste() {
  const fail = (reason, message) => {
    window.alert(`Unblock Copy, Paste & Right-Click: ${message}`);
    return { ok: false, reason };
  };

  const field = document.activeElement;
  let text;
  try {
    text = await navigator.clipboard.readText();
  } catch {
    return fail('clipboard-denied', 'Chrome did not allow reading the clipboard. Allow clipboard access for this site and try again.');
  }

  if (document.execCommand('insertText', false, text)) return { ok: true };

  const canSetValue = field && typeof field.value === 'string' && typeof field.selectionStart === 'number';
  if (!canSetValue) return fail('unsupported-field', 'This field does not accept pasted text.');

  const start = field.selectionStart;
  const end = field.selectionEnd ?? start;
  const nextValue = field.value.slice(0, start) + text + field.value.slice(end);
  // Use the prototype's setter so frameworks like React notice the change.
  const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value');
  set.call(field, nextValue);
  field.setSelectionRange(start + text.length, start + text.length);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  return { ok: true };
}
