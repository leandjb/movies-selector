export type LayoutMode = "feed" | "upright-notice" | "board";

export interface LayoutModeControllerOptions {
  window: Window;
  shell: HTMLElement;
  notice: HTMLElement;
  getCardBackOpen?: () => boolean;
  setCardBackOpen?: (open: boolean) => void;
  onModeChange?: (mode: LayoutMode) => void;
}

export function resolveLayoutMode(
  width: number,
  height: number,
  portrait = height > width,
): LayoutMode {
  if (portrait) return "feed";
  return height <= 500 ? "upright-notice" : "board";
}

export class LayoutModeController {
  private readonly window: Window;
  private readonly shell: HTMLElement;
  private readonly notice: HTMLElement;
  private readonly getCardBackOpen?: () => boolean;
  private readonly setCardBackOpen?: (open: boolean) => void;
  private readonly onModeChange?: (mode: LayoutMode) => void;
  private readonly portraitQuery: MediaQueryList | null;
  private preservedCardBackOpen: boolean | null = null;
  private currentMode: LayoutMode;

  constructor(options: LayoutModeControllerOptions) {
    this.window = options.window;
    this.shell = options.shell;
    this.notice = options.notice;
    this.getCardBackOpen = options.getCardBackOpen;
    this.setCardBackOpen = options.setCardBackOpen;
    this.onModeChange = options.onModeChange;
    this.portraitQuery = typeof this.window.matchMedia === "function"
      ? this.window.matchMedia("(orientation: portrait)")
      : null;
    this.currentMode = resolveLayoutMode(
      this.window.innerWidth,
      this.window.innerHeight,
      this.portraitQuery?.matches,
    );

    this.window.addEventListener("resize", this.update);
    this.portraitQuery?.addEventListener?.("change", this.update);
    this.applyMode(this.currentMode, null);
  }

  get mode(): LayoutMode {
    return this.currentMode;
  }

  update = (): void => {
    const nextMode = resolveLayoutMode(
      this.window.innerWidth,
      this.window.innerHeight,
      this.portraitQuery?.matches,
    );
    if (nextMode === this.currentMode) return;
    const previousMode = this.currentMode;
    this.currentMode = nextMode;
    this.applyMode(nextMode, previousMode);
  };

  private applyMode(mode: LayoutMode, previousMode: LayoutMode | null): void {
    if (previousMode === "feed" && mode === "upright-notice") {
      this.preservedCardBackOpen = this.getCardBackOpen?.() ?? false;
      if (this.preservedCardBackOpen) this.setCardBackOpen?.(false);
    } else if (previousMode === "upright-notice" && mode === "feed"
      && this.preservedCardBackOpen !== null) {
      this.setCardBackOpen?.(this.preservedCardBackOpen);
      this.preservedCardBackOpen = null;
    }

    this.shell.dataset.layout = mode;
    this.shell.ownerDocument.documentElement.dataset.layout = mode;
    this.shell.hidden = mode === "upright-notice";
    this.notice.hidden = mode !== "upright-notice";
    this.onModeChange?.(mode);
  }
}
