import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { WatchRegionService, watchRegionsUrl } from "../../src/lib/watch-region";
import { WatchProviderService, watchProvidersUrl } from "../../src/lib/watch-provider";

describe("watch network allowlist", () => {
  it("IP location is unavailable: no IP/geolocation host or geolocation API is used", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>();

    // Act
    const regions = new WatchRegionService({ fetch: fetchImpl, tmdbKey: "" });
    const providers = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "" });
    await regions.load();
    await providers.load("movie", 949, "CO");

    // Assert
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("Country and provider endpoints use only the TMDB allowlist", () => {
    // Arrange
    const key = "ab".repeat(16);

    // Act
    const urls = [
      watchRegionsUrl(key),
      watchProvidersUrl("movie", 949, key),
      watchProvidersUrl("tv", 1396, key),
    ];
    const hosts = urls.map((url) => new URL(url).hostname);
    const paths = urls.map((url) => new URL(url).pathname);

    // Assert
    expect(hosts).toEqual([
      "api.themoviedb.org",
      "api.themoviedb.org",
      "api.themoviedb.org",
    ]);
    expect(paths).toEqual([
      "/3/watch/providers/regions",
      "/3/movie/949/watch/providers",
      "/3/tv/1396/watch/providers",
    ]);
  });
});

