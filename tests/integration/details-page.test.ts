import { describe, expect, it } from "vitest";
import { openDetails } from "../support/details-harness";
import { http, HttpResponse } from "msw";
import { installNetwork, server, world } from "../support/msw";

installNetwork();

const ID = "tt0113277";
const heat = {
  tmdbId: 949,
  mediaType: "movie" as const,
  title: "Heat",
  year: 1995,
  rating: 8.312,
  details: {
    overview: "A group of high-end professional thieves start to feel the heat from the LAPD.",
    genres: ["Action", "Crime", "Drama"],
    runtime: 170,
    cast: Array.from({ length: 14 }, (_, i) => ({ name: `Actor ${i + 1}`, character: `Role ${i + 1}` })),
    trailerKey: "2GfZl4kuVNI",
  },
};
const imdbHeat = { title: "Heat (IMDb)", year: 1995, poster: "https://m.media-amazon.com/heat.jpg" };

describe("details page address", () => {
  it("Valid id loads the page and starts loading details for that id", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);

    // Act
    const page = await openDetails({ id: ID });
    const whileLoading = page.text("tmdb-body");
    await page.idle();

    // Assert
    expect(whileLoading).toContain("Loading");
    expect(page.$("details-error").hidden).toBe(true);
    expect(page.$("details-sections").hidden).toBe(false);
    expect(world.requests.length).toBeGreaterThan(0);
  });

  it("Invalid id is rejected: an error state with a link back to the board and no network request", async () => {
    // Arrange
    const cases: Array<string | null> = [null, "tt12", "abc", "tt0113277x", ""];

    // Act
    const pages = await Promise.all(cases.map((id) => openDetails({ id })));
    await Promise.all(pages.map((p) => p.idle()));

    // Assert
    for (const page of pages) {
      expect(page.$("details-error").hidden).toBe(false);
      expect(page.text("details-error")).toContain("valid IMDb title id");
      expect(page.$("details-sections").hidden).toBe(true);
      expect(page.$<HTMLAnchorElement>("details-back").getAttribute("href")).toBe("/movies-selector/");
    }
    expect(world.requests).toHaveLength(0);
  });
});

