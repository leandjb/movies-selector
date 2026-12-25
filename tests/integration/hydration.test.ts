import { describe, expect, it } from "vitest";
import { cardView, openBoard } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, server, world } from "../support/msw";
import { http, HttpResponse } from "msw";

installNetwork();

const heat = imdbId(113277);

describe("card hydration from TMDB", () => {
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
      score: "TMDB score 8.3",
      poster: "https://image.tmdb.org/t/p/w500/p949.jpg",
    });
    expect(world.to("proxy.cors.dev")).toHaveLength(0);
  });

  it("Hydrated card shows the full badge row: year, score, IMDb, TMDB, and Details links", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();
    const view = cardView(page.card(heat));

    // Assert
    expect(view.imdb).toBe("https://www.imdb.com/title/tt0113277/");
    expect(view.tmdb).toBe("https://www.themoviedb.org/movie/949");
    expect(view.details).toBe("/movies-selector/movie/?id=tt0113277");
    expect(view.score).not.toBeNull();
  });

  it("TV titles show the series name, first air year, and a TMDB tv link", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 1396, mediaType: "tv", title: "Breaking Bad", year: 2008 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();

    // Assert
    expect(cardView(page.card(heat))).toMatchObject({ title: "Breaking Bad", year: "2008", tmdb: "https://www.themoviedb.org/tv/1396" });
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
    expect(view).toMatchObject({ title: "Heat", year: "1995", score: null, tmdb: null, poster: "https://m.media-amazon.com/heat.jpg" });
    expect(view.imdb).toBe("https://www.imdb.com/title/tt0113277/");
    expect(view.details).not.toBeNull();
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
    expect(cardView(page.card(heat))).toMatchObject({ title: "Heat", score: null, tmdb: null });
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
    expect(view).toMatchObject({ title: "Unavailable", year: "—", score: null, tmdb: null });
    expect(page.card(heat).querySelector(".menu__poster")?.getAttribute("src")).toContain("data:image/svg+xml");
  });

  it("Badge row renders even when details fail: IMDb and Details links come from the id", async () => {
    // Arrange
    world.tmdb.set(heat, { status: 500 });
    world.imdb.set(heat, { status: 500 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(113277));
    await page.idle();
    const view = cardView(page.card(heat));

    // Assert
    expect(view.year).toBe("—");
    expect(view.imdb).toBe("https://www.imdb.com/title/tt0113277/");
    expect(view.details).toBe("/movies-selector/movie/?id=tt0113277");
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
    const incDisabled = page.card(heat).querySelector<HTMLButtonElement>(".vote__btn--inc")!.disabled;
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

  it("IMDb link opens safely in a new tab, as does the TMDB link", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995 });
    const page = await openBoard();
    page.paste(imdbLink(113277));
    await page.idle();

    // Act
    const rels = ["imdb", "tmdb"].map((kind) => {
      const a = page.card(heat).querySelector(`.badge--${kind}`)!;
      return [a.getAttribute("target"), a.getAttribute("rel")];
    });

    // Assert
    expect(rels).toEqual([
      ["_blank", "noopener noreferrer"],
      ["_blank", "noopener noreferrer"],
    ]);
  });

  it("TMDB link opens safely in a new tab", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995 });
    const page = await openBoard();
    page.paste(imdbLink(113277));
    await page.idle();

    // Act
    const link = page.card(heat).querySelector(".badge--tmdb")!;

    // Assert
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("Details link stays in the tab: no target attribute", async () => {
    // Arrange
    world.tmdb.set(heat, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995 });
    const page = await openBoard();
    page.paste(imdbLink(113277));
    await page.idle();

    // Act
    const link = page.card(heat).querySelector(".badge--details")!;

    // Assert
    expect(link.hasAttribute("target")).toBe(false);
    expect(link.getAttribute("href")).toBe("/movies-selector/movie/?id=tt0113277");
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
    expect(cardView(second.card(heat))).toMatchObject({ title: "Heat", score: "TMDB score 8.3" });
    expect(world.requests).toHaveLength(0);
  });
});
