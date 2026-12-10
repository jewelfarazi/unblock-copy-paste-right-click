/**
 * Injects the unblocker into an already-open tab, for the popup's immediate
 * effect and for the keyboard shortcut. Works with either host permission or
 * the temporary activeTab grant.
 */
const CONTENT_FILE = 'content.js';
const MAIN_WORLD_FILE = 'main-world.js';
const TOP_FRAME = 0;

async function executeInFrames(scripting, tabId, details) {
  try {
    await scripting.executeScript({ target: { tabId, allFrames: true }, ...details });
  } catch {
    // Cross-origin frames we have no access to make the all-frames call fail.
    await scripting.executeScript({ target: { tabId, frameIds: [TOP_FRAME] }, ...details });
  }
}

export async function injectIntoTab({ scripting, tabId, aggressive = false }) {
  if (aggressive) {
    await executeInFrames(scripting, tabId, { files: [MAIN_WORLD_FILE], world: 'MAIN' });
  }
  await executeInFrames(scripting, tabId, { files: [CONTENT_FILE] });
}
