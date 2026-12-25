import type { Details } from "../types";

/** IMDb suggestion endpoint: title, year, and poster only (it carries no score). */

export const IMDB_SUGGESTION_HOST = "v3.sg.media-imdb.com";
export const CORS_TRANSPORT_ORIGIN = "https://proxy.cors.dev";

export const suggestionUrl = (id: string): string =>
  `https://${IMDB_SUGGESTION_HOST}/suggestion/x/${encodeURIComponent(id)}.json`;

export const transportUrl = (id: string): string =>
  `${CORS_TRANSPORT_ORIGIN}/${suggestionUrl(id)}`;

type Json = Record<string, unknown>;
const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null;

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** `{ d: [{ id, l, y, i: { imageUrl } }] }` to details; `null` when nothing usable is present. */
export function normalizeSuggestion(id: string, payload: unknown): Details | null {
  if (!isRecord(payload) || !Array.isArray(payload.d)) return null;
  const entries = payload.d.filter(isRecord);
  const entry = entries.find((e) => e.id === id) ?? entries[0];
  if (!entry) return null;
  const poster = isRecord(entry.i) ? entry.i.imageUrl : entry.i;
  const details: Details = {
    source: "imdb",
    title: typeof entry.l === "string" && entry.l !== "" ? entry.l : null,
    year: toNum(entry.y),
    posterUrl: typeof poster === "string" && poster !== "" ? poster : null,
  };
  return details.title || details.posterUrl || details.year !== null ? details : null;
}
