import { describe, expect, it } from "vitest";
import { createBoard, MAX_CARDS } from "../../src/lib/board";
import { KEYS, parseBoard } from "../../src/lib/storage";
import type { Details } from "../../src/lib/types";
import { legacyFixture, MemoryStorage } from "../support/fixtures";

const link = (n: number) => `https://www.imdb.com/title/tt${String(n).padStart(7, "0")}/`;
const tmdb = (over: Partial<Details> = {}): Details => ({
  source: "tmdb",
  title: "Heat",
  year: 1995,
  posterUrl: "https://image.tmdb.org/t/p/w500/heat.jpg",
  rating: 8.3,
  tmdbId: 949,
  mediaType: "movie",
  ...over,
});

describe("adding resolved ids", () => {
  const id = (n: number) => `tt${String(n).padStart(7, "0")}`;

  it("adds the ids in order as loading cards", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());

    // Act
    const summary = board.addIds([id(3), id(1), id(2)], 0);

    // Assert
    expect(summary).toMatchObject({ addedIds: [id(3), id(1), id(2)], duplicates: 0, invalid: 0, skipped: 0, full: false });
    expect(board.list().map((m) => m.id)).toEqual([id(3), id(1), id(2)]);
    expect(board.list().every((m) => m.status === "loading")).toBe(true);
  });

  it("counts duplicates, including those shared with IMDb-added cards and repeats in the same call", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    const summary = board.addIds([id(1), id(2), id(2)], 0);

    // Assert
    expect(summary).toMatchObject({ addedIds: [id(2)], duplicates: 2 });
    expect(board.count()).toBe(2);
  });

  it("reports the invalid count it is given", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());

    // Act
    const summary = board.addIds([id(1)], 3);

    // Assert
    expect(summary).toMatchObject({ addedIds: [id(1)], invalid: 3 });
  });

  it("enforces the 9-card limit and counts the skipped ids", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    const ids = Array.from({ length: 11 }, (_, i) => id(i + 1));

    // Act
    const summary = board.addIds(ids, 0);

    // Assert
    expect(summary.addedIds).toEqual(ids.slice(0, MAX_CARDS));
    expect(summary).toMatchObject({ skipped: 2, full: true });
  });

  it("saves to storage once per call", () => {
    // Arrange
    const storage = new MemoryStorage();
    let writes = 0;
    const original = storage.setItem.bind(storage);
    storage.setItem = (key, value) => {
      writes += 1;
      original(key, value);
    };
    const board = createBoard(storage);

    // Act
    board.addIds([id(1), id(2), id(3)], 0);

    // Assert
    expect(writes).toBe(1);
    expect(parseBoard(storage.getItem(KEYS.board)).map((m) => m.id)).toEqual([id(1), id(2), id(3)]);
  });

  it("addFromText gives the same summary as parsing the links and calling addIds", () => {
    // Arrange
    const text = `${link(1)}\nnot a link\n${link(1)}\n${link(2)}`;
    const viaText = createBoard(new MemoryStorage());
    const viaIds = createBoard(new MemoryStorage());

    // Act
    const a = viaText.addFromText(text);
    const b = viaIds.addIds([id(1), id(1), id(2)], 1);

    // Assert
    expect(a).toEqual(b);
    expect(viaText.list()).toEqual(viaIds.list());
  });
});

