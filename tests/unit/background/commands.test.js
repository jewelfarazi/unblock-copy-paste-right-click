import { describe, expect, it } from 'vitest';
import { UNBLOCK_ONCE_COMMAND, createCommandHandler } from '../../../src/background/commands.js';
import { createFakeScripting } from '../../helpers/fake-chrome.js';

describe('createCommandHandler', () => {
  it('injects into the current tab for the unblock-once shortcut', async () => {
    const scripting = createFakeScripting();
    await createCommandHandler(scripting)(UNBLOCK_ONCE_COMMAND, { id: 5 });
    expect(scripting.executeScript).toHaveBeenCalledWith(expect.objectContaining({ files: ['content.js'] }));
  });

  it('ignores other commands and missing tabs', async () => {
    const scripting = createFakeScripting();
    const handle = createCommandHandler(scripting);
    await handle('something-else', { id: 5 });
    await handle(UNBLOCK_ONCE_COMMAND, undefined);
    expect(scripting.executeScript).not.toHaveBeenCalled();
  });

  it('swallows failures on protected pages', async () => {
    const scripting = createFakeScripting();
    scripting.executeScript.mockRejectedValue(new Error('Cannot access a chrome:// URL'));
    await expect(createCommandHandler(scripting)(UNBLOCK_ONCE_COMMAND, { id: 5 })).resolves.toBeUndefined();
  });
});
