import { describe, expect, it } from 'vitest';
import { createCssMessageHandler } from '../../../src/background/css-injector.js';
import { MESSAGE_TYPES } from '../../../src/shared/messages.js';
import { UNBLOCK_CSS } from '../../../src/shared/unblock-css.js';
import { createFakeScripting } from '../../helpers/fake-chrome.js';

const EXTENSION_ID = 'ext-id';
const sender = (overrides = {}) => ({ id: EXTENSION_ID, tab: { id: 7 }, frameId: 3, ...overrides });

describe('createCssMessageHandler', () => {
  it('injects the CSS with USER origin into the sending frame', () => {
    const scripting = createFakeScripting();
    const handle = createCssMessageHandler({ scripting, extensionId: EXTENSION_ID });
    handle({ type: MESSAGE_TYPES.INJECT_CSS }, sender());
    expect(scripting.insertCSS).toHaveBeenCalledWith({
      target: { tabId: 7, frameIds: [3] },
      css: UNBLOCK_CSS,
      origin: 'USER',
    });
  });

  it('ignores other messages, other senders and messages without a tab', () => {
    const scripting = createFakeScripting();
    const handle = createCssMessageHandler({ scripting, extensionId: EXTENSION_ID });
    handle({ type: 'something-else' }, sender());
    handle({ type: MESSAGE_TYPES.INJECT_CSS }, sender({ id: 'other-extension' }));
    handle({ type: MESSAGE_TYPES.INJECT_CSS }, sender({ tab: undefined }));
    handle(undefined, sender());
    expect(scripting.insertCSS).not.toHaveBeenCalled();
  });

  it('does not keep the message channel open and swallows injection errors', async () => {
    const scripting = createFakeScripting();
    scripting.insertCSS.mockRejectedValueOnce(new Error('frame gone'));
    const handle = createCssMessageHandler({ scripting, extensionId: EXTENSION_ID });
    expect(handle({ type: MESSAGE_TYPES.INJECT_CSS }, sender())).toBe(false);
    await Promise.resolve();
  });
});

describe('UNBLOCK_CSS', () => {
  it('forces text selection back on', () => {
    expect(UNBLOCK_CSS).toMatch(/user-select:\s*text\s*!important/);
    expect(UNBLOCK_CSS).toMatch(/-webkit-user-select:\s*text\s*!important/);
  });
});
