import { limits, type LimitPolicy } from "../lib/limits";
import type { WatchRegion } from "../lib/watch-region";
import { replaceContent } from "./dom";

export interface CountrySelectorControllerOptions {
  window: Window;
  document: Document;
  root: HTMLElement;
  regions: readonly WatchRegion[];
  selectedCode: string;
  policy?: LimitPolicy;
  controlId?: string;
  onChange?: (code: string) => void;
  onCancel?: () => void;
}

export class CountrySelectorController {
  readonly window: Window;
  readonly document: Document;
  readonly root: HTMLElement;
  private regions: WatchRegion[];
  readonly policy: LimitPolicy;
  private readonly onChange?: (code: string) => void;
  private readonly onCancel?: () => void;
  private readonly controlId: string;
  private pendingCode: string;
  private index: number;
  private prefix = "";
  private prefixTimer: number | null = null;
  private suppressTouchClickUntil = 0;

  constructor(options: CountrySelectorControllerOptions) {
    this.window = options.window;
    this.document = options.document;
    this.root = options.root;
    this.policy = options.policy ?? limits;
    this.regions = [...options.regions].sort((left, right) =>
      left.name.localeCompare(right.name, "en") || left.code.localeCompare(right.code),
    ).slice(0, this.policy.MAX_COUNTRY_ROWS);
    this.onChange = options.onChange;
    this.onCancel = options.onCancel;
    this.controlId = options.controlId ?? "country-control";
    this.pendingCode = options.selectedCode;
    this.index = Math.max(0, this.regions.findIndex((region) => region.code === options.selectedCode));

    this.document.addEventListener("keydown", (event) => {
      if (this.root.hidden) return;
      this.handleKey(event);
    });
    this.root.addEventListener("touchstart", (event) => {
      const target = (event.target as Element | null)?.closest<HTMLElement>("[data-code]");
      if (!target?.dataset.code) return;
      event.preventDefault();
      event.stopPropagation();
      this.suppressTouchClickUntil = Date.now() + 750;
      this.activate(target.dataset.code);
    }, { passive: false });
    this.root.addEventListener("click", (event) => {
      if (Date.now() < this.suppressTouchClickUntil) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>("[data-code]");
      if (!target?.dataset.code) return;
      this.activate(target.dataset.code);
    });
  }

  get selectedCode(): string {
    return this.pendingCode;
  }

  get activeIndex(): number {
    return this.index;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(): void {
    if (this.regions.length === 0) {
      this.root.hidden = true;
      return;
    }
    this.pendingCode = this.pendingCode || this.regions[0]!.code;
    const found = this.regions.findIndex((region) => region.code === this.pendingCode);
    this.index = found >= 0 ? found : 0;
    this.prefix = "";
    this.root.hidden = false;
    this.render();
    this.document.getElementById(this.controlId)?.setAttribute("aria-expanded", "true");
  }

  close(): void {
    this.root.hidden = true;
    this.document.getElementById(this.controlId)?.setAttribute("aria-expanded", "false");
    const list = this.root.querySelector<HTMLElement>("[role=\"listbox\"]");
    if (list) replaceContent(list);
  }

  cancel(): void {
    this.close();
    this.onCancel?.();
    this.restoreControlFocus();
  }

  moveUp(): void {
    if (this.regions.length === 0) return;
    this.index = this.index <= 0 ? this.regions.length - 1 : this.index - 1;
    this.updateActive("nearest");
  }

  moveDown(): void {
    if (this.regions.length === 0) return;
    this.index = this.index >= this.regions.length - 1 ? 0 : this.index + 1;
    this.updateActive("nearest");
  }

  apply(): void {
    const region = this.regions[this.index];
    if (!region) return;
    this.pendingCode = region.code;
    this.close();
    this.restoreControlFocus();
    this.onChange?.(region.code);
  }

  setRegions(regions: readonly WatchRegion[], selectedCode: string): void {
    this.regions.splice(
      0,
      this.regions.length,
      ...[...regions].sort((left, right) =>
        left.name.localeCompare(right.name, "en") || left.code.localeCompare(right.code),
      ).slice(0, this.policy.MAX_COUNTRY_ROWS),
    );
    this.pendingCode = selectedCode;
    const found = this.regions.findIndex((region) => region.code === selectedCode);
    this.index = found >= 0 ? found : 0;
    if (this.isOpen) this.render();
  }

  handleKey(event: KeyboardEvent): boolean {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      this.moveUp();
      return true;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.moveDown();
      return true;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      return true;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      this.apply();
      return true;
    }
    if (event.key === "Escape" || event.key === "Back") {
      event.preventDefault();
      event.stopPropagation();
      this.cancel();
      return true;
    }
    if (/^[a-z]$/i.test(event.key)) {
      event.preventDefault();
      this.searchLetter(event.key);
      return true;
    }
    return false;
  }

  private restoreControlFocus(): void {
    const control = this.document.getElementById(this.controlId);
    control?.focus();
  }

  private searchLetter(letter: string): void {
    this.prefix = `${this.prefix}${letter.toLowerCase()}`;
    if (this.prefixTimer !== null) this.window.clearTimeout(this.prefixTimer);
    this.prefixTimer = this.window.setTimeout(() => {
      this.prefix = "";
      this.prefixTimer = null;
    }, 750);
    const found = this.regions.findIndex((region) =>
      region.name.toLowerCase().startsWith(this.prefix),
    );
    if (found >= 0) {
      this.index = found;
      this.updateActive("nearest");
    }
  }

  private activate(code: string): void {
    const found = this.regions.findIndex((region) => region.code === code);
    if (found < 0) return;
    this.index = found;
    this.apply();
  }

  private render(): void {
    const list = this.root.querySelector<HTMLElement>("[role=\"listbox\"]")
      ?? this.document.getElementById("country-list");
    if (!list) return;

    replaceContent(list);
    for (const region of this.regions) {
      const item = this.document.createElement("li");
      item.className = "details-panel__country-option";
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", "false");
      item.dataset.code = region.code;
      item.textContent = `${region.name} (${region.code})`;
      item.setAttribute("aria-label", `${region.name} (${region.code})`);
      item.tabIndex = -1;
      list.append(item);
    }
    this.updateActive("center");
  }

  private updateActive(block: ScrollLogicalPosition): void {
    const activeCode = this.regions[this.index]?.code;
    const list = this.root.querySelector<HTMLElement>("[role=\"listbox\"]")
      ?? this.document.getElementById("country-list");
    if (!list || !activeCode) return;
    let active: HTMLElement | null = null;
    for (const item of list.querySelectorAll<HTMLElement>("[role=\"option\"]")) {
      const selected = item.dataset.code === activeCode;
      item.setAttribute("aria-selected", selected ? "true" : "false");
      item.tabIndex = selected ? 0 : -1;
      if (selected) active = item;
    }
    active?.focus();
    active?.scrollIntoView?.({ block });
    const watchBody = list.closest<HTMLElement>(".details-panel__tab-panel");
    if (watchBody) watchBody.scrollTop = 0;
  }
}
