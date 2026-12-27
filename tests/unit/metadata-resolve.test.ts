import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createResolver, MAX_REQUESTS_PER_MOVIE } from "../../src/lib/metadata/resolve";

const FIND_HIT = {
  movie_results: [{ id: 949, title: "Heat", release_date: "1995-12-15", poster_path: "/h.jpg", vote_average: 8.3, vote_count: 10 }],
};
const SUGGESTION = { d: [{ id: "tt0113277", l: "Heat", y: 1995, i: { imageUrl: "https://img/heat.jpg" } }] };

type Reply = Response | Error | "hang";
const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });
const status = (code: number, headers: Record<string, string> = {}) => new Response("", { status: code, headers });

/** A fetch double: replies are chosen per request by `route`; every call is recorded. */
function fakeFetch(route: (url: URL, n: number) => Reply) {
  const calls: Array<{ url: URL; at: number; init?: RequestInit }> = [];
  const impl = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, at: Date.now(), init });
    const reply = route(url, calls.length);
    if (reply === "hang") {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    }
    return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
  });
  return { impl: impl as unknown as typeof fetch, calls };
}
const isTmdb = (u: URL) => u.hostname === "api.themoviedb.org";
const isTransport = (u: URL) => u.hostname === "proxy.cors.dev";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("resolution chain", () => {
  it("Oversized metadata body is rejected and bounded fallback remains available", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((u) =>
      isTmdb(u)
        ? json(FIND_HIT, { headers: { "content-length": "524289" } })
        : json(SUGGESTION),
    );
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const details = await resolver.resolve("tt0113277");

    // Assert
    expect(details).toMatchObject({ source: "imdb", title: "Heat" });
    expect(calls.map((c) => c.url.hostname)).toEqual(["api.themoviedb.org", "proxy.cors.dev"]);
  });

  it("TMDB match hydrates the card in one request and TMDB remains the direct first source: no IMDb request is made", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json(FIND_HIT));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const details = await resolver.resolve("tt0113277");

    // Assert
    expect(details).toMatchObject({ source: "tmdb", title: "Heat", tmdbId: 949, rating: 8.3 });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url.searchParams.get("api_key")).toBe("K");
  });

  it("IMDb uses the allowlisted CORS transport only after TMDB fails", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((u) => (isTmdb(u) ? json({ movie_results: [], tv_results: [] }) : json(SUGGESTION)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const details = await resolver.resolve("tt0113277");

    // Assert
    expect(details).toMatchObject({ source: "imdb", title: "Heat", year: 1995 });
    expect(details).not.toHaveProperty("rating");
    expect(calls.map((c) => c.url.hostname)).toEqual(["api.themoviedb.org", "proxy.cors.dev"]);
    expect(calls[1]!.url.toString()).toBe("https://proxy.cors.dev/https://v3.sg.media-imdb.com/suggestion/x/tt0113277.json");
    expect(calls[1]!.init).toMatchObject({ credentials: "omit" });
    expect(calls[1]!.init?.headers).toBeUndefined();
    expect(calls[1]!.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("Blank key uses IMDb transport only, Keyless build uses the readable fallback, and Credential is never forwarded to the fallback: no TMDB request", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json(SUGGESTION));
    const resolver = createResolver({ fetch: impl, tmdbKey: "" });

    // Act
    const details = await resolver.resolve("tt0113277");

    // Assert
    expect(resolver.tmdbEnabled).toBe(false);
    expect(details.source).toBe("imdb");
    expect(calls.every((c) => isTransport(c.url))).toBe(true);
    expect(calls.every((c) => c.init?.credentials === "omit")).toBe(true);
    expect(calls.every((c) => c.url.hostname !== "v3.sg.media-imdb.com")).toBe(true);
  });

  it("Bounded retries end in placeholders: when every attempt fails the resolution rejects and the card keeps its placeholders", async () => {
    // Arrange
    const { impl } = fakeFetch(() => status(500));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const outcome = resolver.resolve("tt0113277").then(
      () => "resolved",
      (e: Error) => e.message,
    );
    await vi.advanceTimersByTimeAsync(60_000);

    // Assert
    expect(await outcome).toContain("500");
  });

  it("treats a network error as a TMDB failure and moves on without retrying", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((u) => (isTmdb(u) ? new TypeError("network down") : json(SUGGESTION)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const details = await resolver.resolve("tt0113277");

    // Assert
    expect(details.source).toBe("imdb");
    expect(calls.filter((c) => isTmdb(c.url))).toHaveLength(1);
  });

  it("resolves TMDB only for enrichment and fails on a miss without touching IMDb", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json({ movie_results: [], tv_results: [] }));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const outcome = await resolver.resolveTmdb("tt0113277").then(
      () => "hit",
      () => "miss",
    );

    // Assert
    expect(outcome).toBe("miss");
    expect(calls.every((c) => isTmdb(c.url))).toBe(true);
  });

  it("refuses TMDB-only resolution when the build is keyless", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json(FIND_HIT));
    const resolver = createResolver({ fetch: impl, tmdbKey: "" });

    // Act
    const outcome = await resolver.resolveTmdb("tt0113277").then(
      () => "hit",
      () => "miss",
    );

    // Assert
    expect(outcome).toBe("miss");
    expect(calls).toHaveLength(0);
  });
});

