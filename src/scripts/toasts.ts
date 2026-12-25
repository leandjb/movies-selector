import { createToastQueue, type Toast, type ToastQueue } from "../lib/toast";
import { el } from "./dom";

/** Renders a toast queue into the page's aria-live region, adding and removing nodes without replaying animations. */
export function mountToasts(doc: Document, region: HTMLElement, duration?: number): ToastQueue {
  const nodes = new Map<number, HTMLElement>();

  const build = (toast: Toast, queue: ToastQueue): HTMLElement => {
    const node = el(doc, "div", toast.type === "error" ? "toast toast--error" : "toast");
    node.setAttribute("role", toast.type === "error" ? "alert" : "status");
    node.append(el(doc, "span", "toast__text", toast.message));
    const close = el(doc, "button", "toast__close");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss this message");
    close.textContent = "×";
    close.addEventListener("click", () => queue.dismiss(toast.id));
    node.append(close);
    return node;
  };

  const queue: ToastQueue = createToastQueue({
    duration,
    onChange(items) {
      const live = new Set(items.map((t) => t.id));
      for (const [id, node] of nodes) {
        if (!live.has(id)) {
          node.remove();
          nodes.delete(id);
        }
      }
      for (const toast of items) {
        if (!nodes.has(toast.id)) {
          const node = build(toast, queue);
          nodes.set(toast.id, node);
          region.append(node);
        }
      }
    },
  });
  return queue;
}
