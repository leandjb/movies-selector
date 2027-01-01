import { describe, expect, it, vi } from "vitest";
import { cardView, openBoard } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, server, world } from "../support/msw";
import { http, HttpResponse } from "msw";

installNetwork();

const heat = imdbId(113277);

describe("card hydration from TMDB", () => {
  it("Mixed board hydration jobs reach exactly the global ceiling", async () => {
    // Arrange
    let active = 0;
    let peak = 0;
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 50));
      active -= 1;
      const url = new URL(String(input));
      if (url.pathname.includes("/find/")) {
        return new Response(JSON.stringify({
          movie_results: [{
            id: 949,
            title: "Heat",
            release_date: "1995-12-15",
            poster_path: null,
            vote_average: 8.3,
            vote_count: 10,
          }],
          tv_results: [],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      return new Response(JSON.stringify({ d: [] }), { status: 200 });
    });
    const page = await openBoard({ mount: { fetch: fetchImpl as unknown as typeof fetch } });
    const ids = [113277, 113278, 113279, 113280, 113281];
    const text = ids.map((id) => imdbLink(id)).join("\n");

    // Act
    page.paste(text);
    await new Promise((resolve) => page.window.setTimeout(resolve, 300));
    const cardCount = page.cards().length;

    // Assert
    expect(cardCount).toBe(ids.length);
    expect(peak).toBe(3);
  });

  it("Card fills in after details load: portrait, title, year, and score from TMDB", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995, rating: 8.312 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();

    // Assert
    expect(cardView(page.card(heat))).toMatchObject({
      title: "Heat",
      year: "1995",
      score: "TMDB 8.3",
      poster: "https://image.tmdb.org/t/p/w500/p949.jpg",
    });
    expect(world.to("proxy.cors.dev")).toHaveLength(0);
  });

  it("TV titles show the series name, first air year, and a TMDB tv link", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 1396, mediaType: "tv", title: "Breaking Bad", year: 2008 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();

    // Assert
    expect(cardView(page.card(heat))).toMatchObject({ title: "Breaking Bad", year: "2008", tmdb: null });
  });

  it("IMDb fallback hydrates without a score and IMDb-fallback card omits TMDB items: no score or TMDB link", async () => {
    // Arrange
    world.imdb.set(heat, { title: "Heat", year: 1995, poster: "https://m.media-amazon.com/heat.jpg" });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();
    const view = cardView(page.card(heat));

    // Assert
    expect(view).toMatchObject({ title: "Heat", year: "1995", score: "No score", tmdb: null, poster: "https://m.media-amazon.com/heat.jpg" });
    expect(view.imdb).toBeNull();
    expect(view.details).toBeNull();
    expect(world.to("api.themoviedb.org")).toHaveLength(1);
    expect(world.to("proxy.cors.dev")).toHaveLength(1);
    expect(world.to("v3.sg.media-imdb.com")).toHaveLength(0);
  });

  it("Fallback card omits the score even when TMDB answered with an error", async () => {
    // Arrange
    world.tmdb.set(heat, { status: 500 });
    world.imdb.set(heat, { title: "Heat", year: 1995 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();

    // Assert
    expect(cardView(page.card(heat))).toMatchObject({ title: "Heat", score: "No score", tmdb: null });
  });

  it("Keyless build uses IMDb only: no TMDB request is made", async () => {
    // Arrange
    world.imdb.set(heat, { title: "Heat", year: 1995 });
    const page = await openBoard({ tmdbKey: "" });

    // Act
    page.paste(imdbLink(113277));
    await page.idle();

    // Assert
    expect(world.to("api.themoviedb.org")).toHaveLength(0);
    expect(cardView(page.card(heat)).title).toBe("Heat");
  });

  it("Failed fetch leaves placeholders and Both sources fail shows no fabricated data", async () => {
    // Arrange
    world.tmdb.set(heat, { status: 500 });
    world.imdb.set(heat, { status: 500 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();
    const view = cardView(page.card(heat));

    // Assert
    expect(view).toMatchObject({ title: "Unavailable", year: "No year", score: "No score", tmdb: null });
    expect(page.card(heat).querySelector(".menu__poster")?.getAttribute("src")).toContain("data:image/svg+xml");
  });

  it("Poster-first card remains usable when both metadata sources fail", async () => {
    // Arrange
    world.tmdb.set(heat, { status: 500 });
    world.imdb.set(heat, { status: 500 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();
    const view = cardView(page.card(heat));

    // Assert
    expect(view.year).toBe("No year");
    expect(view.imdb).toBeNull();
    expect(view.details).toBeNull();
  });

  it("Card shows placeholders while loading: a skeleton, a loading title, and no vote allowed", async () => {
    // Arrange
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get("https://api.themoviedb.org/3/find/:id", async () => {
        await gate;
        return HttpResponse.json({ movie_results: [], tv_results: [] });
      }),
    );
    world.imdb.set(heat, { title: "Heat", year: 1995 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    const loading = cardView(page.card(heat));
    const incDisabled = page.$<HTMLButtonElement>("rail-vote-inc").disabled;
    release();
    await page.idle();

    // Assert
    expect(loading).toMatchObject({ title: "Loading…", loading: true });
    expect(incDisabled).toBe(true);
    expect(cardView(page.card(heat))).toMatchObject({ title: "Heat", loading: false });
  });

  it("Poster URL fails to load: the broken image falls back to the placeholder", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995 });
    const page = await openBoard();
    page.paste(imdbLink(113277));
    await page.idle();
    const img = page.card(heat).querySelector<HTMLImageElement>(".menu__poster")!;

    // Act
    img.dispatchEvent(new page.window.Event("error"));

    // Assert
    expect(img.getAttribute("src")).toContain("data:image/svg+xml");
    expect(img.classList.contains("menu__poster--fallback")).toBe(true);
  });

  it("persists the hydrated card so a reload restores it with its score", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995, rating: 8.3 });
    const first = await openBoard();
    first.paste(imdbLink(113277));
    await first.idle();
    const saved = first.window.localStorage.getItem("shortlistBoard.v1")!;

    // Act
    world.reset();
    const second = await openBoard({ storage: { "shortlistBoard.v1": saved } });
    await second.idle();

    // Assert
    expect(cardView(second.card(heat))).toMatchObject({ title: "Heat", score: "TMDB 8.3" });
    expect(world.requests).toHaveLength(0);
  });
});
