import { describe, expect, it } from "vitest";
import {
  DEFAULT_BUDGET,
  KEYS,
  loadBoard,
  loadGistUser,
  loadVotes,
  parseBoard,
  parseVotes,
  saveBoard,
  saveGistUser,
  saveVotes,
} from "../../src/lib/storage";
import { legacyFixture, MemoryStorage } from "../support/fixtures";

describe("storage keys", () => {
  it("keeps the legacy key names", () => {
    // Arrange
    const expected = { board: "shortlistBoard.v1", votes: "movieVotes.v1", gistUser: "gistUser.v1" };

    // Act
    const keys = { ...KEYS };

    // Assert
    expect(keys).toEqual(expected);
  });
});

describe("board parsing", () => {
  it("Board saved by the previous version is restored in order with status", () => {
    // Arrange
    const raw = legacyFixture("board.json");

    // Act
    const movies = parseBoard(raw);

    // Assert
    expect(movies.map((m) => [m.id, m.status])).toEqual([
      ["tt0111161", "ready"],
      ["tt0068646", "ready"],
      ["tt0468569", "loading"],
      ["tt0071562", "error"],
    ]);
    expect(movies[0]).toMatchObject({ title: "The Shawshank Redemption", year: 1994, rating: null });
    expect(movies[0]!.posterUrl).toContain("m.media-amazon.com");
    expect(movies[0]!.source).toBeUndefined();
  });

  it("Malformed entries are discarded while valid entries are kept", () => {
    // Arrange
    const raw = legacyFixture("board-malformed.json");

    // Act
    const movies = parseBoard(raw);

    // Assert
    expect(movies.map((m) => m.id)).toEqual(["tt0050083", "tt0108052"]);
  });

  it("ignores unknown fields on a stored entry", () => {
    // Arrange
    const raw = legacyFixture("board-malformed.json");

    // Act
    const movie = parseBoard(raw).find((m) => m.id === "tt0050083");

    // Assert
    expect(movie).toEqual({
      id: "tt0050083",
      title: "12 Angry Men",
      year: 1957,
      rating: null,
      posterUrl: null,
      status: "ready",
    });
  });

  it("derives a status for entries stored without one", () => {
    // Arrange
    const raw = JSON.stringify([{ id: "tt0000001", title: "Has data" }, { id: "tt0000002" }]);

    // Act
    const movies = parseBoard(raw);

    // Assert
    expect(movies.map((m) => m.status)).toEqual(["ready", "error"]);
  });

  it("keeps the optional TMDB fields written by this version", () => {
    // Arrange
    const raw = JSON.stringify([
      { id: "tt0000001", title: "T", year: 2000, rating: 7.5, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 9, mediaType: "tv" },
      { id: "tt0000002", title: "U", status: "ready", source: "bogus", tmdbId: "x", mediaType: "film" },
    ]);

    // Act
    const movies = parseBoard(raw);

    // Assert
    expect(movies[0]).toMatchObject({ source: "tmdb", tmdbId: 9, mediaType: "tv", rating: 7.5 });
    expect(movies[1]).not.toHaveProperty("source");
    expect(movies[1]).not.toHaveProperty("tmdbId");
    expect(movies[1]).not.toHaveProperty("mediaType");
  });

  it("yields an empty board for corrupt JSON, a non-array, or no value", () => {
    // Arrange
    const inputs = [legacyFixture("corrupt.json"), '{"a":1}', null, ""];

    // Act
    const results = inputs.map(parseBoard);

    // Assert
    expect(results).toEqual([[], [], [], []]);
  });
});

describe("vote parsing", () => {
  it("Votes saved by the previous version are restored unchanged", () => {
    // Arrange
    const raw = legacyFixture("votes.json");

    // Act
    const state = parseVotes(raw);

    // Assert
    expect(state).toEqual({ budget: 6, byId: { tt0111161: 3, tt0068646: 2, tt0071562: 1 } });
  });

  it("Invalid stored budget falls back to the default and keeps valid allocations", () => {
    // Arrange
    const raw = legacyFixture("votes-invalid-budget.json");

    // Act
    const state = parseVotes(raw);

    // Assert
    expect(state.budget).toBe(DEFAULT_BUDGET);
    expect(state.byId).toEqual({ tt0111161: 2, tt0108052: 3 });
  });

  it("rejects non-integer budgets", () => {
    // Arrange
    const inputs = [0, 100, 2.5, "7", null].map((b) => JSON.stringify({ budget: b, byId: {} }));

    // Act
    const budgets = inputs.map((raw) => parseVotes(raw).budget);

    // Assert
    expect(budgets).toEqual([10, 10, 10, 10, 10]);
  });

  it("keeps the budget when the allocation map is missing", () => {
    // Arrange
    const raw = JSON.stringify({ budget: 4 });

    // Act
    const state = parseVotes(raw);

    // Assert
    expect(state).toEqual({ budget: 4, byId: {} });
  });

  it("yields the default state for corrupt JSON or no value", () => {
    // Arrange
    const inputs = [legacyFixture("corrupt.json"), null, "null", "[]"];

    // Act
    const results = inputs.map(parseVotes);

    // Assert
    expect(results).toEqual(Array(4).fill({ budget: 10, byId: {} }));
  });
});

describe("storage round trips", () => {
  it("round-trips the board, votes, and gist username", () => {
    // Arrange
    const storage = new MemoryStorage();
    const movies = parseBoard(legacyFixture("board.json"));
    const votes = { budget: 7, byId: { tt0111161: 4 } };

    // Act
    saveBoard(storage, movies);
    saveVotes(storage, votes);
    saveGistUser(storage, "octocat");

    // Assert
    expect(loadBoard(storage)).toEqual(movies);
    expect(loadVotes(storage)).toEqual(votes);
    expect(loadGistUser(storage)).toBe("octocat");
  });

  it("New username replaces the stored one and an empty name forgets it", () => {
    // Arrange
    const storage = new MemoryStorage();
    saveGistUser(storage, "first");

    // Act
    saveGistUser(storage, "second");
    const replaced = loadGistUser(storage);
    saveGistUser(storage, "");

    // Assert
    expect(replaced).toBe("second");
    expect(loadGistUser(storage)).toBe("");
  });

  it("reads the legacy gist username payload", () => {
    // Arrange
    const storage = new MemoryStorage();
    storage.setItem(KEYS.gistUser, legacyFixture("gist-user.txt"));

    // Act
    const user = loadGistUser(storage);

    // Assert
    expect(user).toBe("leandjb");
  });

  it("tolerates storage that throws", () => {
    // Arrange
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };

    // Act
    const results = {
      board: loadBoard(broken),
      votes: loadVotes(broken),
      user: loadGistUser(broken),
    };
    saveBoard(broken, []);
    saveVotes(broken, { budget: 1, byId: {} });
    saveGistUser(broken, "x");
    saveGistUser(broken, "");

    // Assert
    expect(results).toEqual({ board: [], votes: { budget: 10, byId: {} }, user: "" });
  });

  it("works without any storage object", () => {
    // Arrange
    const none = null;

    // Act
    const results = [loadBoard(none), loadVotes(none), loadGistUser(none)];

    // Assert
    expect(results).toEqual([[], { budget: 10, byId: {} }, ""]);
  });
});
