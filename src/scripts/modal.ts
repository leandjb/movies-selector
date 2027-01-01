import { focusables } from "./dom";
import { normalizeRemoteKey } from "./remote-key";

export interface Modal {
  open(initialFocus?: HTMLElement | null): void;
  close(): void;
  isOpen(): boolean;
}

/**
 * A modal dialog controller: Escape closes, Tab is trapped inside the dialog, any `[data-close]` element
 * closes it, and focus returns to whatever held it before the dialog opened.
 */
export function createModal(doc: Document, root: HTMLElement, onClose?: () => void): Modal {
  let returnFocus: HTMLElement | null = null;

  const onKey = (event: KeyboardEvent): void => {
    const key = normalizeRemoteKey(event);
    const active = doc.activeElement as HTMLElement | null;
    const closeControl = root.querySelector<HTMLElement>(
      "button[data-close], a[data-close], [role='button'][data-close]",
    );
    const firstControl = focusables(root).find((item) => item !== closeControl) ?? null;
    if (active === closeControl && event.target === closeControl) {
      if (key === "Enter" || key === "Escape" || key === "Back") {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }
      if (key === "ArrowDown" || key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        firstControl?.focus();
        return;
      }
    }
    if (key === "ArrowUp" && active === firstControl) {
      event.preventDefault();
      event.stopPropagation();
      closeControl?.focus();
      return;
    }
    if (key === "Escape" || key === "Back") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusables(root);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  function open(initialFocus?: HTMLElement | null): void {
    returnFocus = doc.activeElement as HTMLElement | null;
    root.hidden = false;
    (initialFocus ?? focusables(root)[0])?.focus();
    doc.addEventListener("keydown", onKey);
  }

  function close(): void {
    if (root.hidden) return;
    root.hidden = true;
    doc.removeEventListener("keydown", onKey);
    returnFocus?.focus?.();
    onClose?.();
  }

  root.addEventListener("click", (event) => {
    if ((event.target as Element | null)?.closest("[data-close]")) close();
  });

  return { open, close, isOpen: () => !root.hidden };
}
