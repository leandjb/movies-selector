import type { Details, MediaType } from "../types";
import { normalizeSuggestion, transportUrl } from "./imdb";
import {
  detailsUrl,
  externalIdsUrl,
  findUrl,
  normalizeDetails,
  normalizeExternalIds,
  normalizeFind, type TmdbDetails,
  type TmdbSummary,
} from "./tmdb";

/**
 * Metadata resolution: TMDB first, IMDb's suggestion endpoint through a fixed CORS transport.
 *
 * Request budget per movie: TMDB at most 2 requests + IMDb at most 2 = 4. A 429 is retried once,
 * honoring `Retry-After` (capped) or else a jittered exponential backoff. Other failures are not
 * retried. No arbitrary upstream or proxy host is accepted.
 */

export const REQUEST_TIMEOUT_MS = 10_000;
export const RETRY_AFTER_CAP_MS = 15_000;
export const BACKOFF_BASE_MS = 1500;
export const BACKOFF_CAP_MS = 6000;
export const BACKOFF_JITTER_MS = 500;
export const MAX_RETRIES_PER_SOURCE = 1;
export const MAX_REQUESTS_PER_MOVIE = 2 * (1 + MAX_RETRIES_PER_SOURCE);

export class SourceError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "SourceError";
  }
}

export interface ResolverOptions {
  fetch?: typeof fetch;
  tmdbKey: string;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

/** `Retry-After` is delta-seconds or an HTTP date; `null` when absent or unparseable. */
function retryAfterMs(res: Response): number | null {
  const raw = res.headers.get("Retry-After");
  if (raw === null) return null;
  const seconds = Number(raw.trim());
  if (raw.trim() !== "" && Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const at = Date.parse(raw);
  return Number.isFinite(at) ? Math.max(0, at - Date.now()) : null;
}

export function createResolver(options: ResolverOptions) {
  const doFetch: typeof fetch = options.fetch ?? ((...args) => globalThis.fetch(...args));
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const random = options.random ?? Math.random;
  const tmdbKey = options.tmdbKey.trim();
  const tmdbEnabled = tmdbKey !== "";

  const backoff = (attempt: number) => Math.min(BACKOFF_BASE_MS * 2 ** attempt, BACKOFF_CAP_MS) + random() * BACKOFF_JITTER_MS;

  async function timedFetch(url: string, init: RequestInit = {}): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await doFetch(url, { ...init, signal: controller.signal });
    } catch (err) {
      throw new SourceError(err instanceof Error ? err.message : "network error");
    } finally {
      clearTimeout(timer);
    }
  }

  /** GET JSON with the 429 retry rule. Anything else that is not a 2xx fails at once. */
  async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
    for (let attempt = 0; ; attempt += 1) {
      const res = await timedFetch(url, init);
      if (res.status === 429 && attempt < MAX_RETRIES_PER_SOURCE) {
        const hint = retryAfterMs(res);
        await sleep(hint === null ? backoff(attempt) : Math.min(hint, RETRY_AFTER_CAP_MS));
        continue;
      }
      if (!res.ok) throw new SourceError(`${new URL(url).hostname} responded ${res.status}`, res.status);
      try {
        return await res.json();
      } catch {
        throw new SourceError(`${new URL(url).hostname} returned invalid JSON`);
      }
    }
  }

  function requireTmdb(): void {
    if (!tmdbEnabled) throw new SourceError("TMDB is not configured");
  }

  /** TMDB lookup by IMDb id. Rejects on an empty result. */
  async function resolveTmdb(imdbId: string): Promise<TmdbSummary> {
    requireTmdb();
    const found = normalizeFind(await getJson(findUrl(imdbId, tmdbKey)));
    if (!found) throw new SourceError("TMDB has no match");
    return found;
  }

  async function fetchImdb(imdbId: string): Promise<Details> {
    const details = normalizeSuggestion(imdbId, await getJson(transportUrl(imdbId), { credentials: "omit" }));
    if (!details) throw new SourceError("IMDb returned no usable data");
    return details;
  }

  /** TMDB first; IMDb only after a TMDB failure (or when the build has no key). */
  async function resolve(imdbId: string): Promise<Details> {
    if (tmdbEnabled) {
      try {
        return await resolveTmdb(imdbId);
      } catch {
        /* fall through to the IMDb fallback */
      }
    }
    return fetchImdb(imdbId);
  }

  async function fetchTmdbDetails(type: MediaType, tmdbId: number): Promise<TmdbDetails> {
    requireTmdb();
    const details = normalizeDetails(await getJson(detailsUrl(type, tmdbId, tmdbKey)), type);
    if (!details) throw new SourceError("TMDB returned no usable details");
    return details;
  }

  /** One request: the IMDb id of a TMDB title, or `null` when TMDB holds none. Rejects on failure. */
  async function resolveImdbId(type: MediaType, tmdbId: number): Promise<string | null> {
    requireTmdb();
    return normalizeExternalIds(await getJson(externalIdsUrl(type, tmdbId, tmdbKey)));
  }

  return { tmdbEnabled, resolve, resolveImdbId, resolveTmdb, fetchImdb, fetchTmdbDetails };
}

export type Resolver = ReturnType<typeof createResolver>;
