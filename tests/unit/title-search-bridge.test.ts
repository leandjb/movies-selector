import { describe, expect, it, vi } from "vitest";
import { createBoard } from "../../src/lib/board";
import { BoardSearchBridge } from "../../src/lib/board-search";
import { RequestCoordinator } from "../../src/lib/request-coordinator";
import { heatTitleCandidate } from "../support/fixtures";

const candidate = heatTitleCandidate;

describe("BoardSearchBridge", () => {
  it("Search adds a free-slot title: resolves TMDB identity and adds its IMDb id once", async () => {
    // Arrange
    const board = createBoard(null);
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(async () => "tt0113277"),
    };
    const bridge = new BoardSearchBridge({ board, resolver });

    // Act
    const outcome = await bridge.select(candidate);

    // Assert
    expect(outcome).toEqual({ kind: "added", imdbId: "tt0113277" });
    expect(resolver.resolveImdbId).toHaveBeenCalledWith("movie", 949);
    expect(board.list().map((movie) => movie.id)).toEqual(["tt0113277"]);
  });

  it("leaves the board unchanged when TMDB has no IMDb id", async () => {
    // Arrange
    const board = createBoard(null);
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(async () => null),
    };
    const bridge = new BoardSearchBridge({ board, resolver });

    // Act
    const outcome = await bridge.select(candidate);

    // Assert
    expect(outcome).toEqual({ kind: "no-imdb" });
    expect(board.count()).toBe(0);
  });

  it("Repeated Enter deduplicates an in-flight identity resolution", async () => {
    // Arrange
    const board = createBoard(null);
    let resolveIdentity!: (value: string) => void;
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(() => new Promise<string>((resolve) => { resolveIdentity = resolve; })),
    };
    const bridge = new BoardSearchBridge({ board, resolver });

    // Act
    const first = bridge.select(candidate);
    const repeated = bridge.select(candidate);
    resolveIdentity("tt0113277");

    // Assert
    await expect(first).resolves.toEqual({ kind: "added", imdbId: "tt0113277" });
    await expect(repeated).resolves.toEqual({ kind: "added", imdbId: "tt0113277" });
    expect(resolver.resolveImdbId).toHaveBeenCalledTimes(1);
    expect(board.list().map((movie) => movie.id)).toEqual(["tt0113277"]);
  });

  it("A canceled selection cannot change the board after its identity resolves", async () => {
    // Arrange
    const board = createBoard(null);
    let resolveIdentity!: (value: string) => void;
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(() => new Promise<string>((resolve) => { resolveIdentity = resolve; })),
    };
    const coordinator = new RequestCoordinator({ gapMs: 0, jitterMs: 0 });
    const bridge = new BoardSearchBridge({ board, resolver, coordinator });

    // Act
    const work = bridge.select(candidate);
    bridge.cancel();
    resolveIdentity("tt0113277");

    // Assert
    await expect(work).resolves.toEqual({ kind: "failed" });
    expect(board.count()).toBe(0);
  });

  it("Search result is a duplicate: reports duplicate identity and preserves the existing card", async () => {
    // Arrange
    const board = createBoard(null);
    board.addIds(["tt0113277"], 0);
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(async () => "tt0113277"),
    };
    const bridge = new BoardSearchBridge({ board, resolver });

    // Act
    const outcome = await bridge.select(candidate);

    // Assert
    expect(outcome).toEqual({ kind: "duplicate", imdbId: "tt0113277" });
    expect(board.list()).toHaveLength(1);
  });

  it("Search cannot exceed the board cap: rejects a full board without resolving or adding a result", async () => {
    // Arrange
    const board = createBoard(null);
    board.addIds(Array.from({ length: 9 }, (_, index) => `tt${String(index + 1).padStart(7, "0")}`), 0);
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(async () => "tt0113277"),
    };
    const bridge = new BoardSearchBridge({ board, resolver });

    // Act
    const outcome = await bridge.select(candidate);

    // Assert
    expect(outcome).toEqual({ kind: "full" });
    expect(resolver.resolveImdbId).not.toHaveBeenCalled();
    expect(board.count()).toBe(9);
  });

  it("leaves the board unchanged when identity resolution fails", async () => {
    // Arrange
    const board = createBoard(null);
    const resolver = {
      tmdbEnabled: true,
      resolveImdbId: vi.fn(async () => {
        throw new Error("TMDB failed");
      }),
    };
    const bridge = new BoardSearchBridge({ board, resolver });

    // Act
    const outcome = await bridge.select(candidate);

    // Assert
    expect(outcome).toEqual({ kind: "failed" });
    expect(board.count()).toBe(0);
  });
});