describe("details page TMDB address", () => {
  it("Valid TMDB reference loads the page: resolves the IMDb id, then loads both sections", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);

    // Act
    const page = await openDetails({ query: "tmdb=movie-949" });
    await page.idle();

    // Assert
    expect(world.to("api.themoviedb.org").map((u) => u.pathname)[0]).toBe("/3/movie/949/external_ids");
    expect(world.to("api.themoviedb.org").map((u) => u.pathname)).toContain(`/3/find/${ID}`);
    expect(page.$("details-error").hidden).toBe(true);
    expect(page.$("details-sections").hidden).toBe(false);
    expect(page.text(page.$("tmdb-body").querySelector(".details__heading")!)).toBe("Heat (1995)");
    expect(page.text("imdb-body")).toContain("Heat (IMDb)");
  });

  it("a TMDB tv reference resolves through the tv endpoint", async () => {
    // Arrange
    world.tmdb.set("tt0903747", { tmdbId: 1396, mediaType: "tv", title: "Breaking Bad", year: 2008 });
    world.imdb.set("tt0903747", { title: "Breaking Bad", year: 2008 });

    // Act
    const page = await openDetails({ query: "tmdb=tv-1396" });
    await page.idle();

    // Assert
    expect(world.to("api.themoviedb.org").map((u) => u.pathname)[0]).toBe("/3/tv/1396/external_ids");
    expect(page.text(page.$("tmdb-body").querySelector(".details__heading")!)).toBe("Breaking Bad (2008)");
  });

  it("TMDB reference without a key is rejected with an error state, a link back, and no TMDB request", async () => {
    // Arrange
    world.tmdb.set(ID, heat);

    // Act
    const page = await openDetails({ query: "tmdb=movie-949", tmdbKey: "" });
    await page.idle();

    // Assert
    expect(page.$("details-error").hidden).toBe(false);
    expect(page.text("details-error")).toContain("TMDB links need a TMDB key");
    expect(page.$("details-sections").hidden).toBe(true);
    expect(page.$<HTMLAnchorElement>("details-back").getAttribute("href")).toBe("/movies-selector/");
    expect(world.requests).toHaveLength(0);
  });

  it("a malformed TMDB reference is rejected without any request", async () => {
    // Arrange
    const queries = ["tmdb=movie-", "tmdb=person-1", "tmdb=949", "tmdb=movie-1x"];

    // Act
    const pages = await Promise.all(queries.map((query) => openDetails({ query })));
    await Promise.all(pages.map((p) => p.idle()));

    // Assert
    for (const page of pages) {
      expect(page.$("details-error").hidden).toBe(false);
      expect(page.$("details-sections").hidden).toBe(true);
    }
    expect(world.requests).toHaveLength(0);
  });

  it("a TMDB title without an IMDb id, or a failed lookup, shows an error state", async () => {
    // Arrange
    world.externalIds.set("movie-1", null);
    world.externalIds.set("movie-2", { status: 500 });

    // Act
    const none = await openDetails({ query: "tmdb=movie-1" });
    const failed = await openDetails({ query: "tmdb=movie-2" });
    await Promise.all([none.idle(), failed.idle()]);

    // Assert
    expect(none.text("details-error")).toContain("no IMDb id");
    expect(failed.text("details-error")).toContain("Could not resolve");
    expect(none.$("details-sections").hidden).toBe(true);
    expect(failed.$("details-sections").hidden).toBe(true);
  });

  it("the id parameter takes precedence over a TMDB reference", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);

    // Act
    const page = await openDetails({ query: `id=${ID}&tmdb=movie-1` });
    await page.idle();

    // Assert
    expect(world.to("api.themoviedb.org").some((u) => u.pathname.endsWith("/external_ids"))).toBe(false);
    expect(page.text(page.$("tmdb-body").querySelector(".details__heading")!)).toBe("Heat (1995)");
  });

  it("a movie opened by TMDB reference can be added to the board under its IMDb id", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ query: "tmdb=movie-949" });
    await page.idle();

    // Act
    page.click("details-add");
    await page.idle();

    // Assert
    const saved = JSON.parse(page.window.localStorage.getItem("shortlistBoard.v1")!);
    expect(saved).toEqual([expect.objectContaining({ id: ID, status: "ready" })]);
  });
});

