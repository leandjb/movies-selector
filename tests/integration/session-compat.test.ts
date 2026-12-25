import { describe, expect, it } from "vitest";
import { cardView, openBoard } from "../support/board-harness";
import { legacyFixture } from "../support/fixtures";
import { installNetwork, world } from "../support/msw";

installNetwork();

const SHAWSHANK = "tt0111161";
const GODFATHER = "tt0068646";
const DARK_KNIGHT = "tt0468569";
const GODFATHER_II = "tt0071562";

const legacy = () => ({
  "shortlistBoard.v1": legacyFixture("board.json"),
  "movieVotes.v1": legacyFixture("votes.json"),
  "gistUser.v1": legacyFixture("gist-user.txt"),
});
/** TMDB and IMDb answer nothing useful, so only the restored state is visible. */
function offline() {
  for (const id of [SHAWSHANK, GODFATHER, DARK_KNIGHT, GODFATHER_II]) {
    world.tmdb.set(id, { status: 500 });
    world.imdb.set(id, { status: 500 });
  }
}

describe("sessions saved by the previous version", () => {
  it("Board saved by the previous version is restored in order with its stored details", async () => {
    // Arrange
    offline();

    // Act
    const page = await openBoard({ storage: legacy() });
    const firstPaint = page.cards().map((c) => [c.dataset.id, cardView(c).title, cardView(c).year]);

    // Assert
    expect(firstPaint).toEqual([
      [SHAWSHANK, "The Shawshank Redemption", "1994"],
      [GODFATHER, "The Godfather", "1972"],
      [DARK_KNIGHT, "Loading…", "—"],
      [GODFATHER_II, "Unavailable", "—"],
    ]);
    expect(cardView(page.card(SHAWSHANK)).poster).toContain("m.media-amazon.com");
    await page.idle();
  });

  it("Votes saved by the previous version are restored, with the pill correct on the first paint", async () => {
    // Arrange
    offline();

    // Act
    const page = await openBoard({ storage: legacy() });
    const firstPaint = {
      budget: page.$("budget-value").textContent,
      votes: [SHAWSHANK, GODFATHER].map((id) => cardView(page.card(id)).votes),
      pill: page.$("votes-pill-label").textContent,
      chip: page.$("board-count-chip").textContent,
    };
    await page.idle();

    // Assert
    expect(firstPaint).toEqual({ budget: "6", votes: ["3", "2"], pill: "1 vote missing", chip: "4 / 9" });
  });

  it("Legacy votes are discarded before first paint when they sit on a failed movie", async () => {
    // Arrange
    offline();

    // Act
    const page = await openBoard({ storage: legacy() });
    const beforeNetwork = cardView(page.card(GODFATHER_II)).votes;
    const stored = page.stored<{ byId: Record<string, number> }>("movieVotes.v1");
    await page.idle();

    // Assert
    expect(beforeNetwork).toBe("0");
    expect(stored?.byId).toEqual({ [SHAWSHANK]: 3, [GODFATHER]: 2 });
  });

  it("Legacy movies are enriched in the background without reordering or changing status", async () => {
    // Arrange
    world.tmdb.set(SHAWSHANK, { tmdbId: 278, mediaType: "movie", title: "The Shawshank Redemption", year: 1994, rating: 8.7, posterPath: "/new.jpg" });
    world.tmdb.set(GODFATHER, { status: 404 });
    world.tmdb.set(DARK_KNIGHT, { status: 500 });
    world.imdb.set(DARK_KNIGHT, { status: 500 });
    world.tmdb.set(GODFATHER_II, { status: 500 });
    world.imdb.set(GODFATHER_II, { status: 500 });
    const page = await openBoard({ storage: legacy() });
    const orderBefore = page.cards().map((c) => c.dataset.id);

    // Act
    await page.idle();

    // Assert
    expect(page.cards().map((c) => c.dataset.id)).toEqual(orderBefore);
    expect(cardView(page.card(SHAWSHANK))).toMatchObject({
      score: "TMDB score 8.7",
      tmdb: "https://www.themoviedb.org/movie/278",
      votes: "3",
    });
    expect(page.stored<Array<{ id: string; source?: string; status: string }>>("shortlistBoard.v1")?.find((m) => m.id === SHAWSHANK)).toMatchObject({
      source: "tmdb",
      status: "ready",
    });
  });

  it("Failed enrichment keeps votes: the movie stays ready and the total is unchanged", async () => {
    // Arrange
    offline();
    const page = await openBoard({ storage: legacy() });

    // Act
    await page.idle();

    // Assert
    expect(cardView(page.card(GODFATHER))).toMatchObject({ title: "The Godfather", votes: "2", score: null, tmdb: null });
    expect(page.$("votes-pill-label").textContent).toBe("1 vote missing");
    const saved = page.stored<Array<{ id: string; status: string; source?: string }>>("shortlistBoard.v1")!;
    expect(saved.find((m) => m.id === GODFATHER)).toMatchObject({ status: "ready", source: "imdb" });
  });

  it("does not enrich again once a movie has been checked", async () => {
    // Arrange
    offline();
    const first = await openBoard({ storage: legacy() });
    await first.idle();
    const saved = first.window.localStorage.getItem("shortlistBoard.v1")!;
    world.requests.length = 0;
    world.tmdb.set(GODFATHER, { tmdbId: 238, mediaType: "movie", title: "The Godfather", year: 1972 });

    // Act
    const second = await openBoard({ storage: { "shortlistBoard.v1": saved, "movieVotes.v1": legacyFixture("votes.json") } });
    await second.idle();

    // Assert
    expect(world.to("api.themoviedb.org").map((u) => u.pathname)).not.toContain(`/3/find/${GODFATHER}`);
  });

  it("skips background enrichment in a keyless build and leaves the legacy cards ready", async () => {
    // Arrange
    offline();

    // Act
    const page = await openBoard({ storage: legacy(), tmdbKey: "" });
    await page.idle();

    // Assert
    expect(world.to("api.themoviedb.org")).toHaveLength(0);
    expect(cardView(page.card(SHAWSHANK))).toMatchObject({ title: "The Shawshank Redemption", votes: "3" });
  });

  it("Reload retry uses the queue: loading and failed legacy movies are retried through it", async () => {
    // Arrange
    world.tmdb.set(DARK_KNIGHT, { tmdbId: 155, mediaType: "movie", title: "The Dark Knight", year: 2008 });
    world.tmdb.set(GODFATHER_II, { tmdbId: 240, mediaType: "movie", title: "The Godfather Part II", year: 1974 });
    world.tmdb.set(SHAWSHANK, { status: 500 });
    world.imdb.set(SHAWSHANK, { status: 500 });
    world.tmdb.set(GODFATHER, { status: 500 });
    world.imdb.set(GODFATHER, { status: 500 });
    const page = await openBoard({ storage: legacy() });

    // Act
    await page.idle();

    // Assert
    expect(cardView(page.card(DARK_KNIGHT))).toMatchObject({ title: "The Dark Knight", year: "2008" });
    expect(cardView(page.card(GODFATHER_II))).toMatchObject({ title: "The Godfather Part II", votes: "0" });
  });

  it("Gist username survives from the previous version: the field is prefilled", async () => {
    // Arrange
    offline();

    // Act
    const page = await openBoard({ storage: legacy() });
    await page.idle();

    // Assert
    expect(page.$<HTMLInputElement>("gist-input").value).toBe("leandjb");
  });

  it("Malformed entries are discarded and the rest of the board survives", async () => {
    // Arrange
    const page = await openBoard({ storage: { "shortlistBoard.v1": legacyFixture("board-malformed.json"), "movieVotes.v1": legacyFixture("votes-invalid-budget.json") } });

    // Act
    await page.idle();

    // Assert
    expect(page.cards().map((c) => c.dataset.id)).toEqual(["tt0050083", "tt0108052"]);
    expect(page.$("budget-value").textContent).toBe("10");
  });

  it("Invalid stored budget falls back to the default of 10 and keeps valid allocations", async () => {
    // Arrange
    const storage = { "shortlistBoard.v1": legacyFixture("board-malformed.json"), "movieVotes.v1": legacyFixture("votes-invalid-budget.json") };

    // Act
    const page = await openBoard({ storage });

    // Assert
    expect(page.$("budget-value").textContent).toBe("10");
    expect(cardView(page.card("tt0108052")).votes).toBe("3");
    expect(page.$("votes-pill-label").textContent).toBe("7 votes missing");
  });

  it("starts empty when the stored values are corrupt", async () => {
    // Arrange
    const storage = { "shortlistBoard.v1": legacyFixture("corrupt.json"), "movieVotes.v1": legacyFixture("corrupt.json") };

    // Act
    const page = await openBoard({ storage });

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.$("budget-value").textContent).toBe("10");
  });
});
