import type { Movie } from "./types";

export interface PrequelSeedIdentity {
  episode: 1 | 2 | 3;
  imdbId: string;
  tmdbId: number;
}

export const PREQUEL_SEED_MARKER = "prequel-trilogy-v1";

export const PREQUEL_SEED: readonly PrequelSeedIdentity[] = Object.freeze([
  Object.freeze({ episode: 1, imdbId: "tt0120915", tmdbId: 1893 }),
  Object.freeze({ episode: 2, imdbId: "tt0121765", tmdbId: 1894 }),
  Object.freeze({ episode: 3, imdbId: "tt0121766", tmdbId: 1895 }),
]);

export function seedLoadingCards(): Movie[] {
  return PREQUEL_SEED.map((seed) => ({
    id: seed.imdbId,
    title: null,
    year: null,
    rating: null,
    posterUrl: null,
    status: "loading",
  }));
}
