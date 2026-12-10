import { describe, expect, it } from 'vitest';
import { injectIntoTab } from '../../../src/shared/inject.js';
import { createFakeScripting } from '../../helpers/fake-chrome.js';

describe('injectIntoTab', () => {
  it('injects the content script into every frame', async () => {
    const scripting = createFakeScripting();
    await injectIntoTab({ scripting, tabId: 4 });
    expect(scripting.executeScript).toHaveBeenCalledTimes(1);
    expect(scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 4, allFrames: true },
      files: ['content.js'],
    });
  });

  it('also injects the main-world guard when aggressive', async () => {
    const scripting = createFakeScripting();
    await injectIntoTab({ scripting, tabId: 4, aggressive: true });
    expect(scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 4, allFrames: true },
      files: ['main-world.js'],
      world: 'MAIN',
    });
  });

  it('falls back to the top frame when some frames are off limits', async () => {
    const scripting = createFakeScripting();
    scripting.executeScript.mockRejectedValueOnce(new Error('Cannot access contents of the frame'));
    await injectIntoTab({ scripting, tabId: 4 });
    expect(scripting.executeScript).toHaveBeenLastCalledWith({
      target: { tabId: 4, frameIds: [0] },
      files: ['content.js'],
    });
  });
});
