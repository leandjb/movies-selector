import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { KEYS } from "../../src/lib/storage";
import {
  WatchRegionService,
  WatchRegionPolicy,
  normalizeWatchRegions,
  watchRegionsUrl,
  type WatchRegion,
} from "../../src/lib/watch-region";
import { MemoryStorage } from "../support/fixtures";

const regions: WatchRegion[] = [
  { code: "CO", name: "Colombia" },
  { code: "AR", name: "Argentina" },
  { code: "BR", name: "Brazil" },
];

describe("WatchRegionPolicy", () => {
  it("Saved country is valid: uses the stored supported region before browser locale", () => {
    // Arrange
    const storage = new MemoryStorage();
    storage.setItem(KEYS.watchRegion, "AR");
    const navigatorLike = { languages: ["pt-BR"], geolocation: undefined };

    // Act
    const policy = new WatchRegionPolicy({ storage, navigator: navigatorLike });
    const selected = policy.resolve(regions);

    // Assert
    expect(selected).toBe("AR");
  });

  it("Fresh browser locale is ignored; Browser locale has no supported region: MX, ES, RU, AR, and unsupported languages do not replace Colombia", () => {
    // Arrange
    const storage = new MemoryStorage();
    const languageLists = [
      ["es-MX", "es-ES", "ru-RU", "es-AR"],
      ["fr-FR", "en-US"],
    ];

    // Act
    const selected = languageLists.map((languages) => {
      const policy = new WatchRegionPolicy({ storage, navigator: { languages } });
      return policy.resolve(regions);
    });

    // Assert
    expect(selected).toEqual(["CO", "CO"]);
  });

  it("Malformed storage: ignores invalid values and resolves normally", () => {
    // Arrange
    const storage = new MemoryStorage();
    storage.setItem(KEYS.watchRegion, "Argentina");
    const navigatorLike = { languages: ["pt-BR", "en-US"] };

    // Act
    const policy = new WatchRegionPolicy({ storage, navigator: navigatorLike });
    const selected = policy.resolve(regions);

    // Assert
    expect(selected).toBe("CO");
  });

  it("IP location is unavailable: never calls geolocation or network APIs", () => {
    // Arrange
    const storage = new MemoryStorage();
    const getGeolocation = vi.fn(() => {
      throw new Error("geolocation must not be accessed");
    });
    const navigatorLike = {
      get languages() {
        return ["es-CO"];
      },
      get geolocation() {
        return getGeolocation();
      },
    };

    // Act
    const policy = new WatchRegionPolicy({ storage, navigator: navigatorLike });
    const selected = policy.resolve(regions);

    // Assert
    expect(selected).toBe("CO");
    expect(getGeolocation).not.toHaveBeenCalled();
  });
});

describe("watch region normalization", () => {
  it("Region list normalizes: duplicate codes and oversized names are bounded", () => {
    // Arrange
    const payload = {
      results: [
        { iso_3166_1: "us", english_name: "United States" },
        { iso_3166_1: "US", english_name: "United States" },
        { iso_3166_1: "GB", english_name: "United Kingdom" },
        { iso_3166_1: "12", english_name: "Invalid" },
        { iso_3166_1: "AR", english_name: "A".repeat(300) },
      ],
    };

    // Act
    const normalized = normalizeWatchRegions(payload);

    // Assert
    expect(normalized).toEqual([
      { code: "AR", name: "A".repeat(80) },
      { code: "GB", name: "United Kingdom" },
      { code: "US", name: "United States" },
    ]);
  });

  it("Region response exceeds the limit: materializes at most 250 entries", () => {
    // Arrange
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const payload = {
      results: Array.from({ length: 300 }, (_, index) => {
        const code = `${alphabet[Math.floor(index / alphabet.length)]}${alphabet[index % alphabet.length]}`;
        return { iso_3166_1: code, english_name: `Country ${index}` };
      }),
    };

    // Act
    const normalized = normalizeWatchRegions(payload);

    // Assert
    expect(normalized.length).toBeLessThanOrEqual(250);
  });

  it("Country list comes from supported TMDB regions: builds the allowlisted endpoint", () => {
    // Arrange
    const key = "ab".repeat(16);

    // Act
    const url = watchRegionsUrl(key);

    // Assert
    expect(url).toBe(`https://api.themoviedb.org/3/watch/providers/regions?api_key=${key}`);
  });
});

describe("WatchRegionService", () => {
  it("Region loading fails: keyless builds make no region request", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>();

    // Act
    const service = new WatchRegionService({ fetch: fetchImpl, tmdbKey: "" });
    const regions = await service.load();

    // Assert
    expect(regions).toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("Region list normalizes: fetches only the TMDB region endpoint and caches once per session", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({
        results: [
          { iso_3166_1: "US", english_name: "United States" },
          { iso_3166_1: "BR", english_name: "Brazil" },
        ],
      }), {
        status: 200,
        headers: { "content-length": "120" },
      }),
    );
    const service = new WatchRegionService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    const first = await service.load();
    const second = await service.load();

    // Assert
    expect(first).toEqual([
      { code: "BR", name: "Brazil" },
      { code: "US", name: "United States" },
    ]);
    expect(second).toEqual(first);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toContain("/3/watch/providers/regions?");
  });
});

describe("watch-region documentation guards", () => {
  it("documents country priority and privacy decision", () => {
    // Arrange
    const product = readFileSync(join(process.cwd(), "PRODUCT.md"), "utf8");

    // Act
    const documented = product.includes("saved ISO region") &&
      product.includes("no browser-locale suggestion") &&
      product.includes("Colombia") &&
      product.includes("IP/geolocation") &&
      product.includes("watchRegion.v1");

    // Assert
    expect(documented).toBe(true);
  });
});

describe("provider source disclosure guards", () => {
  it("Provider source is disclosed: design and attribution mention TMDB, changing availability, and no logos", () => {
    // Arrange
    const design = readFileSync(join(process.cwd(), "DESIGN.md"), "utf8");
    const layout = readFileSync(join(process.cwd(), "src/layouts/BaseLayout.astro"), "utf8");
    const watch = readFileSync(join(process.cwd(), "src/components/WatchAvailability.astro"), "utf8");

    // Act
    const documented = {
      design: design.includes("Country and Provider Chips"),
      attribution: layout.includes("TMDB; IMDb") && layout.includes("TMDB API"),
      watch: watch.includes("Data from ") &&
        watch.includes("TMDB") &&
        watch.includes("JustWatch") &&
        !watch.includes("provided by TMDB"),
    };

    // Assert
    expect(documented).toEqual({ design: true, attribution: true, watch: true });
  });
});