describe("TMDB section", () => {
  it("TMDB section renders for a movie with each available field", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);

    // Act
    const page = await openDetails({ id: ID });
    await page.idle();
    const body = page.$("tmdb-body");

    // Assert
    expect(page.text(body.querySelector(".details__heading")!)).toBe("Heat (1995)");
    expect(page.text(body)).toContain("8.3");
    expect(page.text(body)).toContain("2h 50m");
    expect(page.text(body)).toContain("Action, Crime, Drama");
    expect(page.text(body)).toContain("A group of high-end professional thieves");
    expect(body.querySelector<HTMLImageElement>(".details__poster")?.getAttribute("src")).toBe("https://image.tmdb.org/t/p/w500/p949.jpg");
    expect(body.querySelector<HTMLImageElement>(".details__backdrop")?.getAttribute("src")).toBe("https://image.tmdb.org/t/p/w1280/b949.jpg");
    expect([...body.querySelectorAll(".details__cast li")].map((li) => li.textContent)).toHaveLength(10);
    expect(page.text(body.querySelector(".details__cast li")!)).toBe("Actor 1 as Role 1");
    expect(body.querySelector<HTMLAnchorElement>('a[href="https://www.themoviedb.org/movie/949"]')).not.toBeNull();
  });

  it("omits the fields TMDB does not provide", async () => {
    // Arrange
    world.tmdb.set(ID, { tmdbId: 949, mediaType: "movie", title: "Heat", year: 1995, votes: 0, posterPath: null, details: { backdropPath: null } });
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();
    const body = page.$("tmdb-body");

    // Assert
    expect(body.querySelector(".details__backdrop")).toBeNull();
    expect(body.querySelector(".details__poster")).toBeNull();
    expect(body.querySelector(".details__overview")).toBeNull();
    expect(body.querySelector(".details__cast")).toBeNull();
    expect(body.querySelector(".details__score")).toBeNull();
    expect(body.querySelector('a[href*="youtube"]')).toBeNull();
    expect(page.text(body.querySelector(".details__heading")!)).toBe("Heat (1995)");
  });

  it("Trailer link opens safely in a new tab", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();
    const trailer = page.$("tmdb-body").querySelector<HTMLAnchorElement>('a[href^="https://www.youtube.com/watch"]')!;

    // Assert
    expect(trailer.getAttribute("href")).toBe("https://www.youtube.com/watch?v=2GfZl4kuVNI");
    expect(trailer.getAttribute("target")).toBe("_blank");
    expect(trailer.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("shows the series name and episode runtime for a TV title", async () => {
    // Arrange
    world.tmdb.set(ID, { tmdbId: 1396, mediaType: "tv", title: "Breaking Bad", year: 2008, details: { runtime: 47 } });
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();

    // Assert
    expect(page.text(page.$("tmdb-body"))).toContain("Breaking Bad (2008)");
    expect(page.text(page.$("tmdb-body"))).toContain("47m per episode");
    expect(page.$("tmdb-body").querySelector('a[href="https://www.themoviedb.org/tv/1396"]')).not.toBeNull();
  });

  it("TMDB unavailable shows a not-available message while the IMDb section still renders", async () => {
    // Arrange
    world.tmdb.set(ID, { status: 500 });
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();

    // Assert
    expect(page.text("tmdb-body")).toContain("Not available on TMDB");
    expect(page.text("imdb-body")).toContain("Heat (IMDb)");
  });

  it("treats an id TMDB does not know as not available on TMDB", async () => {
    // Arrange
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();

    // Assert
    expect(page.text("tmdb-body")).toContain("Not available on TMDB");
  });

  it("keeps the basic TMDB facts when only the details request fails", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    server.use(http.get("https://api.themoviedb.org/3/movie/:tmdbId", () => new HttpResponse(null, { status: 500 })));
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();

    // Assert
    expect(page.text(page.$("tmdb-body").querySelector(".details__heading")!)).toBe("Heat (1995)");
    expect(page.$("tmdb-body").querySelector(".details__overview")).toBeNull();
  });

  it("makes no TMDB request in a keyless build", async () => {
    // Arrange
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ id: ID, tmdbKey: "" });

    // Act
    await page.idle();

    // Assert
    expect(world.to("api.themoviedb.org")).toHaveLength(0);
    expect(page.text("tmdb-body")).toContain("Not available on TMDB");
    expect(page.text("imdb-body")).toContain("Heat (IMDb)");
  });
});

describe("IMDb section", () => {
  it("IMDb section renders the title, year, poster, and IMDb link", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();
    const body = page.$("imdb-body");

    // Assert
    expect(page.text(body.querySelector(".details__heading")!)).toBe("Heat (IMDb) (1995)");
    expect(body.querySelector<HTMLImageElement>(".details__poster")?.getAttribute("src")).toBe("https://m.media-amazon.com/heat.jpg");
    const link = body.querySelector<HTMLAnchorElement>("a.details__action")!;
    expect([link.getAttribute("href"), link.getAttribute("target"), link.getAttribute("rel")]).toEqual([
      "https://www.imdb.com/title/tt0113277/",
      "_blank",
      "noopener noreferrer",
    ]);
  });

  it("IMDb request fails: placeholder dashes and a working IMDb link", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, { status: 500 });
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();
    const body = page.$("imdb-body");

    // Assert
    expect(page.text(body.querySelector(".details__heading")!)).toBe("— (—)");
    expect(body.querySelector<HTMLAnchorElement>('a[href="https://www.imdb.com/title/tt0113277/"]')).not.toBeNull();
    expect(page.text(body)).toContain("IMDb data is not available");
  });

  it("Both sources fail: both sections show failure states, the IMDb link renders, and nothing is invented", async () => {
    // Arrange
    world.tmdb.set(ID, { status: 500 });
    world.imdb.set(ID, { status: 500 });
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();
    const text = page.text("details-sections");

    // Assert
    expect(text).toContain("Not available on TMDB");
    expect(text).toContain("IMDb data is not available");
    expect(page.$("imdb-body").querySelector('a[href="https://www.imdb.com/title/tt0113277/"]')).not.toBeNull();
    expect(page.$("details-sections").querySelector(".details__poster, .details__overview, .details__score")).toBeNull();
    expect(text).not.toMatch(/\b(19|20)\d\d\b/);
  });
});