describe("watch static deployment guards", () => {
  it("Attribution assets exist locally and record official source URLs", () => {
    // Arrange
    const directory = join(process.cwd(), "public/attribution");
    const files = ["tmdb.svg", "justwatch.svg", "SOURCES.md"];

    // Act
    const present = files.map((file) => existsSync(join(directory, file)));
    const sources = existsSync(join(directory, "SOURCES.md"))
      ? readFileSync(join(directory, "SOURCES.md"), "utf8")
      : "";

    // Assert
    expect(present).toEqual([true, true, true]);
    expect(sources).toContain("https://www.themoviedb.org/about/logos-attribution");
    expect(sources).toContain("https://www.justwatch.com/");
  });

  it("Provider logo paths are never rendered as provider images", () => {
    // Arrange
    const controller = readFileSync(join(process.cwd(), "src/scripts/watch-panel-controller.ts"), "utf8");
    const component = readFileSync(join(process.cwd(), "src/components/WatchAvailability.astro"), "utf8");
    const provider = readFileSync(join(process.cwd(), "src/lib/watch-provider.ts"), "utf8");

    // Act
    const contract = {
      controllerUsesLogoPath: controller.includes("logo_path"),
      controllerCreatesImage: controller.includes('createElement("img")'),
      componentHasProviderImage: /provider-chip[\s\S]{0,400}<img/u.test(component),
      providerResultKeepsLogo: provider.includes("logoPath"),
    };

    // Assert
    expect(contract).toEqual({
      controllerUsesLogoPath: false,
      controllerCreatesImage: false,
      componentHasProviderImage: false,
      providerResultKeepsLogo: false,
    });
  });

  it("Only the Watch panel controller owns country-control click handling", () => {
    // Arrange
    const board = readFileSync(join(process.cwd(), "src/scripts/board-page.ts"), "utf8");
    const details = readFileSync(join(process.cwd(), "src/scripts/details-panel-controller.ts"), "utf8");
    const watch = readFileSync(join(process.cwd(), "src/scripts/watch-panel-controller.ts"), "utf8");

    // Act
    const ownership = {
      board: /\bcountry-control\b[\s\S]{0,160}\baddEventListener\(["']click["']/u.test(board),
      details: /\bcountry-control\b[\s\S]{0,160}\baddEventListener\(["']click["']/u.test(details),
      watch: /\bcountry-control\b[\s\S]{0,160}\baddEventListener\(["']click["']/u.test(watch),
    };

    // Assert
    expect(ownership).toEqual({ board: false, details: false, watch: true });
  });

  it("Static hosting remains backend-free: the side panel is in board markup and provider data has disclosure", () => {
    // Arrange
    const boardShell = readFileSync(join(process.cwd(), "src/components/BoardShell.astro"), "utf8");
    const detailsPanel = readFileSync(join(process.cwd(), "src/components/DetailsPanel.astro"), "utf8");
    const watch = readFileSync(join(process.cwd(), "src/components/WatchAvailability.astro"), "utf8");
    const storage = readFileSync(join(process.cwd(), "src/lib/storage.ts"), "utf8");

    // Act
    const found = {
      panel: boardShell.includes("DetailsPanel"),
      tabs: detailsPanel.includes("details-tab-watch") &&
        detailsPanel.includes("details-tab-about") &&
        !detailsPanel.includes("details-tab-links"),
      disclosure: watch.includes("Data from ") &&
        watch.includes("TMDB") &&
        watch.includes("JustWatch"),
      persistence: storage.includes('watchRegion: "watchRegion.v1"'),
    };

    // Assert
    expect(found).toEqual({ panel: true, tabs: true, disclosure: true, persistence: true });
  });

  it("Country control exposes a full accessible name without a separate visible label", () => {
    // Arrange
    const watch = readFileSync(join(process.cwd(), "src/components/WatchAvailability.astro"), "utf8");
    const selector = readFileSync(join(process.cwd(), "src/scripts/country-selector-controller.ts"), "utf8");
    const controller = readFileSync(join(process.cwd(), "src/scripts/watch-panel-controller.ts"), "utf8");

    // Act
    const fallback = watch.includes("Colombia (CO)") &&
      watch.includes('aria-label="Country: Colombia (CO)"');
    const visibleLabel = /class="watch-availability__label"/u.test(watch);
    const nameSlot = watch.includes("watch-availability__country-name");
    const codeSlot = watch.includes("watch-availability__country-code");
    const chevron = watch.includes("watch-availability__country-chevron");
    const accessibleName = controller.includes('`Country: ${label}`');
    const options = selector.includes('${region.name} (${region.code})');
    const isoOnlyInitialLabel = /<button[^>]*id="country-control"[^>]*>CO<\/button>/u.test(watch);

    // Assert
    expect({
      fallback,
      visibleLabel,
      nameSlot,
      codeSlot,
      chevron,
      accessibleName,
      options,
      isoOnlyInitialLabel,
    }).toEqual({
      fallback: true,
      visibleLabel: false,
      nameSlot: true,
      codeSlot: true,
      chevron: true,
      accessibleName: true,
      options: true,
      isoOnlyInitialLabel: false,
    });
  });

  it("Provider network policy: title snapshots, stale invalidation, and bounded cache are documented", () => {
    // Arrange
    const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
    const design = readFileSync(join(process.cwd(), "DESIGN.md"), "utf8");
    const provider = readFileSync(join(process.cwd(), "src/lib/watch-provider.ts"), "utf8");

    // Act
    const documented = readme.includes("title-level TMDB snapshot") &&
      readme.includes("cancel or invalidate older title/country generations");
    const designed = design.includes("title-level normalized snapshot") &&
      design.includes("stale-response guard");
    const implemented = provider.includes("snapshotCache") &&
      provider.includes("coordinator.cancel(titleKey)") &&
      provider.includes("MAX_REQUEST_CACHE_ENTRIES");

    // Assert
    expect(documented).toBe(true);
    expect(designed).toBe(true);
    expect(implemented).toBe(true);
  });

  it("Compatibility route: the movie route is redirect-only and Watch stays in the board panel", () => {
    // Arrange
    const page = readFileSync(join(process.cwd(), "src/pages/movie/index.astro"), "utf8");

    // Act
    const found = {
      redirect: page.includes("window.location.replace"),
      noWatch: !page.includes("WatchAvailability"),
      noDetails: !page.includes("DetailsTmdb") && !page.includes("DetailsImdb"),
    };

    // Assert
    expect(found).toEqual({ redirect: true, noWatch: true, noDetails: true });
  });
});
