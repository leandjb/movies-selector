import type { MediaType } from "../types";
import { LimitPolicy, limits } from "../limits";

/** TMDB v3 clients: URL builders and response normalizers (no network, no DOM). */

export const TMDB_API = "https://api.themoviedb.org/3";
export const TMDB_IMAGE = "https://image.tmdb.org/t/p";

export interface TmdbSummary {
  source: "tmdb";
  tmdbId: number;
  mediaType: MediaType;
  title: string | null;
  year: number | null;
  posterUrl: string | null;
  rating: number | null;
}

export interface CastMember {
  name: string;
  character: string | null;
}

export interface TmdbDetails extends TmdbSummary {
  overview: string | null;
  genres: string[];
  runtimeMinutes: number | null;
  cast: CastMember[];
  trailerUrl: string | null;
  backdropUrl: string | null;
  pageUrl: string;
}

export interface TmdbTitleCandidate {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  year: number | null;
  posterUrl: string | null;
  rating: number | null;
}

type Json = Record<string, unknown>;
const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export const findUrl = (imdbId: string, key: string): string =>
  `${TMDB_API}/find/${encodeURIComponent(imdbId)}?external_source=imdb_id&api_key=${encodeURIComponent(key)}`;

export const detailsUrl = (type: MediaType, tmdbId: number, key: string): string =>
  `${TMDB_API}/${type}/${tmdbId}?append_to_response=credits,videos&api_key=${encodeURIComponent(key)}`;

export const externalIdsUrl = (type: MediaType, tmdbId: number, key: string): string =>
  `${TMDB_API}/${type}/${tmdbId}/external_ids?api_key=${encodeURIComponent(key)}`;

export const watchRegionsUrl = (key: string): string =>
  `${TMDB_API}/watch/providers/regions?api_key=${encodeURIComponent(key)}`;

export const watchProvidersUrl = (type: MediaType, tmdbId: number, key: string): string =>
  `${TMDB_API}/${type}/${tmdbId}/watch/providers?api_key=${encodeURIComponent(key)}`;

export function normalizeTitleSearchQuery(raw: unknown, policy: LimitPolicy = limits): string {
  const value = typeof raw === "string" ? raw : "";
  policy.assertTextLength(value, policy.MAX_SEARCH_QUERY_CHARS, "title_search_query");
  return value.trim().replace(/\s+/g, " ");
}

export function titleSearchUrl(query: string, key: string, language?: string): string {
  const url = new URL(`${TMDB_API}/search/multi`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("query", query);
  url.searchParams.set("include_adult", "false");
  if (language?.trim()) url.searchParams.set("language", language.trim());
  return url.toString();
}

export const posterUrl = (path: unknown, size = "w500"): string | null => {
  const p = str(path);
  return p ? `${TMDB_IMAGE}/${size}${p}` : null;
};
export const posterW500Url = (path: unknown): string | null => posterUrl(path, "w500");
export const posterW780Url = (path: unknown): string | null => posterUrl(path, "w780");
export const backdropUrl = (path: unknown): string | null => posterUrl(path, "w1280");

export const tmdbPageUrl = (type: MediaType, tmdbId: number): string => `https://www.themoviedb.org/${type}/${tmdbId}`;

/** A 0-10 score rounded to one decimal; absent when TMDB holds no votes. */
export function roundScore(average: unknown, count: unknown): number | null {
  const avg = num(average);
  const votes = num(count);
  if (avg === null || votes === null || votes <= 0) return null;
  return Math.round(avg * 10) / 10;
}

export function normalizeTitleSearchResults(payload: unknown, policy: LimitPolicy = limits): TmdbTitleCandidate[] {
  if (!isRecord(payload) || !Array.isArray(payload.results)) return [];

  const candidates: TmdbTitleCandidate[] = [];
  for (const entry of payload.results) {
    if (!isRecord(entry) || candidates.length >= policy.MAX_SEARCH_RESULTS) break;
    const type = entry.media_type;
    if (type !== "movie" && type !== "tv") continue;
    const id = entry.id;
    if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) continue;
    const title = str(type === "movie" ? entry.title : entry.name);
    if (title === null) continue;
    candidates.push({
      tmdbId: id,
      mediaType: type,
      title,
      year: yearOf(type === "movie" ? entry.release_date : entry.first_air_date),
      posterUrl: posterUrl(entry.poster_path),
      rating: roundScore(entry.vote_average, entry.vote_count),
    });
  }
  return candidates;
}