describe("adding from text", () => {
  it("Valid link creates a card immediately in the loading state", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());

    // Act
    const summary = board.addFromText(link(1));

    // Assert
    expect(summary).toMatchObject({ addedIds: ["tt0000001"], duplicates: 0, invalid: 0, skipped: 0 });
    expect(board.list()).toEqual([
      { id: "tt0000001", title: null, year: null, rating: null, posterUrl: null, status: "loading" },
    ]);
  });

  it("Invalid link is rejected and counted", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());

    // Act
    const summary = board.addFromText("https://example.com/not-imdb");

    // Assert
    expect(summary.addedIds).toEqual([]);
    expect(summary.invalid).toBe(1);
    expect(board.count()).toBe(0);
  });

  it("Duplicate link is rejected, also inside one paste", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    const again = board.addFromText(link(1));
    const sameInput = board.addFromText(`${link(2)}\n${link(2)}`);

    // Assert
    expect(again).toMatchObject({ addedIds: [], duplicates: 1 });
    expect(sameInput).toMatchObject({ addedIds: ["tt0000002"], duplicates: 1 });
  });

  it("Locale variants are duplicates of the same movie", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText("https://www.imdb.com/title/tt0118881/");

    // Act
    const summary = board.addFromText("https://www.imdb.com/it/title/tt0118881/?ref_=x");

    // Assert
    expect(summary.duplicates).toBe(1);
    expect(board.count()).toBe(1);
  });

  it("Mixed import result is reported with added, duplicate, and invalid counts", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));
    const text = [link(1), link(2), "garbage", link(3)].join("\n");

    // Act
    const summary = board.addFromText(text);

    // Assert
    expect(summary).toMatchObject({ addedIds: ["tt0000002", "tt0000003"], duplicates: 1, invalid: 1, skipped: 0 });
  });

  it("Import stops at the limit and counts skipped links", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    const text = Array.from({ length: 12 }, (_, i) => link(i + 1)).join("\n");

    // Act
    const summary = board.addFromText(text);

    // Assert
    expect(MAX_CARDS).toBe(9);
    expect(summary.addedIds).toHaveLength(9);
    expect(summary.skipped).toBe(3);
    expect(summary.full).toBe(true);
    expect(board.isFull()).toBe(true);
  });

  it("Paste rejected when the board is full", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(Array.from({ length: 9 }, (_, i) => link(i + 1)).join("\n"));

    // Act
    const summary = board.addFromText(link(50));

    // Assert
    expect(summary).toMatchObject({ addedIds: [], skipped: 1 });
    expect(board.count()).toBe(9);
  });

  it("New movies append to the grid in insertion order", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(`${link(3)}\n${link(1)}`);

    // Act
    board.addFromText(link(2));

    // Assert
    expect(board.list().map((m) => m.id)).toEqual(["tt0000003", "tt0000001", "tt0000002"]);
  });
});

describe("hydration", () => {
  it("hydrates a card from TMDB with its score and TMDB identifiers", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    const found = board.hydrate("tt0000001", tmdb());

    // Assert
    expect(found).toBe(true);
    expect(board.get("tt0000001")).toMatchObject({
      title: "Heat",
      year: 1995,
      rating: 8.3,
      status: "ready",
      source: "tmdb",
      tmdbId: 949,
      mediaType: "movie",
    });
  });

  it("hydrates from the IMDb fallback without a score", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    board.hydrate("tt0000001", { source: "imdb", title: "Heat", year: 1995, posterUrl: null });

    // Assert
    const movie = board.get("tt0000001")!;
    expect(movie).toMatchObject({ status: "ready", source: "imdb", rating: null });
    expect(movie.tmdbId).toBeUndefined();
  });

  it("Failed fetch moves the card to the error state and keeps placeholders", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    board.hydrate("tt0000001", null);

    // Assert
    expect(board.get("tt0000001")).toMatchObject({ status: "error", title: null, year: null, rating: null, posterUrl: null });
  });

  it("marks a card as an error when details carry no usable field", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    board.hydrate("tt0000001", { source: "imdb", title: null, year: null, posterUrl: null });

    // Assert
    expect(board.get("tt0000001")!.status).toBe("error");
  });

  it("ignores hydration for a movie that is no longer on the board", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());

    // Act
    const found = board.hydrate("tt0000009", tmdb());

    // Assert
    expect(found).toBe(false);
  });

  it("lists loading and failed cards as needing hydration", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText([link(1), link(2), link(3)].join("\n"));
    board.hydrate("tt0000001", tmdb());
    board.hydrate("tt0000002", null);

    // Act
    const pending = board.needsHydration().map((m) => m.id);

    // Assert
    expect(pending).toEqual(["tt0000002", "tt0000003"]);
  });
});

