import { describe, expect, it } from "vitest";
import { tallyResults } from "../../src/lib/winner";
import type { Movie } from "../../src/lib/types";

const movie = (id: string, title: string, status: Movie["status"] = "ready"): Movie => ({
  id,
  title,
  year: 1999,
  rating: null,
  posterUrl: `https://img/${id}.jpg`,
  status,
});

describe("winner tally", () => {
  it("Revealing the winner with a full allocation ranks rows by votes with integer shares", () => {
    // Arrange
    const movies = [movie("a", "Alpha"), movie("b", "Beta"), movie("c", "Gamma")];
    const votes = { a: 1, b: 3, c: 2 };

    // Act
    const result = tallyResults(movies, votes, 6);

    // Assert
    expect(result).toMatchObject({ ok: true, total: 6, winnerId: "b" });
    if (!result.ok) throw new Error("expected a tally");
    expect(result.rows.map((r) => [r.id, r.votes, r.pct])).toEqual([
      ["b", 3, 50],
      ["c", 2, 33],
      ["a", 1, 17],
    ]);
    expect(result.rows[0]).toMatchObject({ title: "Beta", year: 1999, posterUrl: "https://img/b.jpg" });
  });

  it("Tie is broken by order added", () => {
    // Arrange
    const movies = [movie("a", "Alpha"), movie("b", "Beta"), movie("c", "Gamma")];
    const votes = { b: 2, c: 2 };

    // Act
    const result = tallyResults(movies, votes, 4);

    // Assert
    expect(result).toMatchObject({ ok: true, winnerId: "b" });
    if (!result.ok) throw new Error("expected a tally");
    expect(result.rows.map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  it("Reveal is blocked while votes are missing and reports how many", () => {
    // Arrange
    const movies = [movie("a", "Alpha")];

    // Act
    const result = tallyResults(movies, { a: 2 }, 5);

    // Assert
    expect(result).toEqual({ ok: false, reason: "missing-votes", remaining: 3 });
  });

  it("Non-ready movies are excluded from the tally and their percentages", () => {
    // Arrange
    const movies = [movie("a", "Alpha"), movie("b", "Beta", "error"), movie("c", "Gamma", "loading"), movie("d", "Delta")];
    const votes = { a: 1, b: 5, d: 3 };

    // Act
    const result = tallyResults(movies, votes, 4);

    // Assert
    expect(result).toMatchObject({ ok: true, total: 4 });
    if (!result.ok) throw new Error("expected a tally");
    expect(result.rows.map((r) => [r.id, r.pct])).toEqual([
      ["d", 75],
      ["a", 25],
    ]);
  });

  it("No loaded movies is reported distinctly from an empty board", () => {
    // Arrange
    const loadedNone = [movie("a", "Alpha", "error"), movie("b", "Beta", "loading")];

    // Act
    const noneLoaded = tallyResults(loadedNone, {}, 3);
    const emptyBoard = tallyResults([], {}, 3);

    // Assert
    expect(noneLoaded).toEqual({ ok: false, reason: "no-votable-movies" });
    expect(emptyBoard).toEqual({ ok: false, reason: "empty-board" });
  });

  it("ignores invalid vote entries and a non-numeric title", () => {
    // Arrange
    const odd = { ...movie("a", "Alpha"), title: null, year: null, posterUrl: null } as Movie;
    const votes = { a: 2, b: -1 } as Record<string, number>;

    // Act
    const result = tallyResults([odd, movie("b", "Beta")], votes, 2);

    // Assert
    expect(result).toMatchObject({ ok: true, winnerId: "a" });
    if (!result.ok) throw new Error("expected a tally");
    expect(result.rows[0]).toMatchObject({ title: null, year: null, posterUrl: null });
    expect(result.rows[1]!.votes).toBe(0);
  });

  it("treats a missing or invalid budget as already satisfied by the allocation", () => {
    // Arrange
    const movies = [movie("a", "Alpha")];

    // Act
    const result = tallyResults(movies, { a: 1 }, 0);

    // Assert
    expect(result).toMatchObject({ ok: true, total: 1 });
  });
});
