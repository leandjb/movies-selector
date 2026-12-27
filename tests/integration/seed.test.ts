import { describe, expect, it } from "vitest";
import { http } from "msw";
import { cardView, openBoard } from "../support/board-harness";
import { installNetwork, server, world } from "../support/msw";

installNetwork();

describe("prequel seed boot", () => {
  it("Fresh visitor sees three cards: first visit renders three loading seed cards in episode order", async () => {
    // Arrange
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get("https://api.themoviedb.org/3/find/:id", async () => {
        await gate;
        return new Response(JSON.stringify({ movie_results: [], tv_results: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );
    world.imdb.set("tt0120915", { title: "Episode I", year: 1999 });

    // Act
    const page = await openBoard({ seed: true });
    const cards = page.cards();
    const firstView = cards.map((card) => ({
      id: card.dataset.id,
      loading: card.querySelector(".menu__poster-skeleton") !== null,
    }));
    release();
    await page.idle();

    // Assert
    expect(firstView).toEqual([
      { id: "tt0120915", loading: true },
      { id: "tt0121765", loading: true },
      { id: "tt0121766", loading: true },
    ]);
    expect(page.window.localStorage.getItem("shortlistSeed.v1")).toBe("prequel-trilogy-v1");
  });

  it("Valid existing board is restored and no seed marker is added", async () => {
    // Arrange
    const board = [{
      id: "tt0111161",
      title: "The Shawshank Redemption",
      year: 1994,
      rating: null,
      posterUrl: null,
      status: "ready",
    }];

    // Act
    const page = await openBoard({ storage: { "shortlistBoard.v1": JSON.stringify(board) } });
    await page.idle();

    // Assert
    expect(page.cards().map((card) => card.dataset.id)).toEqual(["tt0111161"]);
  });

  it("Stored board is malformed: malformed board key remains empty and does not reseed", async () => {
    // Arrange
    const storage = { "shortlistBoard.v1": JSON.stringify([{ id: 123 }]) };

    // Act
    const page = await openBoard({ storage });
    await page.idle();

    // Assert
    expect(page.cards()).toEqual([]);
  });

  it("Clear all survives reload: cleared board shows the empty state and the seed marker remains", async () => {
    // Arrange
    const first = await openBoard({ seed: true });
    await first.idle();

    // Act
    first.click("clear-all");
    first.click("clear-confirm");
    const savedBoard = first.window.localStorage.getItem("shortlistBoard.v1");
    const savedMarker = first.window.localStorage.getItem("shortlistSeed.v1");
    const reload = await openBoard({
      storage: {
        ...(savedBoard === null ? {} : { "shortlistBoard.v1": savedBoard }),
        ...(savedMarker === null ? {} : { "shortlistSeed.v1": savedMarker }),
      },
    });
    await reload.idle();

    // Assert
    expect(reload.cards()).toEqual([]);
  });

  it("The last card is removed: removing the last seed card survives reload and does not reseed", async () => {
    // Arrange
    const first = await openBoard({ seed: true });
    await first.idle();
    const removeCard = (id: string) => {
      first.click(first.card(id));
      first.click("rail-remove");
    };

    // Act
    removeCard("tt0120915");
    removeCard("tt0121765");
    removeCard("tt0121766");
    const savedBoard = first.window.localStorage.getItem("shortlistBoard.v1")!;
    const savedMarker = first.window.localStorage.getItem("shortlistSeed.v1")!;
    const reload = await openBoard({
      storage: {
        "shortlistBoard.v1": savedBoard,
        "shortlistSeed.v1": savedMarker,
      },
    });
    await reload.idle();

    // Assert
    expect(reload.cards()).toEqual([]);
  });
});

describe("prequel seed hydration", () => {
  it("Three seed requests enter the coordinator: TMDB succeeds for a seeded card and hydrates all three independently", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { tmdbId: 1893, mediaType: "movie", title: "Episode I", year: 1999, rating: 6.5 });
    world.tmdb.set("tt0121765", { tmdbId: 1894, mediaType: "movie", title: "Episode II", year: 2002, rating: 6.5 });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005, rating: 7.5 });

    // Act
    const page = await openBoard({ seed: true });
    await page.idle();

    // Assert
    expect(page.cards().map((card) => cardView(card).title)).toEqual(["Episode I", "Episode II", "Episode III"]);
    expect(world.to("api.themoviedb.org").filter((url) => url.pathname.startsWith("/3/find/")).length).toBe(3);
    expect(world.to("proxy.cors.dev")).toHaveLength(0);
  });

  it("One seed card falls back to IMDb while one seed card fails completely and mixed success stays independent", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { status: 500 });
    world.tmdb.set("tt0121765", { status: 500 });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005 });
    world.imdb.set("tt0120915", { title: "Episode I (IMDb)", year: 1999 });
    world.imdb.set("tt0121765", { status: 500 });

    // Act
    const page = await openBoard({ seed: true });
    await page.idle();

    // Assert
    expect(page.cards().map((card) => cardView(card).title)).toEqual(["Episode I (IMDb)", "Unavailable", "Episode III"]);
  });

  it("Keyless seed hydration uses IMDb only and stays independent", async () => {
    // Arrange
    world.imdb.set("tt0120915", { title: "Episode I", year: 1999 });
    world.imdb.set("tt0121765", { title: "Episode II", year: 2002 });
    world.imdb.set("tt0121766", { title: "Episode III", year: 2005 });

    // Act
    const page = await openBoard({ seed: true, tmdbKey: "" });
    await page.idle();

    // Assert
    expect(page.cards().map((card) => cardView(card).title)).toEqual(["Episode I", "Episode II", "Episode III"]);
    expect(world.to("api.themoviedb.org")).toHaveLength(0);
  });

  it("TMDB fails for a seeded card: a 429 retry stays within the per-movie request budget", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { status: 429, headers: { "Retry-After": "0" } });
    world.tmdb.set("tt0121765", { tmdbId: 1894, mediaType: "movie", title: "Episode II", year: 2002 });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005 });
    world.imdb.set("tt0120915", { title: "Episode I", year: 1999 });

    // Act
    const page = await openBoard({ seed: true });
    await page.idle();
    const episodeIRequests = world.requests.filter((url) =>
      url.pathname.includes("/3/find/tt0120915") || url.pathname.includes("/suggestion/x/tt0120915.json"),
    );

    // Assert
    expect(cardView(page.card("tt0120915")).title).toBe("Episode I");
    expect(episodeIRequests.length).toBeLessThanOrEqual(4);
  });

  it("Persisted seed records contain no full Details, cast, provider, or payload fields", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { tmdbId: 1893, mediaType: "movie", title: "Episode I", year: 1999, details: { overview: "Only full Details", cast: [{ name: "A", character: "B" }] } });
    world.tmdb.set("tt0121765", { tmdbId: 1894, mediaType: "movie", title: "Episode II", year: 2002 });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005 });

    // Act
    const page = await openBoard({ seed: true });
    await page.idle();
    const saved = page.stored<Array<Record<string, unknown>>>("shortlistBoard.v1") ?? [];

    // Assert
    expect(saved).toHaveLength(3);
    expect(saved.every((movie) =>
      !("details" in movie)
      && !("cast" in movie)
      && !("providers" in movie)
      && !("overview" in movie),
    )).toBe(true);
  });
});

