interface CardDetailsController {
  open(origin: HTMLElement): void;
  close(): void;
}

export interface CardFlipControllerOptions {
  window: Window;
  document: Document;
  feed: HTMLElement;
  panel: HTMLElement;
  details: CardDetailsController;
  selectCard: (id: string) => void;
  closeButtonId?: string;
}

export class CardFlipController {
  private readonly window: Window;
  private readonly feed: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly details: CardDetailsController;
  private readonly selectCard: (id: string) => void;
  private readonly closeButton: HTMLElement | null;
  private flippedCard: HTMLElement | null = null;

  constructor(options: CardFlipControllerOptions) {
    this.window = options.window;
    this.feed = options.feed;
    this.panel = options.panel;
    this.details = options.details;
    this.selectCard = options.selectCard;
    this.closeButton = options.document.getElementById(options.closeButtonId ?? "details-close");

    this.panel.addEventListener("click", (event) => {
      const target = event.target as Element | null;
      if (target && this.closeButton?.contains(target)) this.flipBack();
    });
    this.panel.addEventListener("keydown", (event) => {
      if (event.key !== "Back" && event.key !== "Escape") return;
      const target = event.target as HTMLElement | null;
      if (target?.matches("[role='tab'], #details-tab-watch, #details-tab-about")) {
        this.flipBack();
      }
    });
    this.feed.addEventListener("scroll", () => {
      if (this.flippedCard && !this.isCentered(this.flippedCard)) this.flipBack();
    }, { passive: true });
  }

  get isOpen(): boolean {
    return this.flippedCard !== null;
  }

  get activeCard(): HTMLElement | null {
    return this.flippedCard;
  }

  activate(card: HTMLElement): void {
    const id = card.dataset.id;
    if (!id) return;
    if (!this.isCentered(card)) {
      this.selectCard(id);
      return;
    }
    if (this.flippedCard && this.flippedCard !== card) this.flipBack();
    this.flippedCard = card;
    const rectangle = card.getBoundingClientRect();
    const motion = this.window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? "crossfade"
      : "flip";
    card.inert = true;
    card.classList.add("menu__card--flipped");
    card.dataset.flipMotion = motion;
    this.panel.dataset.flipMotion = motion;
    this.panel.dataset.cardBackOpen = "true";
    this.panel.classList.add("details-panel--card-back");
    this.panel.style.position = "fixed";
    this.panel.style.top = `${rectangle.top}px`;
    this.panel.style.right = "auto";
    this.panel.style.bottom = "auto";
    this.panel.style.left = `${rectangle.left}px`;
    this.panel.style.width = `${rectangle.width}px`;
    this.panel.style.height = `${rectangle.height}px`;
    this.details.open(card);
  }

  flipBack(closeDetails = true): void {
    const card = this.flippedCard;
    if (!card) return;
    this.flippedCard = null;
    if (closeDetails) this.details.close();
    card.inert = false;
    card.classList.remove("menu__card--flipped");
    delete card.dataset.flipMotion;
    this.panel.classList.remove("details-panel--card-back");
    delete this.panel.dataset.cardBackOpen;
    delete this.panel.dataset.flipMotion;
    this.panel.removeAttribute("style");
    card.focus();
  }

  private isCentered(card: HTMLElement): boolean {
    const feedRect = this.feed.getBoundingClientRect();
    if (feedRect.height <= 0) return card.classList.contains("menu__card--selected");
    const cardRect = card.getBoundingClientRect();
    const feedCenter = (feedRect.top + feedRect.bottom) / 2;
    const cardCenter = (cardRect.top + cardRect.bottom) / 2;
    return Math.abs(feedCenter - cardCenter) <= Math.max(2, cardRect.height * 0.05);
  }
}
