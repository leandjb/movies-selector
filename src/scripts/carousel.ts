import {
  CAROUSEL_GUTTER_PX,
  CAROUSEL_PADDING_PX,
  CAROUSEL_REFLOW_DEBOUNCE_MS,
  CARD_CHROME_PX,
  MAX_CARD_WIDTH_PX,
  MAX_PORTRAIT_COLUMN_PX,
  MAX_SHELL_WIDTH_PX,
  MAX_VISIBLE_CARDS,
  MIN_VISIBLE_CARDS,
} from "../lib/limits";

export interface VisibleCountOptions {
  width: number;
  gap?: number;
  minimumCardWidth?: number;
  detailsOpen?: boolean;
  maximum?: number;
}

export interface CarouselViewport {
  width: number;
  height: number;
}

export interface CarouselGeometryOptions {
  viewport: CarouselViewport;
  headerHeight: number;
  railHeight: number;
  gap?: number;
  padding?: number;
  gutter?: number;
  cardChrome?: number;
  detailsOpen?: boolean;
}

export interface CarouselGeometry {
  visibleCount: number;
  cardWidth: number;
  shellWidth: number;
  panelWidth: number;
  rowHeight: number;
}

const finiteOr = (value: number | undefined, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : fallback;

export function calculateCarouselGeometry(options: CarouselGeometryOptions): CarouselGeometry {
  const width = finiteOr(options.viewport.width, 0);
  const height = finiteOr(options.viewport.height, 0);
  const headerHeight = finiteOr(options.headerHeight, 0);
  const railHeight = finiteOr(options.railHeight, 0);
  const gap = finiteOr(options.gap, 16);
  const padding = finiteOr(options.padding, CAROUSEL_PADDING_PX);
  const gutter = finiteOr(options.gutter, CAROUSEL_GUTTER_PX);
  const cardChrome = finiteOr(options.cardChrome, CARD_CHROME_PX);
  const availableRowHeight = Math.max(0, height - headerHeight - railHeight);
  const posterHeightRatio = 3 / 2;
  const heightDerivedWidth = Math.max(1, (availableRowHeight - cardChrome) / posterHeightRatio);
  const cardLimit = Math.min(heightDerivedWidth, MAX_CARD_WIDTH_PX);

  const availableWidth = Math.max(0, Math.min(width - (gutter * 2), MAX_SHELL_WIDTH_PX) - padding);
  const closedCount = availableWidth <= 0
    ? MIN_VISIBLE_CARDS
    : Math.floor((availableWidth + gap) / (cardLimit + gap));
  let baseCount = Math.max(MIN_VISIBLE_CARDS, Math.min(MAX_VISIBLE_CARDS, closedCount));
  if (width >= 1280 && width < 1366 && closedCount > 3) baseCount = 3;
  const cardWidth = Math.round(
    Math.min(cardLimit, (availableWidth - (gap * (baseCount - 1))) / baseCount),
  );
  const shellWidth = Math.round(
    (baseCount * cardWidth) + (gap * (baseCount - 1)) + padding,
  );
  const visibleCount = options.detailsOpen
    ? Math.max(2, baseCount - 1)
    : baseCount;
  const panelWidth = options.detailsOpen ? cardWidth : 0;
  const rowHeight = Math.round((cardWidth * posterHeightRatio) + cardChrome);

  return { visibleCount, cardWidth, shellWidth, panelWidth, rowHeight };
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
  private observer: IntersectionObserver | null = null;
  private selectionTimer: number | null = null;
  private readonly gap: number;
  private readonly minimumCardWidth: number;
  private readonly maximumVisible: number;
  private resizeTimer: number | null = null;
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
    this.window.addEventListener("resize", () => this.scheduleReflow());
    this.root.querySelector<HTMLElement>(".menu")?.addEventListener(
      "scroll",
      () => this.scheduleCenteredSelection(),
      { passive: true },
    );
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
    this.observeItems();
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
    this.reflow();
  }

  private scheduleReflow(): void {
    if (this.resizeTimer !== null) {
      this.window.clearTimeout(this.resizeTimer);
    }
    this.resizeTimer = this.window.setTimeout(() => {
      this.resizeTimer = null;
      this.reflow();
    }, CAROUSEL_REFLOW_DEBOUNCE_MS);
  }

  reflow(): number {
    const header = this.document.querySelector<HTMLElement>(".site-head");
    const rail = this.document.querySelector<HTMLElement>(".command-rail");
    if (this.isFeed()) {
      return this.reflowFeed();
    }
    const geometry = calculateCarouselGeometry({
      viewport: {
        width: this.window.innerWidth || this.document.documentElement.clientWidth,
        height: this.window.innerHeight || this.document.documentElement.clientHeight,
      },
      headerHeight: header?.getBoundingClientRect().height ?? 0,
      railHeight: rail?.getBoundingClientRect().height ?? 0,
      gap: this.gap,
      padding: CAROUSEL_PADDING_PX,
      gutter: CAROUSEL_GUTTER_PX,
      cardChrome: CARD_CHROME_PX,
      detailsOpen: this.detailsOpen,
    });
    const count = geometry.visibleCount;
    const cardWidth = `${geometry.cardWidth}px`;
    const shellWidth = `${geometry.shellWidth}px`;
    const rowHeight = `${geometry.rowHeight}px`;
    const viewportHeight = this.window.innerHeight || this.document.documentElement.clientHeight;
    const headerHeight = header?.getBoundingClientRect().height ?? 0;
    this.document.documentElement.style.setProperty("--card-width", cardWidth);
    this.document.documentElement.style.setProperty("--shell-width", shellWidth);
    this.document.documentElement.style.setProperty("--row-height", rowHeight);
    this.document.documentElement.style.setProperty("--panel-width", `${geometry.panelWidth}px`);
    this.document.documentElement.style.setProperty("--board-shell-height", `${Math.max(0, viewportHeight - headerHeight)}px`);
    this.root.style.setProperty("--visible-count", String(count));
    this.root.style.setProperty("--carousel-gap", `${this.gap}px`);
    this.root.style.setProperty("--card-width", cardWidth);
    this.root.style.setProperty("--card-height", rowHeight);
    this.root.style.setProperty("--shell-width", shellWidth);
    this.document.querySelectorAll<HTMLImageElement>(".menu__poster").forEach((image) => {
      image.sizes = cardWidth;
    });
    this.ensureSelectedVisible();
    return count;
  }

  private reflowFeed(): number {
    const viewportWidth = this.window.innerWidth || this.document.documentElement.clientWidth;
    const viewportHeight = this.window.innerHeight || this.document.documentElement.clientHeight;
    const header = this.document.querySelector<HTMLElement>(".site-head");
    const rail = this.document.querySelector<HTMLElement>(".command-rail");
    const headerHeight = header?.getBoundingClientRect().height ?? 0;
    const railHeight = rail?.getBoundingClientRect().height ?? 0;
    const viewportGutter = CAROUSEL_GUTTER_PX / 2;
    const availableHeight = Math.max(
      0,
      viewportHeight - headerHeight - railHeight - CAROUSEL_PADDING_PX,
    );
    const columnWidth = Math.min(
      MAX_PORTRAIT_COLUMN_PX,
      Math.max(0, viewportWidth - (viewportGutter * 2)),
    );
    const heightDerivedWidth = Math.max(
      1,
      ((availableHeight - CARD_CHROME_PX) * 2) / 3,
    );
    const cardWidth = Math.round(Math.min(columnWidth, heightDerivedWidth));
    const cardHeight = Math.round((cardWidth * 3) / 2 + CARD_CHROME_PX);
    const centerInset = Math.round(Math.max(0, (availableHeight - cardHeight) / 2));
    const documentRoot = this.document.documentElement;
    documentRoot.style.setProperty("--feed-top-height", `${headerHeight}px`);
    documentRoot.style.setProperty("--feed-bottom-height", `${railHeight}px`);
    documentRoot.style.setProperty("--feed-column-width", `${columnWidth}px`);
    documentRoot.style.setProperty("--feed-available-height", `${availableHeight}px`);
    documentRoot.style.setProperty("--feed-center-inset", `${centerInset}px`);
    documentRoot.style.setProperty("--card-width", `${cardWidth}px`);
    documentRoot.style.setProperty("--card-height", `${cardHeight}px`);
    documentRoot.style.setProperty("--row-height", `${cardHeight}px`);
    this.root.style.setProperty("--card-width", `${cardWidth}px`);
    this.root.style.setProperty("--card-height", `${cardHeight}px`);
    this.document.querySelectorAll<HTMLImageElement>(".menu__poster").forEach((image) => {
      image.sizes = `${cardWidth}px`;
    });
    this.ensureSelectedVisible();
    return 1;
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
    if (this.isFeed()) {
      const cardCenter = (cardRect.top + cardRect.bottom) / 2;
      const menuCenter = (menuRect.top + menuRect.bottom) / 2;
      menu.scrollTop += cardCenter - menuCenter;
      return;
    }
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
      const slot = element.querySelector<HTMLElement>(".menu__slot");
      if (slot) {
        const rank = this.items.indexOf(element.dataset.id ?? "") + 1;
        slot.textContent = selected ? `${rank} SELECTED` : String(rank);
        const label = element.getAttribute("aria-label");
        const structuredStart = label?.indexOf(". Slot ") ?? -1;
        if (label && structuredStart >= 0) {
          const title = element.querySelector<HTMLElement>(".menu__title")?.textContent ?? "";
          const score = element.querySelector<HTMLElement>(".badge--score")?.textContent ?? "";
          const year = element.querySelector<HTMLElement>(".badge--year")?.textContent ?? "";
          element.setAttribute(
            "aria-label",
            `${slot.textContent} ${title} ${score} ${year}${label.slice(structuredStart)}`,
          );
        }
      }
    }
    this.onSelectionChange?.(this.selectedId, this.selectedIndex);
    this.ensureSelectedVisible();
  }

  private isFeed(): boolean {
    return this.document.documentElement.dataset.layout === "feed";
  }

  private observeItems(): void {
    this.observer?.disconnect();
    this.observer = null;
    if (!this.isFeed()) return;
    const Observer = (this.window as Window & {
      IntersectionObserver?: typeof IntersectionObserver;
    }).IntersectionObserver;
    const menu = this.root.querySelector<HTMLElement>(".menu");
    if (!Observer || !menu) return;
    this.observer = new Observer(
      () => this.scheduleCenteredSelection(),
      { root: menu, threshold: [0, 0.5, 1] },
    );
    menu.querySelectorAll<HTMLElement>("[data-id]").forEach((card) => this.observer?.observe(card));
  }

  private scheduleCenteredSelection(): void {
    if (!this.isFeed()) return;
    if (this.selectionTimer !== null) this.window.clearTimeout(this.selectionTimer);
    this.selectionTimer = this.window.setTimeout(() => {
      this.selectionTimer = null;
      this.selectCentered();
    }, CAROUSEL_REFLOW_DEBOUNCE_MS);
  }

  private selectCentered(): void {
    const menu = this.root.querySelector<HTMLElement>(".menu");
    if (!menu) return;
    const menuRect = menu.getBoundingClientRect();
    const center = (menuRect.top + menuRect.bottom) / 2;
    const nearest = Array.from(menu.querySelectorAll<HTMLElement>("[data-id]"))
      .map((card) => {
        const rect = card.getBoundingClientRect();
        return {
          id: card.dataset.id ?? "",
          distance: Math.abs(((rect.top + rect.bottom) / 2) - center),
          measured: rect.height > 0,
        };
      })
      .filter(({ id, measured }) => id.length > 0 && measured)
      .sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.id !== this.selectedId) this.select(nearest.id);
  }
}