describe("board membership", () => {
  const storageWith = (movies: Array<{ id: string }>) => ({
    "shortlistBoard.v1": JSON.stringify(movies.map((m) => ({ title: "x", year: 2000, rating: null, posterUrl: null, status: "ready", ...m }))),
  });
  const ids = (page: { window: { localStorage: Storage } }) => JSON.parse(page.window.localStorage.getItem("shortlistBoard.v1") ?? "[]").map((m: { id: string }) => m.id);

  it("Movie not on the board can be added and the control changes to On your board", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ id: ID });
    await page.idle();
    const add = page.$<HTMLButtonElement>("details-add");
    const before = [page.text(add), add.disabled];

    // Act
    page.click(add);
    await page.idle();

    // Assert
    expect(before).toEqual(["Add to board", false]);
    expect(page.text(add)).toBe("On your board");
    expect(add.disabled).toBe(true);
    const saved = JSON.parse(page.window.localStorage.getItem("shortlistBoard.v1")!);
    expect(saved).toEqual([expect.objectContaining({ id: ID, title: "Heat", status: "ready", source: "tmdb", tmdbId: 949 })]);
  });

  it("shows On your board when the movie is already there", async () => {
    // Arrange
    world.tmdb.set(ID, heat);

    // Act
    const page = await openDetails({ id: ID, storage: storageWith([{ id: ID }]) });
    await page.idle();

    // Assert
    expect(page.text("details-add")).toBe("On your board");
    expect(page.$<HTMLButtonElement>("details-add").disabled).toBe(true);
  });

  it("Full board blocks adding: the control is disabled and explains why", async () => {
    // Arrange
    const nine = Array.from({ length: 9 }, (_, i) => ({ id: `tt000000${i + 1}` }));
    world.tmdb.set(ID, heat);

    // Act
    const page = await openDetails({ id: ID, storage: storageWith(nine) });
    await page.idle();

    // Assert
    expect(page.$<HTMLButtonElement>("details-add").disabled).toBe(true);
    expect(page.text("details-board-note")).toBe("Your board is full (9 / 9).");
    expect(ids(page)).toHaveLength(9);
  });

  it("Back link returns to the board at the site base", async () => {
    // Arrange
    world.tmdb.set(ID, heat);
    const page = await openDetails({ id: ID });

    // Act
    await page.idle();
    const back = page.$<HTMLAnchorElement>("details-back");

    // Assert
    expect(back.getAttribute("href")).toBe("/movies-selector/");
    expect(back.hasAttribute("target")).toBe(false);
  });

  it("an added movie is hydrated from IMDb when TMDB has nothing", async () => {
    // Arrange
    world.imdb.set(ID, imdbHeat);
    const page = await openDetails({ id: ID });
    await page.idle();

    // Act
    page.click("details-add");
    await page.idle();

    // Assert
    expect(JSON.parse(page.window.localStorage.getItem("shortlistBoard.v1")!)).toEqual([
      expect.objectContaining({ id: ID, title: "Heat (IMDb)", status: "ready", source: "imdb", rating: null }),
    ]);
  });

  it("an added movie becomes a failed card when neither source answered, for the board page to retry", async () => {
    // Arrange
    world.tmdb.set(ID, { status: 500 });
    world.imdb.set(ID, { status: 500 });
    const page = await openDetails({ id: ID });
    await page.idle();

    // Act
    page.click("details-add");
    await page.idle();

    // Assert
    expect(JSON.parse(page.window.localStorage.getItem("shortlistBoard.v1")!)).toEqual([expect.objectContaining({ id: ID, status: "error" })]);
  });
});
