import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { TmdbTitleCandidate } from "../../src/lib/metadata/tmdb";
import type { Movie } from "../../src/lib/types";
import { ROOT } from "./files";

export const heatTitleCandidate: TmdbTitleCandidate = {
  tmdbId: 949,
  mediaType: "movie",
  title: "Heat",
  year: 1995,
  posterUrl: "/heat.jpg",
  rating: 8.7,
};

export const heatSearchCandidate = {
  tmdbId: 949,
  mediaType: "movie" as const,
  title: "Heat",
  year: 1995,
  posterUrl: null,
  rating: 8.7,
};

export function readyMovie(
  overrides: Pick<Movie, "id" | "title" | "year" | "tmdbId"> & Partial<Omit<Movie, "id">>,
): Movie {
  return {
    rating: null,
    posterUrl: null,
    status: "ready",
    source: "tmdb",
    mediaType: "movie",
    ...overrides,
  };
}

/** Verbatim legacy `localStorage` payload committed under tests/fixtures/legacy-storage/. */
export function legacyFixture(name: string): string {
  return readFileSync(join(ROOT, "tests/fixtures/legacy-storage", name), "utf8");
}

/** Minimal in-memory `Storage` for unit tests. */
export class MemoryStorage implements Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}
