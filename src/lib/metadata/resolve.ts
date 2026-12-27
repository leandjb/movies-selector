import type { Details, MediaType } from "../types";
import {
  BoundedBodyReader,
  LimitError,
  limits,
  MAX_RETRIES_PER_SOURCE as CENTRAL_MAX_RETRIES_PER_SOURCE,
  MAX_REQUESTS_PER_MOVIE as CENTRAL_MAX_REQUESTS_PER_MOVIE,
  REQUEST_TIMEOUT_MS as CENTRAL_REQUEST_TIMEOUT_MS,
} from "../limits";
import {
  RequestCoordinator,
  type RequestPriority,
  type RequestToken,
} from "../request-coordinator";
import { normalizeSuggestion, transportUrl } from "./imdb";
import {
  detailsUrl,
  externalIdsUrl,
  findUrl,
  normalizeDetails,
  normalizeExternalIds,
  normalizeFind,
  normalizeTitleSearchResults,
  titleSearchUrl,
  type TmdbDetails,
  type TmdbSummary,
} from "./tmdb";

/**
 * Metadata resolution: TMDB first, IMDb's suggestion endpoint through a fixed CORS transport.
 *
 * Request budget per movie: TMDB at most 2 requests + IMDb at most 2 = 4. A 429 is retried once,
 * honoring `Retry-After` (capped) or else a jittered exponential backoff. Other failures are not
 * retried. No arbitrary upstream or proxy host is accepted.
 */

export const REQUEST_TIMEOUT_MS = CENTRAL_REQUEST_TIMEOUT_MS;
export const RETRY_AFTER_CAP_MS = limits.RETRY_AFTER_CAP_MS;
export const BACKOFF_BASE_MS = limits.REQUEST_BACKOFF_BASE_MS;
export const BACKOFF_CAP_MS = limits.REQUEST_BACKOFF_CAP_MS;
export const BACKOFF_JITTER_MS = limits.REQUEST_BACKOFF_JITTER_MS;
export const MAX_RETRIES_PER_SOURCE = CENTRAL_MAX_RETRIES_PER_SOURCE;
export const MAX_REQUESTS_PER_MOVIE = CENTRAL_MAX_REQUESTS_PER_MOVIE;
const metadataReader = new BoundedBodyReader(limits.MAX_TMDB_RESPONSE_BYTES, "metadata");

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
  coordinator?: RequestCoordinator;
}

class ResolverHttpError extends SourceError {
  constructor(message: string, readonly status: number, readonly retryAfter: number | null) {
    super(message, status);
  }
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
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const random = options.random ?? Math.random;
  const tmdbKey = options.tmdbKey.trim();
  const tmdbEnabled = tmdbKey !== "";
  const coordinator = options.coordinator ?? new RequestCoordinator({
    fetch: options.fetch,
    sleep,
    random,
    gapMs: 0,
    jitterMs: 0,
  });

  const backoff = (attempt: number) => Math.min(BACKOFF_BASE_MS * 2 ** attempt, BACKOFF_CAP_MS) + random() * BACKOFF_JITTER_MS;

  function mergeSignal(coordinatorSignal: AbortSignal, externalSignal?: AbortSignal): AbortSignal {
    if (!externalSignal) return coordinatorSignal;
    const controller = new AbortController();
    const abort = () => controller.abort();
    coordinatorSignal.addEventListener("abort", abort, { once: true });
    externalSignal.addEventListener("abort", abort, { once: true });
    if (coordinatorSignal.aborted || externalSignal.aborted) controller.abort();
    return controller.signal;
  }

