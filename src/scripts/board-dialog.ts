import { focusables } from "./dom";
import { normalizeRemoteKey } from "./remote-key";

export interface BoardDialogControllerOptions {
  document: Document;
  window: Window;
  root: HTMLElement;
  onClose?: () => void;
  onBack?: (target: HTMLElement | null) => void;
  choiceGroups?: HTMLElement[];
}

export class BoardDialogController {
  readonly document: Document;
  readonly window: Window;
  readonly root: HTMLElement;
  private returnFocus: HTMLElement | null = null;
  private screens: HTMLElement[] = [];
  private stack: Array<{ screen: HTMLElement; returnFocus: HTMLElement | null }> = [];
  private readonly onClose?: () => void;
  private readonly onBack?: (target: HTMLElement | null) => void;
  private readonly choiceGroups: HTMLElement[];
  private openState = false;

  constructor(options: BoardDialogControllerOptions) {
    this.document = options.document;
    this.window = options.window;
    this.root = options.root;
    this.onClose = options.onClose;
    this.onBack = options.onBack;
    this.choiceGroups = options.choiceGroups ?? [];
    this.root.addEventListener("click", (event) => {
      if ((event.target as Element | null)?.closest("[data-close]")) this.close();
    });
  }

  open(initialFocus?: HTMLElement | null, screens: HTMLElement[] = []): void {
    if (this.openState) return;
    this.returnFocus = this.document.activeElement as HTMLElement | null;
    this.screens = screens;
    this.stack = [];
    const initialScreen = this.screens[0] ?? null;
    if (initialScreen) this.stack.push({ screen: initialScreen, returnFocus: null });
    for (const screen of this.screens) screen.hidden = screen !== initialScreen;
    this.openState = true;
    this.root.hidden = false;
    this.document.addEventListener("keydown", this.onKey);
    (initialFocus ?? focusables(this.root)[0])?.focus();
  }

  close(): void {
    if (!this.openState) return;
    this.openState = false;
    this.root.hidden = true;
    this.document.removeEventListener("keydown", this.onKey);
    this.stack = [];
    if (this.returnFocus?.isConnected) this.returnFocus.focus();
    this.onClose?.();
  }

  isOpen(): boolean {
    return this.openState;
  }

  back(): boolean {
    if (!this.openState) return false;
    if (this.stack.length > 1) {
      const popped = this.stack.pop()!;
      const target = this.stack[this.stack.length - 1]?.screen ?? null;
      this.onBack?.(target);
      this.showCurrentScreen(popped.returnFocus);
      return true;
    }
    this.close();
    return true;
  }

  pushScreen(screen: HTMLElement, returnFocus: HTMLElement | null = null): void {
    if (!this.screens.includes(screen)) this.screens.push(screen);
    this.stack.push({ screen, returnFocus });
    this.showCurrentScreen();
  }

  popScreen(): boolean {
    return this.back();
  }

  private showCurrentScreen(returnFocus: HTMLElement | null = null): void {
    const current = this.stack[this.stack.length - 1]?.screen ?? null;
    for (const screen of this.screens) screen.hidden = screen !== current;
    const target = returnFocus?.isConnected
      ? returnFocus
      : current
        ? focusables(current)[0]
        : focusables(this.root)[0];
    target?.focus();
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    const key = normalizeRemoteKey(event);
    const active = this.document.activeElement as HTMLElement | null;
    const close = this.closeControl();
    const firstScreenControl = this.firstScreenControl();
    if (close && active === close && event.target === close) {
      if (key === "Enter" || key === "Escape" || key === "Back") {
        event.preventDefault();
        event.stopPropagation();
        this.close();
        return;
      }
      if (key === "ArrowDown" || key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        firstScreenControl?.focus();
        return;
      }
    }
    const textEditing = active?.matches(
      "input, textarea, select, [contenteditable='true'], [role='option']",
    );
    if (
      key === "ArrowUp"
      && active
      && !textEditing
      && (active === firstScreenControl || !this.currentScreen())
    ) {
      event.preventDefault();
      event.stopPropagation();
      close?.focus();
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }
    if (key === "Back") {
      event.preventDefault();
      this.back();
      return;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      if (!active || active.matches(
        "input, textarea, select, [contenteditable='true'], [role='option']",
      )) return;
      const screen = this.stack[this.stack.length - 1]?.screen ?? null;
      const group = this.choiceGroups.find((candidate) =>
        screen !== null
        && (candidate === screen || screen.contains(candidate))
        && candidate.contains(active));
      if (!group) return;
      const items = focusables(group);
      const index = items.indexOf(active);
      if (index < 0) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = key === "ArrowDown" ? 1 : -1;
      items[Math.max(0, Math.min(items.length - 1, index + delta))]?.focus();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusables(this.root);
    if (items.length === 0) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (event.shiftKey && this.document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && this.document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  private currentScreen(): HTMLElement | null {
    return this.stack[this.stack.length - 1]?.screen ?? null;
  }

  private closeControl(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>(
      "button[data-close], a[data-close], [role='button'][data-close]",
    );
  }

  private firstScreenControl(): HTMLElement | null {
    const close = this.closeControl();
    const scope = this.currentScreen() ?? this.root;
    return focusables(scope).find((item) => item !== close) ?? null;
  }
}
