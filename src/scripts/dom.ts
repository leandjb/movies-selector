export type Win = Window & typeof globalThis;

/** `document.getElementById` that fails loudly when the page markup and the script drift apart. */
export function byId<T extends HTMLElement = HTMLElement>(doc: Document, id: string): T {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

/** Local storage that may be blocked (private mode, sandboxed frames); `null` makes state session-only. */
export function safeStorage(win: Win): Storage | null {
  try {
    return win.localStorage;
  } catch {
    return null;
  }
}

export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function replaceContent(parent: Node & ParentNode, ...nodes: Array<Node | string>): void {
  parent.textContent = "";
  parent.append(...nodes);
}

/** The enabled, visible buttons, links, and inputs inside a container, in DOM order. */
export function focusables(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(
    "button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex='-1'])",
  )]
    .filter((element) => element.closest("[hidden]") === null);
}