describe("enrichment of restored movies", () => {
  const restored = () => {
    const storage = new MemoryStorage();
    storage.setItem(KEYS.board, legacyFixture("board.json"));
    const board = createBoard(storage);
    board.load();
    return board;
  };

  it("lists only ready movies without a source as needing enrichment", () => {
    // Arrange
    const board = restored();

    // Act
    const ids = board.needsEnrichment().map((m) => m.id);

    // Assert
    expect(ids).toEqual(["tt0111161", "tt0068646"]);
  });

  it("Legacy movies are enriched in the background without changing order or status", () => {
    // Arrange
    const board = restored();
    const before = board.list().map((m) => m.id);

    // Act
    board.enrich("tt0111161", tmdb({ title: "Shawshank (TMDB)", rating: 8.7, tmdbId: 278 }));

    // Assert
    expect(board.list().map((m) => m.id)).toEqual(before);
    expect(board.get("tt0111161")).toMatchObject({ status: "ready", rating: 8.7, tmdbId: 278, source: "tmdb", mediaType: "movie" });
    expect(board.get("tt0111161")!.title).toBe("The Shawshank Redemption");
  });

  it("keeps the stored poster when TMDB has none and adopts the TMDB poster otherwise", () => {
    // Arrange
    const board = restored();
    const stored = board.get("tt0068646")!.posterUrl;

    // Act
    board.enrich("tt0068646", tmdb({ posterUrl: null }));
    board.enrich("tt0111161", tmdb({ posterUrl: "https://image.tmdb.org/t/p/w500/new.jpg" }));

    // Assert
    expect(board.get("tt0068646")!.posterUrl).toBe(stored);
    expect(board.get("tt0111161")!.posterUrl).toBe("https://image.tmdb.org/t/p/w500/new.jpg");
  });

  it("Failed enrichment keeps the movie ready and is not retried", () => {
    // Arrange
    const board = restored();

    // Act
    board.enrich("tt0111161", null);

    // Assert
    expect(board.get("tt0111161")).toMatchObject({ status: "ready", source: "imdb", title: "The Shawshank Redemption" });
    expect(board.needsEnrichment().map((m) => m.id)).toEqual(["tt0068646"]);
  });
});

describe("removal and persistence", () => {
  it("removes only the requested movie", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText([link(1), link(2), link(3)].join("\n"));

    // Act
    const removed = board.remove("tt0000002");

    // Assert
    expect(removed).toBe(true);
    expect(board.list().map((m) => m.id)).toEqual(["tt0000001", "tt0000003"]);
    expect(board.remove("tt0000002")).toBe(false);
  });

  it("Removed movie can be added again", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));
    board.remove("tt0000001");

    // Act
    const summary = board.addFromText(link(1));

    // Assert
    expect(summary.addedIds).toEqual(["tt0000001"]);
  });

  it("clears every movie and the stored board", () => {
    // Arrange
    const storage = new MemoryStorage();
    const board = createBoard(storage);
    board.addFromText([link(1), link(2)].join("\n"));

    // Act
    board.clear();

    // Assert
    expect(board.count()).toBe(0);
    expect(storage.getItem(KEYS.board)).toBeNull();
  });

  it("Board survives a reload through storage", () => {
    // Arrange
    const storage = new MemoryStorage();
    const first = createBoard(storage);
    first.addFromText([link(1), link(2)].join("\n"));
    first.hydrate("tt0000001", tmdb());

    // Act
    const second = createBoard(storage);
    second.load();

    // Assert
    expect(second.list()).toEqual(first.list());
    expect(parseBoard(storage.getItem(KEYS.board))).toEqual(first.list());
  });

  it("works without storage", () => {
    // Arrange
    const board = createBoard(null);

    // Act
    board.load();
    board.addFromText(link(1));

    // Assert
    expect(board.count()).toBe(1);
  });

  it("Counter reflects the board size", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());

    // Act
    board.addFromText([link(1), link(2), link(3)].join("\n"));

    // Assert
    expect(board.count()).toBe(3);
    expect(board.isFull()).toBe(false);
    expect(board.hasId("tt0000002")).toBe(true);
  });

  it("returns copies from list() so callers cannot mutate state", () => {
    // Arrange
    const board = createBoard(new MemoryStorage());
    board.addFromText(link(1));

    // Act
    board.list()[0]!.title = "hacked";

    // Assert
    expect(board.get("tt0000001")!.title).toBeNull();
  });
});