function yearOf(date: unknown): number | null {
  const m = /^(\d{4})/.exec(str(date) ?? "");
  return m ? Number(m[1]) : null;
}

function summary(entry: Json, type: MediaType): TmdbSummary | null {
  const id = num(entry.id);
  if (id === null) return null;
  const movie = type === "movie";
  return {
    source: "tmdb",
    tmdbId: id,
    mediaType: type,
    title: str(movie ? entry.title : entry.name),
    year: yearOf(movie ? entry.release_date : entry.first_air_date),
    posterUrl: posterUrl(entry.poster_path),
    rating: roundScore(entry.vote_average, entry.vote_count),
  };
}

/** First movie result, else first TV result, of a `/find` response; `null` when TMDB has no match. */
export function normalizeFind(payload: unknown): TmdbSummary | null {
  if (!isRecord(payload)) return null;
  const movie = Array.isArray(payload.movie_results) ? payload.movie_results[0] : undefined;
  if (isRecord(movie)) {
    const found = summary(movie, "movie");
    if (found) return found;
  }
  const tv = Array.isArray(payload.tv_results) ? payload.tv_results[0] : undefined;
  if (isRecord(tv)) return summary(tv, "tv");
  return null;
}

/** Maps a `/movie/{id}` or `/tv/{id}` response (with credits and videos appended). */
export function normalizeDetails(payload: unknown, type: MediaType): TmdbDetails | null {
  if (!isRecord(payload)) return null;
  const base = summary(payload, type);
  if (!base) return null;
  if (base.title === null) return null;

  const genres = Array.isArray(payload.genres)
    ? payload.genres.flatMap((g) => (isRecord(g) && str(g.name) ? [str(g.name)!] : []))
    : [];
  const runtimes = Array.isArray(payload.episode_run_time) ? payload.episode_run_time : [];
  const runtime = type === "movie" ? num(payload.runtime) : num(runtimes[0]);
  const castRaw = isRecord(payload.credits) && Array.isArray(payload.credits.cast) ? payload.credits.cast : [];
  const cast: CastMember[] = castRaw
    .flatMap((c) => (isRecord(c) && str(c.name) ? [{ name: str(c.name)!, character: str(c.character) }] : []))
    .slice(0, limits.MAX_CAST_MEMBERS);
  const videos = isRecord(payload.videos) && Array.isArray(payload.videos.results) ? payload.videos.results : [];
  const trailer = videos.find((v) => isRecord(v) && v.site === "YouTube" && v.type === "Trailer" && str(v.key));
  const trailerKey = isRecord(trailer) ? str(trailer.key) : null;

  return {
    ...base,
    overview: str(payload.overview),
    genres,
    runtimeMinutes: runtime && runtime > 0 ? runtime : null,
    cast,
    trailerUrl: trailerKey ? `https://www.youtube.com/watch?v=${encodeURIComponent(trailerKey)}` : null,
    backdropUrl: backdropUrl(payload.backdrop_path),
    pageUrl: tmdbPageUrl(type, base.tmdbId),
  };
}

/** The IMDb title id of an `external_ids` response; `null` when TMDB holds none or it is malformed. */
export function normalizeExternalIds(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  const id = str(payload.imdb_id);
  return id !== null && /^tt\d{7,10}$/.test(id) ? id : null;
}