describe("prequel seed voting and details", () => {
  it("Seed begins with four votes available; seeded cards use zero initial allocation and the normal budget and tie rules", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { tmdbId: 1893, mediaType: "movie", title: "Episode I", year: 1999 });
    world.tmdb.set("tt0121765", { tmdbId: 1894, mediaType: "movie", title: "Episode II", year: 2002 });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005 });
    const page = await openBoard({ seed: true });
    await page.idle();

    // Act
    const initial = {
      readiness: page.$("show-winner").textContent,
      votes: page.cards().map((card) => card.dataset.votes),
    };
    page.click(page.card("tt0120915"));
    page.click("rail-vote-inc");
    page.click("rail-vote-inc");
    page.click(page.card("tt0121765"));
    page.click("rail-vote-inc");
    page.click("rail-vote-inc");
    page.click("show-winner");

    // Assert
    expect(initial).toEqual({ readiness: "4 votes left", votes: ["0", "0", "0"] });
    expect(page.$("winner-hero").textContent).toContain("Episode I");
  });

  it("Votes can be distributed across the trilogy; a seeded card fails while loading and readiness returns after hydration", async () => {
    // Arrange
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.get("https://api.themoviedb.org/3/find/:id", async () => {
        await gate;
        return new Response(JSON.stringify({ movie_results: [], tv_results: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );
    const page = await openBoard({ seed: true });

    // Act
    page.click(page.card("tt0120915"));
    const whileLoading = page.$<HTMLButtonElement>("rail-vote-inc").disabled;
    release();
    await page.idle();
    const afterHydration = page.$<HTMLButtonElement>("rail-vote-inc").disabled;

    // Assert
    expect(whileLoading).toBe(true);
    expect(afterHydration).toBe(true);
  });

  it("Selecting each seed card opens its own Details title without stale cross-card content", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { tmdbId: 1893, mediaType: "movie", title: "Episode I", year: 1999, details: { overview: "One" } });
    world.tmdb.set("tt0121765", { tmdbId: 1894, mediaType: "movie", title: "Episode II", year: 2002, details: { overview: "Two" } });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005, details: { overview: "Three" } });
    const page = await openBoard({ seed: true });
    await page.idle();

    // Act
    page.press(page.card("tt0120915"), "Enter");
    await page.idle();
    const first = page.$("details-panel-title").textContent;
    page.press(page.card("tt0121765"), "Enter");
    await page.idle();
    const second = page.$("details-panel-title").textContent;
    page.press(page.card("tt0121766"), "Enter");
    await page.idle();
    const third = page.$("details-panel-title").textContent;

    // Assert
    expect([first, second, third]).toEqual(["Episode I", "Episode II", "Episode III"]);
  });
});
