import type { MediaType } from "../lib/types";

export type DetailsTab = "watch" | "about";

export interface DetailsPanelMovie {
  id: string;
  title: string | null;
  year: number | null;
  source?: "tmdb" | "imdb";
  tmdbId?: number;
  mediaType?: MediaType;
}

export interface DetailsPanelControllerOptions {
  window: Window;
  document: Document;
  panel: HTMLElement;
  closeButtonId?: string;
  onTabChange?: (tab: DetailsTab) => void;
  onClose?: () => void;
}

type DetailsFocusLevel = "tab" | "body" | "control";

export class DetailsPanelController {
  readonly window: Window;
  readonly document: Document;
  readonly panel: HTMLElement;
  private active: DetailsTab = "watch";
  private origin: HTMLElement | null = null;
  private focusLevel: DetailsFocusLevel = "tab";
  private readonly closeButton: HTMLElement | null;
  private readonly onTabChange?: (tab: DetailsTab) => void;
  private readonly onClose?: () => void;

  constructor(options: DetailsPanelControllerOptions) {
    this.window = options.window;
    this.document = options.document;
    this.panel = options.panel;
    this.onTabChange = options.onTabChange;
    this.onClose = options.onClose;

    for (const tab of ["watch", "about"] as const) {
      const button = this.document.getElementById(`details-tab-${tab}`);
      button?.addEventListener("click", () => this.setTab(tab));
    }
    this.closeButton = options.closeButtonId
      ? this.document.getElementById(options.closeButtonId)
      : this.document.getElementById("details-close");
    this.closeButton?.addEventListener("click", () => this.close());
    this.panel.addEventListener("keydown", (event) => {
      if (this.isCountryPopoverOpen()) return;
      const target = event.target as HTMLElement | null;
      if (target === this.closeButton) {
        this.handleCloseKey(event);
        return;
      }
      if (target?.getAttribute("role") === "tab" || target?.id?.startsWith("details-tab-")) {
        this.handleTabKey(event);
        return;
      }
      if (target?.id === "details-panel-source") {
        this.handleSourceKey(event);
        return;
      }
      const body = this.activeBody();
      if (target && body?.contains(target)) {
        const controls = this.visibleControls(body);
        const control = target.closest<HTMLElement>(
          "button, a[href], [role='button'], [role='option'], [tabindex]",
        );
        if (control && controls.includes(control)) {
          this.handleControlKey(event, control, controls);
          return;
        }
        this.handleBodyKey(event, body);
        return;
      }
      if (event.key === "Escape" || event.key === "Back") {
        event.preventDefault();
        event.stopPropagation();
        this.focusTab();
      }
    });
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  get activeTab(): DetailsTab {
    return this.active;
  }

  get navigationLevel(): DetailsFocusLevel {
    return this.focusLevel;
  }

  open(origin?: HTMLElement | null, focus = true): void {
    this.origin = origin ?? (this.document.activeElement as HTMLElement | null);
    this.panel.hidden = false;
    this.setTab("watch");
    const watchBody = this.document.getElementById("details-watch-panel");
    if (watchBody) watchBody.scrollTop = 0;
    this.focusLevel = "tab";
    if (focus) this.focus();
  }

  updateOrigin(origin: HTMLElement | null): void {
    this.origin = origin;
  }

  close(): void {
    if (this.panel.hidden) return;
    this.panel.hidden = true;
    this.focusLevel = "tab";
    this.onClose?.();
    const target = this.origin?.isConnected ? this.origin : null;
    target?.focus();
  }

  setTab(tab: DetailsTab): void {
    if (tab !== "watch" && tab !== "about") return;
    const changed = tab !== this.active;
    this.active = tab;
    this.focusLevel = "tab";
    for (const candidate of ["watch", "about"] as const) {
      const button = this.document.getElementById(`details-tab-${candidate}`);
      const pane = this.document.getElementById(`details-${candidate}-panel`);
      const current = candidate === tab;
      button?.setAttribute("aria-selected", current ? "true" : "false");
      button?.setAttribute("tabindex", current ? "0" : "-1");
      if (pane) {
        pane.hidden = !current;
        if (current && changed) pane.scrollTop = 0;
      }
    }
    this.onTabChange?.(tab);
  }

  focus(): void {
    this.focusLevel = "tab";
    this.document.getElementById(`details-tab-${this.active}`)?.focus();
  }

  private handleTabKey(event: KeyboardEvent): void {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      this.focusLevel = "tab";
      this.closeButton?.focus();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "ArrowLeft") {
        if (this.active === "about") {
          this.setTab("watch");
          this.document.getElementById("details-tab-watch")?.focus();
        }
        return;
      }
      if (this.active === "watch") {
        this.setTab("about");
        this.document.getElementById("details-tab-about")?.focus();
      } else {
        this.closeButton?.focus();
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      const body = this.activeBody();
      if (body) {
        body.tabIndex = 0;
        body.focus();
        this.focusLevel = "body";
      }
      return;
    }
    if (event.key === "Escape" || event.key === "Back") {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  private handleCloseKey(event: KeyboardEvent): void {
    if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      event.stopPropagation();
      this.focusTab();
      return;
    }
    if (event.key === "Enter" || event.key === "Back") {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  }

  private handleBodyKey(event: KeyboardEvent, body: HTMLElement): void {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      this.focusTab();
      return;
    }
    if (event.key === "Escape" || event.key === "Back") {
      event.preventDefault();
      event.stopPropagation();
      this.focusTab();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      this.pageBody(body, "down");
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      this.pageBody(body, "up");
    }
  }

  private handleControlKey(
    event: KeyboardEvent,
    control: HTMLElement,
    controls: HTMLElement[],
  ): void {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight" ||
      event.key === "Escape" || event.key === "Back") {
      event.preventDefault();
      event.stopPropagation();
      this.focusTab();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      const body = this.activeBody();
      if (body) this.pageBody(body, event.key === "ArrowDown" ? "down" : "up", control, controls);
    }
  }

