import type { LimitPolicy } from "../lib/limits";
import { limits } from "../lib/limits";
import type { StorageLike } from "../lib/storage";
import { saveWatchRegion } from "../lib/storage";
import type { WatchRegion } from "../lib/watch-region";
import { WatchRegionPolicy, WatchRegionService } from "../lib/watch-region";
import type { WatchAvailability } from "../lib/watch-provider";
import { WatchProviderService } from "../lib/watch-provider";
import type { MediaType } from "../lib/types";
import { CountrySelectorController } from "./country-selector-controller";
import { RequestCoordinator } from "../lib/request-coordinator";
import { replaceContent } from "./dom";

export type WatchPanelState =
  | "keyless"
  | "loading-regions"
  | "loading"
  | "ready"
  | "empty"
  | "error"
  | "region-error";

export interface WatchPanelControllerOptions {
  window: Window;
  document: Document;
  tmdbKey: string;
  regionService?: WatchRegionService;
  providerService?: WatchProviderService;
  regionPolicy?: WatchRegionPolicy;
  storage?: StorageLike | null;
  policy?: LimitPolicy;
  coordinator?: RequestCoordinator;
  onStateChange?: (state: WatchPanelState) => void;
}

export class WatchPanelController {
  readonly window: Window;
  readonly document: Document;
  readonly tmdbKey: string;
  readonly regionService: WatchRegionService;
  readonly providerService: WatchProviderService;
  readonly regionPolicy: WatchRegionPolicy;
  readonly policy: LimitPolicy;
  private readonly storage: StorageLike | null;
  private readonly onStateChange?: (state: WatchPanelState) => void;
  private countrySelector: CountrySelectorController | null = null;
  private regions: WatchRegion[] = [];
  private country = "CO";
  private title: { type: MediaType; tmdbId: number } | null = null;
  private generation = 0;
  private state: WatchPanelState = "keyless";
  private retryKind: "regions" | "providers" = "regions";

  constructor(options: WatchPanelControllerOptions) {
    this.window = options.window;
    this.document = options.document;
    this.tmdbKey = options.tmdbKey;
    this.policy = options.policy ?? limits;
    this.storage = options.storage ?? null;
    const coordinator = options.coordinator ?? new RequestCoordinator({
      fetch: typeof this.window.fetch === "function"
        ? this.window.fetch.bind(this.window)
        : undefined,
    });
    this.regionService = options.regionService ?? new WatchRegionService({
      tmdbKey: this.tmdbKey,
      policy: this.policy,
      navigator: this.window.navigator,
      storage: this.storage,
      coordinator,
    });
    this.providerService = options.providerService ?? new WatchProviderService({
      tmdbKey: this.tmdbKey,
      policy: this.policy,
      coordinator,
    });
    this.regionPolicy = options.regionPolicy ?? new WatchRegionPolicy({
      storage: this.storage,
      navigator: this.window.navigator,
      policy: this.policy,
    });
    this.onStateChange = options.onStateChange;

    this.document.getElementById("country-control")?.addEventListener("click", () => {
      if (!this.countrySelector) this.mountCountrySelector(this.regions);
      this.countrySelector?.open();
      this.setCountryExpanded(this.countrySelector?.isOpen ?? false);
    });
    this.document.getElementById("watch-retry")?.addEventListener("click", () => {
      void this.retry();
    });
  }

  get activeState(): WatchPanelState {
    return this.state;
  }

  get activeCountry(): string {
    return this.country;
  }

