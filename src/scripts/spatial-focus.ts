export type SpatialDirection = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export interface SpatialZone {
  name: string;
  items: HTMLElement[];
  rows?: HTMLElement[][];
}

export interface SpatialFocusOptions {
  window: Window;
  document: Document;
  zones: SpatialZone[];
  onZoneChange?: (zone: string, index: number) => void;
}

const isTextEditing = (target: EventTarget | null): boolean => {
  if (!(target && typeof target === "object")) return false;
  const element = target as HTMLElement;
  if (typeof element.matches !== "function") return false;
  return element.matches("input, textarea, select, [contenteditable='true']");
};

export function moveInFocusZone(
  controller: SpatialFocusController,
  key: string,
): boolean {
  return controller.handleKey({
    key,
    target: controller.document.activeElement,
    preventDefault(): void {},
  } as unknown as KeyboardEvent);
}

export class SpatialFocusController {
  readonly window: Window;
  readonly document: Document;
  private readonly zones: SpatialZone[];
  private readonly onZoneChange?: (zone: string, index: number) => void;
  private activeZone = -1;
  private activeIndex = 0;

  constructor(options: SpatialFocusOptions) {
    this.window = options.window;
    this.document = options.document;
    this.zones = options.zones.map((zone) => ({
      ...zone,
      items: zone.items.filter((item) => !item.hidden && !item.hasAttribute("disabled")),
    }));
    this.onZoneChange = options.onZoneChange;
    this.document.addEventListener("focusin", this.revealFocusedElement);
  }

  get zoneNames(): string[] {
    return this.zones.map((zone) => zone.name);
  }

  get currentZone(): string | null {
    return this.zones[this.activeZone]?.name ?? null;
  }

  get currentIndex(): number {
    return this.activeIndex;
  }

  setZones(zones: SpatialZone[]): void {
    this.zones.splice(0, this.zones.length, ...zones.map((zone) => ({
      ...zone,
      items: zone.items.filter((item) => !item.hidden && !item.hasAttribute("disabled")),
    })));
  }

  focus(zoneName: string, index = 0): boolean {
    const zoneIndex = this.zones.findIndex((zone) => zone.name === zoneName);
    if (zoneIndex < 0) return false;
    const zone = this.zones[zoneIndex]!;
    if (zone.items.length === 0) return false;
    this.activeZone = zoneIndex;
    this.activeIndex = Math.max(0, Math.min(zone.items.length - 1, index));
    this.focusActive();
    return true;
  }

  handleKey(event: KeyboardEvent): boolean {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " ", "Escape", "Back"].includes(event.key)) {
      return false;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (isTextEditing(event.target) || isTextEditing(this.document.activeElement)) return false;
    }

    const active = this.document.activeElement as HTMLElement | null;
    if (active) {
      const found = this.findActive(active);
      if (found) {
        this.activeZone = found.zone;
        this.activeIndex = found.index;
      }
    }

    if (event.key === "Enter" || event.key === " ") {
      const active = this.document.activeElement as HTMLElement | null;
      if (active && active.matches("button, a[href], [role='button']")) {
        event.preventDefault();
        active.click();
        return true;
      }
      return false;
    }

    if (event.key === "Escape" || event.key === "Back") return false;
    if (this.activeZone < 0) {
      const active = this.document.activeElement as HTMLElement | null;
      if (active) {
        const found = this.findActive(active);
        if (found) this.activeZone = found.zone;
      }
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (this.activeZone < 0) return false;
      const zone = this.zones[this.activeZone]!;
      if (zone.items.length === 0) return false;
      const delta = event.key === "ArrowRight" ? 1 : -1;
      this.activeIndex = Math.max(0, Math.min(zone.items.length - 1, this.activeIndex + delta));
      event.preventDefault();
      this.focusActive();
      return true;
    }

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (this.activeZone < 0) return false;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextZone = this.activeZone + direction;
      if (nextZone < 0 || nextZone >= this.zones.length) return false;
      const targetZone = this.zones[nextZone]!;
      if (targetZone.items.length === 0) return false;
      const index = Math.min(this.activeIndex, targetZone.items.length - 1);
      this.activeZone = nextZone;
      this.activeIndex = index;
      event.preventDefault();
      this.focusActive();
      return true;
    }

    return false;
  }

  private findActive(active: HTMLElement): { zone: number; index: number } | null {
    for (let zoneIndex = 0; zoneIndex < this.zones.length; zoneIndex += 1) {
      const index = this.zones[zoneIndex]!.items.indexOf(active);
      if (index >= 0) return { zone: zoneIndex, index };
    }
    return null;
  }

  private focusActive(): void {
    const zone = this.zones[this.activeZone];
    const item = zone?.items[this.activeIndex];
    if (!item) return;
    item.focus();
    this.onZoneChange?.(zone!.name, this.activeIndex);
  }

  private readonly revealFocusedElement = (event: FocusEvent): void => {
    const target = event.target as HTMLElement | null;
    if (!target || typeof target.scrollIntoView !== "function") return;
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
}
