import { describe, expect, it, vi } from "vitest";
import { LimitError, limits } from "../../src/lib/limits";
import {
  normalizeTitleSearchQuery,
  normalizeTitleSearchResults,
  titleSearchUrl,
} from "../../src/lib/metadata/tmdb";
import { CancelScope } from "../../src/lib/limits";
import { TmdbTitleSearchService, TitleSearchError } from "../../src/lib/metadata/title-search";

describe("TMDB title search", () => {
  it("constructs a bounded multi-search URL with the key and language", () => {
    // Arrange
    const query = "  Heat   Miami  ";

    // Act
    const normalized = normalizeTitleSearchQuery(query);
    const url = new URL(titleSearchUrl(normalized, "KEY123", "pt-BR"));

    // Assert
    expect(normalized).toBe("Heat Miami");
    expect(url.origin + url.pathname).toBe("https://api.themoviedb.org/3/search/multi");
    expect(url.searchParams.get("api_key")).toBe("KEY123");
    expect(url.searchParams.get("query")).toBe("Heat Miami");
    expect(url.searchParams.get("include_adult")).toBe("false");
    expect(url.searchParams.get("language")).toBe("pt-BR");
  });

  it("Search query is accepted: accepts queries from two through sixty characters; Query is too short; Query exceeds the limit", () => {
    // Arrange
    const shortest = " A ";
    const longest = "x".repeat(limits.MAX_SEARCH_QUERY_CHARS);

    // Act
    const shortestNormalized = normalizeTitleSearchQuery(shortest);
    const longestNormalized = normalizeTitleSearchQuery(longest);
    const excess = () => normalizeTitleSearchQuery("x".repeat(limits.MAX_SEARCH_QUERY_CHARS + 1));

    // Assert
    expect(shortestNormalized).toBe("A");
    expect(longestNormalized).toBe(longest);
    expect(excess).toThrow(LimitError);
  });

  it("Mixed results normalize and Malformed result is omitted: normalizes mixed movie and TV rows", () => {
    // Arrange
    const payload = {
      results: [
        { id: 949, media_type: "movie", title: "Heat", release_date: "1995-12-15", poster_path: "/heat.jpg", vote_average: 8.7, vote_count: 100 },
        { id: 1396, media_type: "tv", name: "Breaking Bad", first_air_date: "2008-01-20", poster_path: null, vote_average: 9.1, vote_count: 200 },
        { id: 0, media_type: "movie", title: "Invalid", release_date: "2020-01-01" },
        { id: 42, media_type: "person", name: "No person results" },
        { id: 43, media_type: "movie", title: "", release_date: "2020-01-01" },
        null,
      ],
    };

    // Act
    const results = normalizeTitleSearchResults(payload);

    // Assert
    expect(results).toEqual([
      { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995, posterUrl: "https://image.tmdb.org/t/p/w500/heat.jpg", rating: 8.7 },
      { tmdbId: 1396, mediaType: "tv", title: "Breaking Bad", year: 2008, posterUrl: null, rating: 9.1 },
    ]);
  });

  it("TMDB returns many matches: stops normalizing after eight valid ranked results", () => {
    // Arrange
    const payload = {
      results: Array.from({ length: 12 }, (_, index) => ({
        id: index + 1,
        media_type: "movie",
        title: `Title ${index + 1}`,
        release_date: `${2000 + index}-01-01`,
        poster_path: null,
        vote_average: 7,
        vote_count: 10,
      })),
    };

    // Act
    const results = normalizeTitleSearchResults(payload);

    // Assert
    expect(results).toHaveLength(limits.MAX_SEARCH_RESULTS);
    expect(results.map((result) => result.tmdbId)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("No matches remain: returns no candidates for an unusable payload", () => {
    // Arrange
    const payloads = [null, "nope", {}, { results: "wrong" }, { results: [null, { id: 1, media_type: "person", name: "Nobody" }] }];

    // Act
    const results = payloads.map((payload) => normalizeTitleSearchResults(payload));

    // Assert
    expect(results).toEqual([[], [], [], [], []]);
  });

  it("normalizes whitespace instead of inventing a fallback title", () => {
    // Arrange
    const raw = "   Heat\tand \n Run  ";

    // Act
    const query = normalizeTitleSearchQuery(raw);
    const tooShort = normalizeTitleSearchQuery("   ");

    // Assert
    expect(query).toBe("Heat and Run");
    expect(tooShort).toBe("");
  });

});

describe("TMDB title search service", () => {
  it("TMDB request fails: times out a hanging search and rejects it explicitly", async () => {
    // Arrange
    const fetchImpl = vi.fn((_url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true });
      }),
    );
    const service = new TmdbTitleSearchService({
      fetch: fetchImpl as unknown as typeof fetch,
      tmdbKey: "KEY123",
      cancelScope: new CancelScope(5),
    });

    // Act
    const outcome = service.search("Heat").then(
      () => "resolved",
      (error: unknown) => error,
    );

    // Assert
    expect(await outcome).toBeInstanceOf(DOMException);
  });

  it("TMDB request fails: rejects an oversized search response", async () => {
    // Arrange
    const fetchImpl = vi.fn(async () => new Response("x", {
      status: 200,
      headers: { "content-length": "524289" },
    }));
    const service = new TmdbTitleSearchService({
      fetch: fetchImpl as unknown as typeof fetch,
      tmdbKey: "KEY123",
    });

    // Act
    const outcome = service.search("Heat").then(
      () => "resolved",
      (error: unknown) => error,
    );

    // Assert
    expect(await outcome).toBeInstanceOf(TitleSearchError);
  });

  it("retries a 429 once and returns normalized results", async () => {
    // Arrange
    let calls = 0;
    const fetchImpl = vi.fn(async () => {
      calls += 1;
      return calls === 1
        ? new Response("", { status: 429, headers: { "Retry-After": "0" } })
        : new Response(JSON.stringify({
          results: [{ id: 949, media_type: "movie", title: "Heat", release_date: "1995-12-15", poster_path: "/heat.jpg", vote_average: 8.7, vote_count: 100 }],
        }), { status: 200 });
    });
    const service = new TmdbTitleSearchService({
      fetch: fetchImpl as unknown as typeof fetch,
      tmdbKey: "KEY123",
      sleep: async () => undefined,
    });

    // Act
    const results = await service.search("Heat");

    // Assert
    expect(calls).toBe(2);
    expect(results).toHaveLength(1);
    expect(results[0]?.title).toBe("Heat");
  });

  it("Build has no TMDB key: reports keyless builds without starting a TMDB request", async () => {
    // Arrange
    const fetchImpl = vi.fn();
    const service = new TmdbTitleSearchService({
      fetch: fetchImpl as unknown as typeof fetch,
      tmdbKey: "",
    });

    // Act
    const outcome = await service.search("Heat").then(
      () => null,
      (error: unknown) => error,
    );

    // Assert
    expect(outcome).toBeInstanceOf(TitleSearchError);
    expect((outcome as TitleSearchError).code).toBe("keyless");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("does not start a duplicate active request for the same query", async () => {
    // Arrange
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ results: [] }), { status: 200 }),
    );
    const service = new TmdbTitleSearchService({
      fetch: fetchImpl as unknown as typeof fetch,
      tmdbKey: "KEY123",
    });

    // Act
    const first = service.search("Heat");
    const second = service.search("Heat");
    await Promise.all([first, second]);

    // Assert
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
