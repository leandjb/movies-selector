/**
 * IMDb link and id parsing (no DOM).
 *
 * Accepts locale-prefixed paths (`/it/title/`, `/pt-br/title/`) and canonical
 * paths (`/title/`). Bare `tt` ids are intentionally rejected: a real link is required.
 */

const LINK_SOURCE = String.raw`imdb\.com\/(?:[^\/\s]+\/)?title\/(tt\d{7,10})`;
const ID_RE = /^tt\d{7,10}$/;

/** True when `value` is an IMDb title id (`tt` followed by 7 to 10 digits). */
export function isImdbId(value: unknown): value is string {
  return typeof value === "string" && ID_RE.test(value);
}

/** Every IMDb title id found in `text`, in order of appearance (duplicates kept). */
export function extractImdbIds(text: string): string[] {
  if (!text || typeof text !== "string") return [];
  return [...text.matchAll(new RegExp(LINK_SOURCE, "gi"))].map((m) => m[1]!);
}

export function imdbTitleUrl(id: string): string {
  return `https://www.imdb.com/title/${id}/`;
}

export type TmdbType = "movie" | "tv";

export type TitleRef = { kind: "imdb"; id: string } | { kind: "tmdb"; type: TmdbType; id: number };

export type TmdbRef = Extract<TitleRef, { kind: "tmdb" }>;

const TMDB_SOURCE = String.raw`(?<![a-z0-9-])themoviedb\.org\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(movie|tv)\/(\d+)`;
const TMDB_PARAM_RE = /^(movie|tv)-(\d+)$/;

/**
 * Every IMDb or TMDB title reference found in `text`, in order of appearance
 * (duplicates kept). TMDB links accept a locale segment, a slug, a query and a fragment.
 */
export function parseTitleRefs(text: string): TitleRef[] {
  if (!text || typeof text !== "string") return [];
  const combined = new RegExp(`${LINK_SOURCE}|${TMDB_SOURCE}`, "gi");
  const refs: TitleRef[] = [];
  for (const m of text.matchAll(combined)) {
    if (m[1]) refs.push({ kind: "imdb", id: m[1] });
    else refs.push({ kind: "tmdb", type: m[2]!.toLowerCase() as TmdbType, id: Number(m[3]) });
  }
  return refs;
}

/** Parses the details page `tmdb` parameter (`movie-278`, `tv-1396`); null when malformed. */
export function parseTmdbParam(value: unknown): TmdbRef | null {
  if (typeof value !== "string") return null;
  const m = TMDB_PARAM_RE.exec(value);
  return m ? { kind: "tmdb", type: m[1] as TmdbType, id: Number(m[2]) } : null;
}

/** Shown wherever a TMDB link meets a build without a valid TMDB key. */
export const TMDB_KEYLESS_MESSAGE = "TMDB links need a TMDB key, and this build has none.";