  async loadTitle(type: MediaType, tmdbId: number): Promise<void> {
    this.title = { type, tmdbId };
    if (!/^[0-9a-f]{32}$/i.test(this.tmdbKey)) {
      this.setState("keyless");
      this.renderKeyless();
      return;
    }

    this.setState("loading-regions");
    const generation = ++this.generation;
    let regions: WatchRegion[] = [];
    try {
      regions = await this.regionService.load();
      if (generation !== this.generation) return;
    } catch {
      if (generation !== this.generation) return;
    }

    this.regions = regions;
    this.country = regions.length > 0
      ? this.regionPolicy.resolve(regions)
      : "CO";
    this.renderCountry();
    this.mountCountrySelector(regions);

    if (regions.length === 0) {
      this.retryKind = "regions";
      this.setState("region-error");
      this.renderRegionError();
      return;
    }
    await this.loadProviders(generation);
  }

  async setCountry(code: string): Promise<void> {
    if (!/^[A-Z]{2}$/.test(code)) return;
    if (!this.regions.some((region) => region.code === code) && code !== "CO") return;
    this.country = code;
    saveWatchRegion(this.storage, code);
    this.regionPolicy.persist(code);
    this.renderCountry();
    this.countrySelector?.setRegions(this.regions, code);
    this.countrySelector?.close();
    if (this.title) {
      this.providerService.cancel();
      await this.loadProviders(++this.generation);
    }
  }

  async retry(): Promise<void> {
    if (!this.title) {
      this.regionService.clearCache();
      await this.loadRegionsOnly(true);
      return;
    }
    if (this.retryKind === "regions") {
      this.regionService.clearCache();
      await this.loadRegionsOnly(true);
      if (this.regions.length > 0) await this.loadProviders(++this.generation);
      return;
    }
    await this.loadProviders(++this.generation);
  }

  cancel(): void {
    this.generation += 1;
    this.providerService.cancel();
  }

  private async loadRegionsOnly(force = false): Promise<void> {
    if (!/^[0-9a-f]{32}$/i.test(this.tmdbKey)) {
      this.setState("keyless");
      this.renderKeyless();
      return;
    }
    this.setState("loading-regions");
    const regions = await this.regionService.load(force);
    this.regions = regions;
    this.country = regions.length > 0 ? this.regionPolicy.resolve(regions) : "CO";
    this.renderCountry();
    this.mountCountrySelector(regions);
    if (regions.length === 0) {
      this.retryKind = "regions";
      this.setState("region-error");
      this.renderRegionError();
    }
  }

  private async loadProviders(generation: number): Promise<void> {
    if (!this.title) return;
    this.setState("loading");
    this.renderLoading();
    try {
      const availability = await this.providerService.load(
        this.title.type,
        this.title.tmdbId,
        this.country,
      );
      if (generation !== this.generation) return;
      if (availability.streaming.length === 0 && availability.rent.length === 0) {
        this.setState("empty");
        this.renderAvailability(availability);
      } else {
        this.setState("ready");
        this.renderAvailability(availability);
      }
    } catch (error) {
      if (generation !== this.generation) return;
      if (error instanceof DOMException && error.name === "AbortError") return;
      this.retryKind = "providers";
      this.setState("error");
      this.renderError();
    }
  }

  private mountCountrySelector(regions: WatchRegion[]): void {
    const root = this.document.getElementById("country-selector");
    if (!root) return;
    if (this.countrySelector) {
      this.countrySelector.setRegions(regions, this.country);
      return;
    }
    this.countrySelector = new CountrySelectorController({
      window: this.window,
      document: this.document,
      root,
      regions,
      selectedCode: this.country,
      policy: this.policy,
      onChange: (code) => {
        void this.setCountry(code);
      },
    });
  }

  private setState(state: WatchPanelState): void {
    this.state = state;
    this.onStateChange?.(state);
  }

  private renderCountry(): void {
    const control = this.document.getElementById("country-control");
    if (!control) return;
    const label = this.countryLabel();
    control.textContent = label;
    control.setAttribute("aria-label", label);
  }

  private renderLoading(): void {
    const status = this.document.getElementById("watch-status");
    if (status) status.textContent = `Loading watch availability for ${this.countryLabel()}…`;
    this.hideRetry();
    this.setCountryExpanded(false);
    this.clearProviders();
  }