  /** GET JSON with the 429 retry rule. Anything else that is not a 2xx fails at once. */
  async function getJson(
    url: string,
    init: RequestInit = {},
    externalSignal?: AbortSignal,
    priority: RequestPriority = "background",
    token?: RequestToken,
  ): Promise<unknown> {
    return coordinator.submit<unknown>({
      key: `http:${url}:${init.credentials ?? ""}`,
      priority,
      token,
      retries: MAX_RETRIES_PER_SOURCE,
      shouldRetry: (error) => error instanceof ResolverHttpError && error.status === 429,
      retryDelayMs: (error, attempt) => {
        if (error instanceof ResolverHttpError) {
          return error.retryAfter === null
            ? backoff(attempt)
            : Math.min(error.retryAfter, RETRY_AFTER_CAP_MS);
        }
        return 0;
      },
      execute: async (coordinatorSignal) => {
        let res: Response;
        try {
          res = await coordinator.fetch(url, {
            ...init,
            signal: mergeSignal(coordinatorSignal, externalSignal),
          });
        } catch (err) {
          if (externalSignal?.aborted || coordinatorSignal.aborted) throw new DOMException("request cancelled", "AbortError");
          throw new SourceError(err instanceof Error ? err.message : "network error");
        }
        if (res.status === 429) {
          throw new ResolverHttpError(
            `${new URL(url).hostname} responded 429`,
            res.status,
            retryAfterMs(res),
          );
        }
        if (!res.ok) throw new SourceError(`${new URL(url).hostname} responded ${res.status}`, res.status);
        try {
          return await metadataReader.readJson(res);
        } catch (error) {
          if (error instanceof LimitError) throw new SourceError(`${new URL(url).hostname} metadata response exceeds the size limit`);
          throw new SourceError(`${new URL(url).hostname} returned invalid JSON`);
        }
      },
    });
  }

  function requireTmdb(): void {
    if (!tmdbEnabled) throw new SourceError("TMDB is not configured");
  }

  /** TMDB lookup by IMDb id. Rejects on an empty result. */
  async function resolveTmdb(
    imdbId: string,
    priority: RequestPriority = "background",
    token?: RequestToken,
  ): Promise<TmdbSummary> {
    requireTmdb();
    const found = normalizeFind(await getJson(findUrl(imdbId, tmdbKey), {}, undefined, priority, token));
    if (!found) throw new SourceError("TMDB has no match");
    return found;
  }

  async function fetchImdb(
    imdbId: string,
    priority: RequestPriority = "background",
    token?: RequestToken,
  ): Promise<Details> {
    const details = normalizeSuggestion(
      imdbId,
      await getJson(transportUrl(imdbId), { credentials: "omit" }, undefined, priority, token),
    );
    if (!details) throw new SourceError("IMDb returned no usable data");
    return details;
  }

  /** TMDB first; IMDb only after a TMDB failure (or when the build has no key). */
  async function resolve(
    imdbId: string,
    priority: RequestPriority = "background",
    token?: RequestToken,
  ): Promise<Details> {
    if (tmdbEnabled) {
      try {
        return await resolveTmdb(imdbId, priority, token);
      } catch {
        /* fall through to the IMDb fallback */
      }
    }
    return fetchImdb(imdbId, priority, token);
  }

  async function fetchTmdbDetails(
    type: MediaType,
    tmdbId: number,
    priority: RequestPriority = "interactive",
    token?: RequestToken,
  ): Promise<TmdbDetails> {
    requireTmdb();
    const details = normalizeDetails(
      await getJson(detailsUrl(type, tmdbId, tmdbKey), {}, undefined, priority, token),
      type,
    );
    if (!details) throw new SourceError("TMDB returned no usable details");
    return details;
  }

  /** One request: the IMDb id of a TMDB title, or `null` when TMDB holds none. Rejects on failure. */
  async function resolveImdbId(
    type: MediaType,
    tmdbId: number,
    priority: RequestPriority = "interactive",
    token?: RequestToken,
  ): Promise<string | null> {
    requireTmdb();
    return normalizeExternalIds(
      await getJson(externalIdsUrl(type, tmdbId, tmdbKey), {}, undefined, priority, token),
    );
  }

  async function searchTitles(
    query: string,
    signal?: AbortSignal,
    language?: string,
    priority: RequestPriority = "interactive",
    token?: RequestToken,
  ) {
    requireTmdb();
    return normalizeTitleSearchResults(
      await getJson(titleSearchUrl(query, tmdbKey, language), {}, signal, priority, token),
    );
  }

  return { tmdbEnabled, resolve, resolveImdbId, resolveTmdb, fetchImdb, fetchTmdbDetails, searchTitles };
}

export type Resolver = ReturnType<typeof createResolver>;
