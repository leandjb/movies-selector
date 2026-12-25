export type MovieStatus = "loading" | "ready" | "error";
export type MetadataSource = "tmdb" | "imdb";
export type MediaType = "movie" | "tv";

/** A card on the board. Fields beyond the legacy six are optional so older versions can still read the key. */
export interface Movie {
  id: string;
  title: string | null;
  year: number | null;
  rating: number | null;
  posterUrl: string | null;
  status: MovieStatus;
  source?: MetadataSource;
  tmdbId?: number;
  mediaType?: MediaType;
}

/** Vote state persisted under `movieVotes.v1`. */
export interface VoteState {
  budget: number;
  byId: Record<string, number>;
}

/** What a metadata source resolves for one IMDb id. */
export interface Details {
  source: MetadataSource;
  title: string | null;
  year: number | null;
  posterUrl: string | null;
  /** 0-10, one decimal; absent unless TMDB reported at least one vote. */
  rating?: number | null;
  tmdbId?: number;
  mediaType?: MediaType;
}