  private renderKeyless(): void {
    const status = this.document.getElementById("watch-status");
    if (status) status.textContent = "Watch availability is unavailable in this build.";
    this.hideRetry();
    this.setCountryExpanded(false);
    this.clearProviders();
  }

  private renderRegionError(): void {
    const status = this.document.getElementById("watch-status");
    if (status) status.textContent = "Country information could not be loaded. Colombia (CO) remains selected.";
    this.showRetry();
  }

  private renderError(): void {
    const status = this.document.getElementById("watch-status");
    if (status) status.textContent = `Watch availability could not be loaded for ${this.countryLabel()}.`;
    this.showRetry();
    this.renderCategoryError("watch-streaming", "streaming");
    this.renderCategoryError("watch-rent", "rental");
  }

  private renderCategoryError(
    id: string,
    category: "streaming" | "rental",
  ): void {
    const container = this.document.getElementById(id);
    if (!container) return;
    replaceContent(container);
    const error = this.document.createElement("p");
    error.className = "watch-availability__empty";
    error.textContent = `${category === "streaming" ? "Streaming" : "Rental"} availability could not be loaded for ${this.countryLabel()}.`;
    container.append(error);
  }

  private renderAvailability(availability: WatchAvailability): void {
    const status = this.document.getElementById("watch-status");
    if (status) {
      if (availability.streaming.length === 0 && availability.rent.length === 0) {
        status.textContent = `No streaming or rental services are listed for ${this.countryLabel()}.`;
      } else if (availability.streaming.length === 0) {
        status.textContent = `No streaming services are listed for ${this.countryLabel()}.`;
      } else if (availability.rent.length === 0) {
        status.textContent = `No rental services are listed for ${this.countryLabel()}.`;
      } else {
        status.textContent = "Watch availability updated.";
      }
    }
    this.hideRetry();
    this.setCountryExpanded(false);
    this.renderCategory("watch-streaming", availability.streaming, "streaming");
    this.renderCategory("watch-rent", availability.rent, "rental");
  }

  private renderCategory(
    id: string,
    providers: WatchAvailability["streaming"],
    category: "streaming" | "rental",
  ): void {
    const container = this.document.getElementById(id);
    if (!container) return;
    replaceContent(container);
    if (providers.length === 0) {
      const empty = this.document.createElement("p");
      empty.className = "watch-availability__empty";
      empty.textContent = `No ${category} services are listed for ${this.countryLabel()}.`;
      container.append(empty);
      return;
    }
    for (const provider of providers) {
      const chip = this.document.createElement("a");
      chip.className = "provider-chip";
      chip.textContent = provider.name;
      chip.href = provider.linkUrl;
      chip.target = "_blank";
      chip.rel = "noopener noreferrer";
      chip.setAttribute("aria-label", `${provider.name} watch provider`);
      container.append(chip);
    }
  }

  private clearProviders(): void {
    const streaming = this.document.getElementById("watch-streaming");
    const rent = this.document.getElementById("watch-rent");
    if (streaming) replaceContent(streaming);
    if (rent) replaceContent(rent);
  }

  private showRetry(): void {
    const retry = this.document.getElementById("watch-retry") as HTMLButtonElement | null;
    if (retry) retry.hidden = false;
  }

  private hideRetry(): void {
    const retry = this.document.getElementById("watch-retry") as HTMLButtonElement | null;
    if (retry) retry.hidden = true;
  }

  private countryLabel(): string {
    const found = this.regions.find((region) => region.code === this.country);
    const name = found?.name
      ?? (this.country === "ES" ? "Spain"
        : this.country === "RU" ? "Russia"
          : "Colombia");
    return `${name} (${this.country})`;
  }

  private setCountryExpanded(expanded: boolean): void {
    const control = this.document.getElementById("country-control");
    control?.setAttribute("aria-expanded", expanded ? "true" : "false");
  }
}
