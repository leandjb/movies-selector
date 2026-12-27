export interface VisibleCountOptions {
  width: number;
  gap?: number;
  minimumCardWidth?: number;
  detailsOpen?: boolean;
  maximum?: number;
}

export function clampCarouselIndex(index: number, length: number): number {
  if (!Number.isFinite(index) || length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, Math.trunc(index)));
}

export function calculateVisibleCount(
  optionsOrWidth: VisibleCountOptions | number,
  gap = 16,
  minimumCardWidth = 280,
  detailsOpen = false,
): number {
  const options = typeof optionsOrWidth === "number"
    ? { width: optionsOrWidth, gap, minimumCardWidth, detailsOpen }
    : optionsOrWidth;
  const width = Number.isFinite(options.width) ? Math.max(0, options.width) : 0;
  const actualGap = Number.isFinite(options.gap) ? Math.max(0, options.gap ?? 16) : 16;
  const minimum = Number.isFinite(options.minimumCardWidth)
    ? Math.max(1, options.minimumCardWidth ?? 280)
    : 280;
  const available = Math.max(0, width);
  const calculated = Math.floor((available + actualGap) / (minimum + actualGap));
  const maximum = options.maximum ?? 5;
  const floor = options.detailsOpen ? 2 : 3;
  if (!options.detailsOpen) {
    if (available < 900) return 2;
    if (available < 1500) return 3;
  }
  return Math.max(floor, Math.min(maximum, calculated));
}

export interface CarouselControllerOptions {
  window: Window;
  document: Document;
  root: HTMLElement;
  ids?: string[];
  gap?: number;
  minimumCardWidth?: number;
  maximumVisible?: number;
  onSelectionChange?: (id: string | null, index: number) => void;
}

export class CarouselController {
  readonly window: Window;
  readonly document: Document;
  readonly root: HTMLElement;
  private items: string[];
  private index = 0;
  private detailsOpen = false;
  private readonly gap: number;
  private readonly minimumCardWidth: number;
  private readonly maximumVisible: number;
  private readonly onSelectionChange?: (id: string | null, index: number) => void;

  constructor(options: CarouselControllerOptions) {
    this.window = options.window;
    this.document = options.document;
    this.root = options.root;
    this.items = [...(options.ids ?? [])];
    this.gap = options.gap ?? 16;
    this.minimumCardWidth = options.minimumCardWidth ?? 280;
    this.maximumVisible = options.maximumVisible ?? 5;
    this.onSelectionChange = options.onSelectionChange;
    this.window.addEventListener("resize", () => this.reflow());
    this.reflow();
  }

  get selectedId(): string | null {
    return this.items[this.index] ?? null;
  }

  get selectedIndex(): number {
    return this.items.length === 0 ? -1 : this.index;
  }

  get visibleCount(): number {
    const width = this.root.getBoundingClientRect?.().width
      ?? this.root.clientWidth
      ?? 0;
    return calculateVisibleCount({
      width,
      gap: this.gap,
      minimumCardWidth: this.minimumCardWidth,
      detailsOpen: this.detailsOpen,
      maximum: this.maximumVisible,
    });
  }

  setItems(ids: string[], preferredId?: string | null): void {
    const previous = preferredId ?? this.selectedId;
    this.items = [...ids];
    if (this.items.length === 0) {
      this.index = 0;
      this.onSelectionChange?.(null, -1);
      return;
    }
    const found = previous === null ? -1 : this.items.indexOf(previous);
    this.index = found >= 0 ? found : clampCarouselIndex(this.index, this.items.length);
    this.applySelection();
  }

  select(id: string): boolean {
    const found = this.items.indexOf(id);
    if (found < 0) return false;
    this.index = found;
    this.applySelection();
    return true;
  }

  selectIndex(index: number): string | null {
    if (this.items.length === 0) return null;
    this.index = clampCarouselIndex(index, this.items.length);
    this.applySelection();
    return this.selectedId;
  }

  next(): string | null {
    return this.selectIndex(this.selectedIndex + 1);
  }

  previous(): string | null {
    return this.selectIndex(this.selectedIndex - 1);
  }

  setDetailsOpen(open: boolean): void {
    this.detailsOpen = open;
  }

  reflow(): number {
    const count = this.visibleCount;
    this.root.style.setProperty("--visible-count", String(count));
    this.root.style.setProperty("--carousel-gap", `${this.gap}px`);
    this.ensureSelectedVisible();
    return count;
  }

  private ensureSelectedVisible(): void {
    const menu = this.root.querySelector<HTMLElement>(".menu");
    if (!menu) return;
    const card = Array.from(menu.querySelectorAll<HTMLElement>("[data-id]"))
      .find((candidate) => candidate.dataset.id === this.selectedId);
    if (!card) return;
    const cardRect = card.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    if (cardRect.width <= 0 || menuRect.width <= 0) return;
    if (cardRect.left < menuRect.left) {
      menu.scrollLeft = Math.max(0, menu.scrollLeft - (menuRect.left - cardRect.left));
    } else if (cardRect.right > menuRect.right) {
      menu.scrollLeft += cardRect.right - menuRect.right;
    }
  }

  private applySelection(): void {
    for (const element of Array.from(this.root.querySelectorAll<HTMLElement>("[data-id]"))) {
      const selected = element.dataset.id === this.selectedId;
      element.classList.toggle("menu__card--selected", selected);
      element.setAttribute("aria-selected", selected ? "true" : "false");
    }
    this.onSelectionChange?.(this.selectedId, this.selectedIndex);
  }
}