describe("rate limits and timeouts", () => {
  it("Retry-After delays the retry by at least the stated seconds", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((_, n) => (n === 1 ? status(429, { "Retry-After": "3" }) : json(FIND_HIT)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K", random: () => 0 });

    // Act
    const pending = resolver.resolve("tt0113277");
    await vi.advanceTimersByTimeAsync(2999);
    const beforeDelay = calls.length;
    await vi.advanceTimersByTimeAsync(1);
    const details = await pending;

    // Assert
    expect(beforeDelay).toBe(1);
    expect(calls.map((c) => c.at)).toEqual([0, 3000]);
    expect(details.source).toBe("tmdb");
  });

  it("caps an oversized Retry-After at 15 seconds", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((_, n) => (n === 1 ? status(429, { "Retry-After": "600" }) : json(FIND_HIT)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K", random: () => 0 });

    // Act
    const pending = resolver.resolve("tt0113277");
    await vi.advanceTimersByTimeAsync(15_000);
    await pending;

    // Assert
    expect(calls.map((c) => c.at)).toEqual([0, 15_000]);
  });

  it("honors a Retry-After HTTP date", async () => {
    // Arrange
    const when = new Date(4000).toUTCString();
    const { impl, calls } = fakeFetch((_, n) => (n === 1 ? status(429, { "Retry-After": when }) : json(FIND_HIT)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K", random: () => 0 });

    // Act
    const pending = resolver.resolve("tt0113277");
    await vi.advanceTimersByTimeAsync(4000);
    await pending;

    // Assert
    expect(calls[1]!.at).toBeGreaterThanOrEqual(3000);
    expect(calls[1]!.at).toBeLessThanOrEqual(4000);
  });

  it("Missing Retry-After falls back to backoff: bounded, exponential, with jitter", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((_, n) => (n === 1 ? status(429) : json(FIND_HIT)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K", random: () => 0.5 });

    // Act
    const pending = resolver.resolve("tt0113277");
    await vi.advanceTimersByTimeAsync(1750);
    await pending;

    // Assert
    expect(calls.map((c) => c.at)).toEqual([0, 1750]);
  });

  it("non-429 errors are not retried", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((u) => (isTmdb(u) ? status(503) : json(SUGGESTION)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const details = await resolver.resolve("tt0113277");

    // Assert
    expect(calls.filter((c) => isTmdb(c.url))).toHaveLength(1);
    expect(details.source).toBe("imdb");
  });

  it("aborts a request after 10 seconds and treats it as a failure", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((u) => (isTmdb(u) ? "hang" : json(SUGGESTION)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const pending = resolver.resolve("tt0113277");
    await vi.advanceTimersByTimeAsync(9999);
    const stillOnlyTmdb = calls.length;
    await vi.advanceTimersByTimeAsync(1);
    const details = await pending;

    // Assert
    expect(stillOnlyTmdb).toBe(1);
    expect(details.source).toBe("imdb");
    expect(calls[1]!.at).toBe(10_000);
  });

  it("Retry amplification is bounded: never more than 4 requests per movie", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => status(429));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K", random: () => 1 });

    // Act
    const outcome = resolver.resolve("tt0113277").then(
      () => "resolved",
      () => "rejected",
    );
    await vi.advanceTimersByTimeAsync(120_000);

    // Assert
    expect(await outcome).toBe("rejected");
    expect(MAX_REQUESTS_PER_MOVIE).toBe(4);
    expect(calls).toHaveLength(4);
    expect(calls.filter((c) => isTmdb(c.url))).toHaveLength(2);
    expect(calls.filter((c) => isTransport(c.url))).toHaveLength(2);
  });

  it("No proxy is ever contacted for TMDB success or failure: approved hosts only", async () => {
    // Arrange
    const allowed = new Set(["api.themoviedb.org", "proxy.cors.dev"]);
    const ok = fakeFetch(() => json(FIND_HIT));
    const bad = fakeFetch(() => status(500));

    // Act
    await createResolver({ fetch: ok.impl, tmdbKey: "K" }).resolve("tt0113277");
    const failing = createResolver({ fetch: bad.impl, tmdbKey: "K" }).resolve("tt0113277").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(60_000);
    await failing;
    const hosts = [...ok.calls, ...bad.calls].map((c) => c.url.hostname);

    // Assert
    expect(hosts.length).toBeGreaterThan(0);
    expect(hosts.every((h) => allowed.has(h))).toBe(true);
  });
});

describe("details page requests", () => {
  it("fetches TMDB details for a resolved id with credits and videos", async () => {
    // Arrange
    const payload = { id: 949, title: "Heat", release_date: "1995-12-15", overview: "o", genres: [{ name: "Crime" }] };
    const { impl, calls } = fakeFetch(() => json(payload));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const details = await resolver.fetchTmdbDetails("movie", 949);

    // Assert
    expect(details).toMatchObject({ title: "Heat", genres: ["Crime"] });
    expect(calls[0]!.url.pathname).toBe("/3/movie/949");
    expect(calls[0]!.url.searchParams.get("append_to_response")).toBe("credits,videos");
  });

  it("fetches IMDb through the CORS transport", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json(SUGGESTION));
    const resolver = createResolver({ fetch: impl, tmdbKey: "" });

    // Act
    const details = await resolver.fetchImdb("tt0113277");

    // Assert
    expect(details.title).toBe("Heat");
    expect(calls[0]!.url.hostname).toBe("proxy.cors.dev");
    expect(calls[0]!.url.pathname).toBe("/https://v3.sg.media-imdb.com/suggestion/x/tt0113277.json");
    expect(calls[0]!.init?.credentials).toBe("omit");
  });

  it("rejects TMDB details when the response is unusable", async () => {
    // Arrange
    const { impl } = fakeFetch(() => json({ nothing: true }));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const outcome = await resolver.fetchTmdbDetails("movie", 1).then(
      () => "ok",
      () => "failed",
    );

    // Assert
    expect(outcome).toBe("failed");
  });
});

describe("TMDB reference resolution", () => {
  const EXTERNAL = { id: 278, imdb_id: "tt0111161" };

  it("resolves a reference to its IMDb id with one request", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json(EXTERNAL));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const id = await resolver.resolveImdbId("movie", 278);

    // Assert
    expect(id).toBe("tt0111161");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url.pathname).toBe("/3/movie/278/external_ids");
    expect(calls[0]!.url.searchParams.get("api_key")).toBe("K");
  });

  it("resolves to null when TMDB holds no IMDb id", async () => {
    // Arrange
    const { impl } = fakeFetch(() => json({ id: 1, imdb_id: null }));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const id = await resolver.resolveImdbId("tv", 1);

    // Assert
    expect(id).toBeNull();
  });

  it("retries a 429 once and honors the Retry-After hint", async () => {
    // Arrange
    const { impl, calls } = fakeFetch((_, n) => (n === 1 ? status(429, { "Retry-After": "2" }) : json(EXTERNAL)));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const pending = resolver.resolveImdbId("movie", 278);
    await vi.advanceTimersByTimeAsync(2000);
    const id = await pending;

    // Assert
    expect(id).toBe("tt0111161");
    expect(calls.map((c) => c.at)).toEqual([0, 2000]);
  });

  it("rejects on an error status without retrying it", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => status(404));
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const outcome = await resolver.resolveImdbId("movie", 1).then(
      () => "resolved",
      () => "rejected",
    );

    // Assert
    expect(outcome).toBe("rejected");
    expect(calls).toHaveLength(1);
  });

  it("aborts after 10 seconds and rejects", async () => {
    // Arrange
    const { impl } = fakeFetch(() => "hang");
    const resolver = createResolver({ fetch: impl, tmdbKey: "K" });

    // Act
    const outcome = resolver.resolveImdbId("movie", 278).then(
      () => "resolved",
      () => "rejected",
    );
    await vi.advanceTimersByTimeAsync(10_000);

    // Assert
    expect(await outcome).toBe("rejected");
  });

  it("issues no request when the build is keyless", async () => {
    // Arrange
    const { impl, calls } = fakeFetch(() => json(EXTERNAL));
    const resolver = createResolver({ fetch: impl, tmdbKey: "" });

    // Act
    const outcome = await resolver.resolveImdbId("movie", 278).then(
      () => "resolved",
      () => "rejected",
    );

    // Assert
    expect(outcome).toBe("rejected");
    expect(calls).toHaveLength(0);
  });
});
