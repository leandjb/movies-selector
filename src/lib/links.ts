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
