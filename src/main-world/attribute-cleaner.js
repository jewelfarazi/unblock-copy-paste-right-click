/**
 * Aggressive mode: removes inline blocking attributes such as
 * <body oncontextmenu="return false">, both those in the initial HTML and
 * any the page adds later.
 */
const BLOCKING_ATTRIBUTES = Object.freeze(['oncontextmenu', 'oncopy', 'oncut', 'onpaste', 'onselectstart']);
const SELECTOR = BLOCKING_ATTRIBUTES.map((name) => `[${name}]`).join(',');
const ELEMENT_NODE = 1;

function cleanElement(element) {
  BLOCKING_ATTRIBUTES.forEach((name) => {
    if (element.hasAttribute(name)) element.removeAttribute(name);
  });
}

function cleanTree(root) {
  if (root.nodeType === ELEMENT_NODE) cleanElement(root);
  root.querySelectorAll?.(SELECTOR).forEach(cleanElement);
}

export function startAttributeCleaner(doc) {
  cleanTree(doc);

  const observer = new doc.defaultView.MutationObserver((records) => {
    records.forEach((record) => {
      if (record.type === 'attributes') cleanElement(record.target);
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
