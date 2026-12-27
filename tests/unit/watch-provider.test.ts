import { describe, expect, it, vi } from "vitest";
import {
  WatchProviderService,
  normalizeWatchProviders,
  watchProvidersUrl,
} from "../../src/lib/watch-provider";

describe("watch provider normalization", () => {
  it("Streaming/Rent categorization: splits flatrate and rent with deduplication", () => {
    // Arrange
    const payload = {
      results: {
        BR: {
          link: "https://www.themoviedb.org/movie/949/watch",
          flatrate: [
            { provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.jpg" },
            { provider_id: 8, provider_name: "Netflix", logo_path: "/ignored.jpg" },
          ],
          rent: [
            { provider_id: 2, provider_name: "Apple TV", logo_path: "/apple.jpg" },
          ],
          buy: [{ provider_id: 3, provider_name: "Amazon Video" }],
        },
      },
    };

    // Act
    const availability = normalizeWatchProviders(payload, "BR");

    // Assert
    expect(availability.streaming.map((provider) => provider.name)).toEqual(["Netflix"]);
    expect(availability.rent.map((provider) => provider.name)).toEqual(["Apple TV"]);
    expect(availability.streaming[0]).not.toHaveProperty("logoPath");
  });

  it("12-per-category caps: returns at most twelve unique providers per category", () => {
    // Arrange
    const payload = {
      results: {
        US: {
          flatrate: Array.from({ length: 20 }, (_, index) => ({
            provider_id: index,
            provider_name: `Streaming ${index}`,
          })),
          rent: Array.from({ length: 20 }, (_, index) => ({
            provider_id: index + 100,
            provider_name: `Rent ${index}`,
          })),
        },
      },
    };

    // Act
    const availability = normalizeWatchProviders(payload, "US");

    // Assert
    expect(availability.streaming).toHaveLength(12);
    expect(availability.rent).toHaveLength(12);
  });

  it("Missing values: omits invalid entries and unknown categories", () => {
    // Arrange
    const payload = {
      results: {
        CO: {
          flatrate: [null, {}, { provider_id: "bad", provider_name: "Invalid" }, { provider_id: 1, provider_name: "" }],
          rent: [{ provider_id: 2, provider_name: "   " }],
          free: [{ provider_id: 3, provider_name: "Free" }],
          ads: [{ provider_id: 4, provider_name: "Ads" }],
          buy: [{ provider_id: 5, provider_name: "Buy" }],
        },
      },
    };

    // Act
    const availability = normalizeWatchProviders(payload, "CO");

    // Assert
    expect(availability.streaming).toEqual([]);
    expect(availability.rent).toEqual([]);
  });

  it("No provider state: returns explicit empty state without invented providers", () => {
    // Arrange
    const payload = { results: { JP: { flatrate: [], rent: [] } } };

    // Act
    const availability = normalizeWatchProviders(payload, "JP");

    // Assert
    expect(availability).toEqual({ streaming: [], rent: [], linkUrl: null });
  });

  it("Country switches use independent CO, MX, ES, RU, and AR provider payloads", () => {
    // Arrange
    const payload = {
      results: {
        CO: { flatrate: [{ provider_id: 1, provider_name: "Colombia Stream" }] },
        MX: { flatrate: [{ provider_id: 2, provider_name: "Mexico Stream" }] },
        ES: { flatrate: [{ provider_id: 3, provider_name: "Spain Stream" }] },
        RU: { flatrate: [{ provider_id: 4, provider_name: "Russia Stream" }] },
        AR: { flatrate: [{ provider_id: 5, provider_name: "Argentina Stream" }] },
      },
    };

    // Act
    const names = ["CO", "MX", "ES", "RU", "AR"].map((country) =>
      normalizeWatchProviders(payload, country).streaming[0]?.name,
    );

    // Assert
    expect(names).toEqual([
      "Colombia Stream",
      "Mexico Stream",
      "Spain Stream",
      "Russia Stream",
      "Argentina Stream",
    ]);
  });
});

describe("WatchProviderService", () => {
  it("Keyless behavior: selected-title fetch is skipped without a TMDB key", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>();
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "" });

    // Act
    const availability = await service.load("movie", 949, "CO");

    // Assert
    expect(availability).toEqual({ streaming: [], rent: [], linkUrl: null });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("Provider requests use the selected title and country: builds the allowlisted endpoint", () => {
    // Arrange
    const key = "ab".repeat(16);

    // Act
    const url = watchProvidersUrl("movie", 949, key);

    // Assert
    expect(url).toBe(`https://api.themoviedb.org/3/movie/949/watch/providers?api_key=${key}`);
  });

  it("Country changes reuse one bounded title snapshot", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({
        results: {
          ES: { flatrate: [{ provider_id: 8, provider_name: "Netflix" }], rent: [] },
          RU: { flatrate: [], rent: [{ provider_id: 2, provider_name: "Apple TV" }] },
        },
      }), { status: 200 }),
    );
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    const spain = await service.load("movie", 949, "ES");
    const russia = await service.load("movie", 949, "RU");
    const spainAgain = await service.load("movie", 949, "ES");

    // Assert
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(spain.streaming.map((provider) => provider.name)).toEqual(["Netflix"]);
    expect(russia.rent.map((provider) => provider.name)).toEqual(["Apple TV"]);
    expect(spainAgain.streaming.map((provider) => provider.name)).toEqual(["Netflix"]);
  });

  it("Stale country requests: ignores a canceled prior country request", async () => {
    // Arrange
    let resolveOld!: (response: Response) => void;
    const fetchImpl = vi.fn<typeof fetch>()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        results: {
          AR: { flatrate: [{ provider_id: 1, provider_name: "Netflix" }], rent: [] },
        },
      }), { status: 200 }));
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    const oldRequest = service.load("movie", 949, "BR");
    const newRequest = service.load("movie", 949, "AR");
    resolveOld(new Response(JSON.stringify({
      results: {
        BR: { flatrate: [{ provider_id: 2, provider_name: "Old provider" }], rent: [] },
      },
    }), { status: 200 }));
    const [old, fresh] = await Promise.all([oldRequest.catch(() => null), newRequest]);

    // Assert
    expect(old).toBeNull();
    expect(fresh.streaming.map((provider) => provider.name)).toEqual(["Netflix"]);
  });

  it("A movie changes while Details is loading: ignores the prior movie response", async () => {
    // Arrange
    let resolveOld!: (response: Response) => void;
    const fetchImpl = vi.fn<typeof fetch>()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        results: {
          CO: { flatrate: [{ provider_id: 2, provider_name: "New provider" }], rent: [] },
        },
      }), { status: 200 }));
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    const oldRequest = service.load("movie", 949, "CO");
    const newRequest = service.load("movie", 1396, "CO");
    resolveOld(new Response(JSON.stringify({
      results: {
        CO: { flatrate: [{ provider_id: 1, provider_name: "Old provider" }], rent: [] },
      },
    }), { status: 200 }));
    const [old, fresh] = await Promise.all([oldRequest.catch(() => null), newRequest]);

    // Assert
    expect(old).toBeNull();
    expect(fresh.streaming.map((provider) => provider.name)).toEqual(["New provider"]);
  });

  it("Oversized JSON: rejects provider bodies above the TMDB response ceiling", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("x".repeat(524_289), { status: 200 }),
    );
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    const result = await service.load("movie", 949, "CO").then(
      () => "accepted",
      (error: unknown) => error,
    );

    // Assert
    expect(result).not.toBe("accepted");
  });

  it("Selected-title-only fetching: one load issues one request for the selected title", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ results: { CO: { flatrate: [], rent: [] } } }), { status: 200 }),
    );
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    await service.load("movie", 949, "CO");

    // Assert
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toContain("/3/movie/949/watch/providers");
  });

  it("Provider request fails: Retry performs one bounded replacement request", async () => {
    // Arrange
    const fetchImpl = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        results: { CO: { flatrate: [{ provider_id: 1, provider_name: "Netflix" }], rent: [] } },
      }), { status: 200 }));
    const service = new WatchProviderService({ fetch: fetchImpl, tmdbKey: "ab".repeat(16) });

    // Act
    const availability = await service.load("movie", 949, "CO");

    // Assert
    expect(availability.streaming.map((provider) => provider.name)).toEqual(["Netflix"]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