  private handleSourceKey(event: KeyboardEvent): void {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight" ||
      event.key === "Escape" || event.key === "Back") {
      event.preventDefault();
      event.stopPropagation();
      this.focusTab();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      const body = this.activeBody();
      if (body) this.pageFromSource(body);
    }
  }

  private activeBody(): HTMLElement | null {
    return this.document.getElementById(`details-${this.active}-panel`);
  }

  private focusTab(): void {
    this.focusLevel = "tab";
    this.document.getElementById(`details-tab-${this.active}`)?.focus();
  }

  private focusControl(control: HTMLElement): void {
    this.focusLevel = "control";
    control.focus();
    if (typeof control.scrollIntoView === "function") {
      control.scrollIntoView({ block: "nearest" });
    }
  }

  private scrollBody(body: HTMLElement, delta: number): void {
    if (typeof body.scrollBy === "function") {
      body.scrollBy({ top: delta, behavior: "auto" });
    } else {
      body.scrollTop += delta;
    }
  }

  private atLowerScrollBoundary(body: HTMLElement): boolean {
    const maxScroll = Math.max(0, body.scrollHeight - body.clientHeight);
    return body.scrollTop >= maxScroll - 1;
  }

  private atUpperScrollBoundary(body: HTMLElement): boolean {
    return body.scrollTop <= 1;
  }

  private pageBody(
    body: HTMLElement,
    direction: "down" | "up",
    current?: HTMLElement,
    controls = this.visibleControls(body),
  ): void {
    if (direction === "up" && !current && this.atUpperScrollBoundary(body)) {
      this.focusTab();
      return;
    }

    const next = this.nextControlInDirection(body, controls, direction, current);
    if (next && this.isFullyVisible(body, next)) {
      this.focusControl(next);
      return;
    }

    const canMove = direction === "down"
      ? !this.atLowerScrollBoundary(body)
      : !this.atUpperScrollBoundary(body);
    if (canMove) {
      const step = Math.max(1, body.clientHeight * 0.75);
      this.scrollBody(body, direction === "down" ? step : -step);
      return;
    }
    if (direction === "down") {
      this.focusSourceOrTab();
    } else {
      this.focusTab();
    }
  }

  private pageFromSource(body: HTMLElement): void {
    const controls = this.visibleControls(body);
    const previous = controls[controls.length - 1];
    if (previous && this.isFullyVisible(body, previous)) {
      this.focusControl(previous);
      return;
    }
    if (!this.atUpperScrollBoundary(body)) {
      this.scrollBody(body, -Math.max(1, body.clientHeight * 0.75));
      return;
    }
    this.focusTab();
  }

  private nextControlInDirection(
    body: HTMLElement,
    controls: HTMLElement[],
    direction: "down" | "up",
    current?: HTMLElement,
  ): HTMLElement | undefined {
    const index = current ? controls.indexOf(current) : -1;
    if (current) {
      return direction === "down" ? controls[index + 1] : controls[index - 1];
    }

    const viewport = body.getBoundingClientRect();
    if (direction === "down") {
      return controls.find((control) =>
        control.getBoundingClientRect().bottom >= viewport.top);
    }
    for (let candidate = controls.length - 1; candidate >= 0; candidate -= 1) {
      if (controls[candidate]!.getBoundingClientRect().top <= viewport.bottom) {
        return controls[candidate];
      }
    }
    return undefined;
  }

  private isFullyVisible(body: HTMLElement, control: HTMLElement): boolean {
    const viewport = body.getBoundingClientRect();
    const rect = control.getBoundingClientRect();
    return rect.top >= viewport.top - 1 && rect.bottom <= viewport.bottom + 1;
  }

  private focusSourceOrTab(): void {
    const source = this.document.getElementById("details-panel-source");
    if (source && this.isVisible(source)) {
      this.focusControl(source);
      return;
    }
    this.focusTab();
  }

  private isVisible(element: HTMLElement): boolean {
    if (!element.isConnected || element.hidden || element.closest("[hidden], [aria-hidden='true']")) return false;
    if ((element as HTMLButtonElement).disabled) return false;
    if (element.getAttribute("aria-disabled") === "true") return false;
    const style = this.window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  private visibleControls(body: HTMLElement): HTMLElement[] {
    const candidates = [
      ...body.querySelectorAll<HTMLElement>(
        "button, a[href], [role='button'], [role='option'], [tabindex]:not([tabindex='-1'])",
      ),
    ];
    return candidates.filter((candidate) =>
      !candidate.closest("#country-selector") && this.isVisible(candidate));
  }

  private isCountryPopoverOpen(): boolean {
    const selector = this.document.getElementById("country-selector");
    return Boolean(selector && !selector.hidden);
  }
}
