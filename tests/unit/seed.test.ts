import { describe, expect, it } from "vitest";
import { createBoard } from "../../src/lib/board";
import { PREQUEL_SEED, PREQUEL_SEED_MARKER } from "../../src/lib/seed";
import { KEYS, saveBoard, StorageNormalizer } from "../../src/lib/storage";
import { limits } from "../../src/lib/limits";
import { MemoryStorage } from "../support/fixtures";

describe("prequel seed identity", () => {
  it("accepts exactly the pinned identities and rejects mismatches", () => {
    // Arrange
    const expected = [
      { episode: 1, imdbId: "tt0120915", tmdbId: 1893 },
      { episode: 2, imdbId: "tt0121765", tmdbId: 1894 },
      { episode: 3, imdbId: "tt0121766", tmdbId: 1895 },
    ];

    // Act
    const mismatches = PREQUEL_SEED.filter((movie) =>
      !expected.some((expectedMovie) => expectedMovie.imdbId === movie.imdbId && expectedMovie.tmdbId === movie.tmdbId),
    );

    // Assert
    expect(PREQUEL_SEED).toEqual(expected);
    expect(mismatches).toEqual([]);
  });
});

describe("prequel seed boot", () => {
  it("First visit creates three loading cards atomically in episode order", () => {
    // Arrange
    const storage = new MemoryStorage();
    const board = createBoard(storage);

    // Act
    board.load();

    // Assert
    expect(board.list().map((movie) => movie.id)).toEqual(["tt0120915", "tt0121765", "tt0121766"]);
    expect(board.list().every((movie) => movie.status === "loading")).toBe(true);
    expect(storage.getItem(KEYS.seed)).toBe(PREQUEL_SEED_MARKER);
  });

  it("Existing board is restored without inserting seed cards", () => {
    // Arrange
    const storage = new MemoryStorage();
    saveBoard(storage, [{
      id: "tt0111161",
      title: "The Shawshank Redemption",
      year: 1994,
      rating: null,
      posterUrl: null,
      status: "ready",
    }]);
    const board = createBoard(storage);

    // Act
    board.load();

    // Assert
    expect(board.list().map((movie) => movie.id)).toEqual(["tt0111161"]);
    expect(storage.getItem(KEYS.seed)).toBeNull();
  });

  it("Malformed board and bounded marker parsing prevent reseeding", () => {
    // Arrange
    const storage = new MemoryStorage();
    storage.setItem(KEYS.board, JSON.stringify([{ id: 123 }]));
    storage.setItem(KEYS.seed, "x".repeat(limits.MAX_STORED_SEED_MARKER_CHARS + 1));
    const board = createBoard(storage);

    // Act
    board.load();
    const normalized = new StorageNormalizer().normalizeSeedMarker(storage.getItem(KEYS.seed));

    // Assert
    expect(board.count()).toBe(0);
    expect(normalized).toBe("");
  });

  it("Clear all and Remove preserve the marker and do not reseed on reload", () => {
    // Arrange
    const storage = new MemoryStorage();
    const first = createBoard(storage);
    first.load();
    first.clear();
    const cleared = createBoard(storage);

    // Act
    cleared.load();
    const removedStorage = new MemoryStorage();
    const removedFirst = createBoard(removedStorage);
    removedFirst.load();
    removedFirst.remove("tt0120915");
    const removedReload = createBoard(removedStorage);
    removedReload.load();

    // Assert
    expect(cleared.count()).toBe(0);
    expect(removedReload.count()).toBe(2);
  });

  it("Storage unavailable keeps the session bounded and does not persist a seed", () => {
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
    const board = createBoard(broken);

    // Act
    board.load();

    // Assert
    expect(board.count()).toBe(0);
  });

  it("Marker plus three loading and hydrated records remains below the storage payload ceiling", () => {
    // Arrange
    const loading = PREQUEL_SEED.map((seed) => ({
      id: seed.imdbId,
      title: null,
      year: null,
      rating: null,
      posterUrl: null,
      status: "loading",
    }));
    const hydrated = PREQUEL_SEED.map((seed) => ({
      id: seed.imdbId,
      title: `Episode ${seed.episode}`,
      year: 1999 + seed.episode,
      rating: 7.5,
      posterUrl: "https://image.tmdb.org/t/p/w500/prequel.jpg",
      status: "ready",
      source: "tmdb",
      tmdbId: seed.tmdbId,
      mediaType: "movie",
    }));

    // Act
    const loadingPayload = JSON.stringify({ marker: PREQUEL_SEED_MARKER, cards: loading });
    const hydratedPayload = JSON.stringify({ marker: PREQUEL_SEED_MARKER, cards: hydrated });

    // Assert
    expect(loadingPayload.length).toBeLessThan(limits.MAX_STORAGE_PAYLOAD_CHARS);
    expect(hydratedPayload.length).toBeLessThan(limits.MAX_STORAGE_PAYLOAD_CHARS);
  });
});
