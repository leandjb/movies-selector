import { focusables } from "./dom";

export interface FocusRecoveryControllerOptions {
  document: Document;
}

const RECOVERY_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Enter",
]);

export class FocusRecoveryController {
  readonly document: Document;

  constructor(options: FocusRecoveryControllerOptions) {
    this.document = options.document;
    this.document.addEventListener("keydown", this.onKey, true);
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    const active = this.document.activeElement;
    if (!RECOVERY_KEYS.has(event.key) || (active !== null && active !== this.document.body)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.resolveTarget()?.focus();
  };

  private resolveTarget(): HTMLElement | null {
    const clear = this.openRoot("clear-modal");
    const clearCancel = clear?.querySelector<HTMLElement>(".modal__cancel");
    if (clear && this.isAvailable(clearCancel)) return clearCancel;

    const winner = this.openRoot("winner-modal");
    const winnerClose = winner?.querySelector<HTMLElement>(".modal__x");
    if (winner && this.isAvailable(winnerClose)) return winnerClose;

    const add = this.openRoot("add-modal");
    if (add) {
      const first = focusables(add).find((item) =>
        !item.matches(".modal__x") && this.isAvailable(item));
      if (first) return first;
    }

    const details = this.openRoot("details-panel");
    if (details) {
      const tab = details.querySelector<HTMLElement>(
        "[role='tab'][aria-selected='true'], #details-tab-watch[aria-selected='true'], #details-tab-about[aria-selected='true']",
      );
      if (this.isAvailable(tab)) return tab;
    }

    const selected = this.document.querySelector<HTMLElement>(".menu__card--selected");
    if (this.isAvailable(selected)) return selected;

    const addMovies = this.document.getElementById("add-movies");
    return this.isAvailable(addMovies) ? addMovies : null;
  }

  private openRoot(id: string): HTMLElement | null {
    const root = this.document.getElementById(id);
    return root && this.isAvailable(root) ? root : null;
  }

  private isAvailable(element: HTMLElement | null | undefined): element is HTMLElement {
    if (!element?.isConnected || element.hidden || element.closest("[hidden]")) return false;
    if ((element as HTMLButtonElement).disabled) return false;
    const view = this.document.defaultView;
    if (!view) return true;
    const style = view.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  }
}
