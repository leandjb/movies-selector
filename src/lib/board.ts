import { extractImdbIds } from "./links";
import { limits } from "./limits";
import { clearBoardStorage, loadBoard, saveBoard, type StorageLike } from "./storage";
import { KEYS } from "./storage";
import { seedLoadingCards } from "./seed";
import type { Details, Movie } from "./types";

export const MAX_CARDS = limits.MAX_CARDS;

export interface AddSummary {
  addedIds: string[];
  duplicates: number;
  invalid: number;
  skipped: number;
  full: boolean;
}

const hasData = (m: Pick<Movie, "title" | "posterUrl" | "year" | "rating">): boolean =>
  Boolean(m.title || m.posterUrl || m.year !== null || m.rating !== null);

/** The board state machine: an insertion-ordered list of movies persisted to storage. */
export function createBoard(storage: StorageLike | null) {
  let movies: Movie[] = [];

  const find = (id: string) => movies.find((m) => m.id === id);
  const save = () => saveBoard(storage, movies);

  /**
   * Adds already-resolved IMDb ids in order. Duplicates (on the board or earlier in `ids`) are counted,
   * ids beyond the card limit are skipped, and `invalid` is carried into the summary. Saves once.
   */
  function addIds(ids: readonly string[], invalid: number): AddSummary {
    const seen = new Set<string>();
    const addedIds: string[] = [];
    let duplicates = 0;
    let skipped = 0;

    for (const id of ids) {
      if (seen.has(id) || find(id)) {
        seen.add(id);
        duplicates += 1;
        continue;
      }
      seen.add(id);
      if (movies.length >= MAX_CARDS) {
        skipped += 1;
        continue;
      }
      movies.push({ id, title: null, year: null, rating: null, posterUrl: null, status: "loading" });
      addedIds.push(id);
    }

    save();
    return { addedIds, duplicates, invalid, skipped, full: movies.length >= MAX_CARDS };
  }

  function addFromText(raw: string): AddSummary {
    const text = String(raw || "");
    const ids = extractImdbIds(text);
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    return addIds(ids, Math.max(0, lines.length - ids.length));
  }

  /** Applies resolved details to a loading/failed card; `null` marks the card as failed. */
  function hydrate(id: string, details: Details | null): boolean {
    const movie = find(id);
    if (!movie) return false;
    if (details) {
      if (details.title !== null) movie.title = details.title;
      if (details.year !== null) movie.year = details.year;
      if (details.posterUrl !== null) movie.posterUrl = details.posterUrl;
      if (typeof details.rating === "number") movie.rating = details.rating;
      movie.source = details.source;
      if (details.tmdbId !== undefined) movie.tmdbId = details.tmdbId;
      if (details.mediaType !== undefined) movie.mediaType = details.mediaType;
      movie.status = hasData(movie) ? "ready" : "error";
    } else {
      movie.status = "error";
    }
    save();
    return true;
  }

  /**
   * Merges TMDB data into a restored ready movie without touching its status or order.
   * `null` marks it `imdb` so enrichment is not retried.
   */
  function enrich(id: string, details: Details | null): boolean {
    const movie = find(id);
    if (!movie) return false;
    if (details && details.source === "tmdb") {
      if (typeof details.rating === "number") movie.rating = details.rating;
      if (details.posterUrl) movie.posterUrl = details.posterUrl;
      movie.source = "tmdb";
      if (details.tmdbId !== undefined) movie.tmdbId = details.tmdbId;
      if (details.mediaType !== undefined) movie.mediaType = details.mediaType;
    } else {
      movie.source = "imdb";
    }
    save();
    return true;
  }

  function remove(id: string): boolean {
    const index = movies.findIndex((m) => m.id === id);
    if (index === -1) return false;
    movies.splice(index, 1);
    save();
    return true;
  }

  return {
    load() {
      if (!storage) {
        movies = [];
        return;
      }
      try {
        const rawBoard = storage.getItem(KEYS.board);
        if (rawBoard !== null) {
          movies = loadBoard(storage);
          return;
        }
        const rawMarker = storage.getItem(KEYS.seed);
        if (rawMarker !== null) {
          movies = [];
          return;
        }
        storage.setItem(KEYS.seed, "prequel-trilogy-v1");
        movies = seedLoadingCards();
        saveBoard(storage, movies);
      } catch {
        movies = [];
      }
    },
    save,
    addFromText,
    addIds,
    hydrate,
    enrich,
    remove,
    clear() {
      movies = [];
      clearBoardStorage(storage);
    },
    list: (): Movie[] => movies.map((m) => ({ ...m })),
    get: (id: string): Movie | undefined => find(id),
    count: () => movies.length,
    isFull: () => movies.length >= MAX_CARDS,
    hasId: (id: string) => movies.some((m) => m.id === id),
    needsHydration: (): Movie[] => movies.filter((m) => m.status === "loading" || m.status === "error"),
    needsEnrichment: (): Movie[] => movies.filter((m) => m.status === "ready" && m.source === undefined),
    get movies(): readonly Movie[] {
      return movies;
    },
  };
}

export type Board = ReturnType<typeof createBoard>;
