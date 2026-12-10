/**
 * Aggressive mode, part 3: removes blocking attributes from the HTML.
 *
 * Handlers written directly in HTML, such as
 *   <body oncontextmenu="return false">
 * are compiled by the browser without going through the on* property setters,
 * so part 2 cannot catch them. This file deletes those attributes: first the
 * ones already in the page, then any added later (watched with a
 * MutationObserver, for pages that build their HTML with JavaScript).
 *
 * Only attributes for right-click, copy, cut, paste and selection are removed.
 * Others, such as onclick, are left alone.
 *
 * Runs in: the page's own JavaScript world ("MAIN").
 */
const BLOCKING_ATTRIBUTES = Object.freeze(['oncontextmenu', 'oncopy', 'oncut', 'onpaste', 'onselectstart']);

/** CSS selector matching any element that has one of the attributes. */
const SELECTOR = BLOCKING_ATTRIBUTES.map((name) => `[${name}]`).join(',');

const ELEMENT_NODE = 1;

function cleanElement(element) {
  BLOCKING_ATTRIBUTES.forEach((name) => {
    if (element.hasAttribute(name)) element.removeAttribute(name);
  });
}

/** Cleans a node and everything inside it. */
function cleanTree(root) {
  if (root.nodeType === ELEMENT_NODE) cleanElement(root);
  // Text nodes and comments have no querySelectorAll.
  root.querySelectorAll?.(SELECTOR).forEach(cleanElement);
}

/**
 * @param {Document} doc
 * @returns {() => void} A function that stops watching for new attributes.
 */
export function startAttributeCleaner(doc) {
  cleanTree(doc);

  const observer = new doc.defaultView.MutationObserver((records) => {
    records.forEach((record) => {
      // An existing element got a blocking attribute.
      if (record.type === 'attributes') cleanElement(record.target);
      // New elements were inserted.
      record.addedNodes.forEach(cleanTree);
    });
  });

  observer.observe(doc, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [...BLOCKING_ATTRIBUTES],
  });

  return () => observer.disconnect();
}
