import { TMDB_API, tmdbPageUrl } from "./metadata/tmdb";
import type { MediaType } from "./types";
import { BoundedBodyReader, CancelScope, LimitPolicy, limits } from "./limits";
import { RequestCoordinator } from "./request-coordinator";

export interface WatchProvider {
  id: number;
  name: string;
  linkUrl: string;
}

export interface WatchAvailability {
  streaming: WatchProvider[];
  rent: WatchProvider[];
  linkUrl: string | null;
}

type Json = Record<string, unknown>;
const isRecord = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

export function watchProvidersUrl(type: MediaType, tmdbId: number, key: string): string {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) throw new Error("invalid TMDB title id");
  const url = new URL(`${TMDB_API}/${type}/${tmdbId}/watch/providers`);
  url.searchParams.set("api_key", key);
  return url.toString();
}

export const providerAvailabilityUrl = watchProvidersUrl;

function normalizeCategory(
  value: unknown,
  linkUrl: string,
  policy: LimitPolicy,
): WatchProvider[] {
  if (!Array.isArray(value)) return [];
  const unique = new Map<string, WatchProvider>();

  for (const entry of value) {
    if (!isRecord(entry)) continue;
    if (typeof entry.provider_id !== "number" || !Number.isInteger(entry.provider_id) || entry.provider_id <= 0) continue;
    if (typeof entry.provider_name !== "string") continue;
    const name = entry.provider_name.trim().replace(/\s+/g, " ").slice(0, policy.MAX_PROVIDER_NAME_CHARS);
    if (!name) continue;
    const key = `${entry.provider_id}:${name.toLowerCase()}`;
    if (!unique.has(key)) unique.set(key, { id: entry.provider_id, name, linkUrl });
  }

  return [...unique.values()]
    .sort((left, right) => left.name.localeCompare(right.name, "en") || left.id - right.id)
    .slice(0, policy.MAX_PROVIDERS_PER_CATEGORY);
}

export function normalizeWatchProviders(
  payload: unknown,
  country: string,
  policy: LimitPolicy = limits,
): WatchAvailability {
  if (!isRecord(payload) || !isRecord(payload.results)) {
    return { streaming: [], rent: [], linkUrl: null };
  }
  const code = /^[A-Z]{2}$/.test(country) ? country : "";
  if (!code || !isRecord(payload.results[code])) {
    return { streaming: [], rent: [], linkUrl: null };
  }
  const result = payload.results[code];
  const rawLink = typeof result.link === "string" ? result.link.trim() : "";
  const linkUrl = /^https:\/\/www\.themoviedb\.org\/\S+$/u.test(rawLink) ? rawLink : null;
  const categoryLink = linkUrl ?? "";
  return {
    streaming: normalizeCategory(result.flatrate, categoryLink, policy),
    rent: normalizeCategory(result.rent, categoryLink, policy),
    linkUrl,
  };
}

export const normalizeProviderAvailability = normalizeWatchProviders;

export interface WatchProviderServiceOptions {
  fetch?: typeof fetch;
  tmdbKey?: string;
  policy?: LimitPolicy;
  cancelScope?: CancelScope;
  coordinator?: RequestCoordinator;
}

export class WatchProviderService {
  private readonly tmdbKey: string;
  private readonly policy: LimitPolicy;
  private readonly cancelScope: CancelScope;
  private readonly coordinator: RequestCoordinator;
  private readonly snapshotCache = new Map<string, unknown>();
  private readonly availabilityCache = new Map<string, WatchAvailability>();
  private readonly pendingRequests = new Set<string>();
  private activeRequestKey: string | null = null;
  private activeToken: ReturnType<RequestCoordinator["start"]> | null = null;
  private activeScopeToken: ReturnType<CancelScope["start"]> | null = null;

  constructor(options: WatchProviderServiceOptions = {}) {
    this.tmdbKey = options.tmdbKey ?? "";
    this.policy = options.policy ?? limits;
    this.cancelScope = options.cancelScope ?? new CancelScope(this.policy.REQUEST_TIMEOUT_MS);
    this.coordinator = options.coordinator ?? new RequestCoordinator({
      fetch: options.fetch,
      gapMs: 0,
      jitterMs: 0,
    });
  }

  async load(type: MediaType, tmdbId: number, country: string): Promise<WatchAvailability> {
    if (!/^[0-9a-f]{32}$/i.test(this.tmdbKey)) {
      return { streaming: [], rent: [], linkUrl: null };
    }
    if (!/^[A-Z]{2}$/.test(country)) {
      return { streaming: [], rent: [], linkUrl: null };
    }
    if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
      return { streaming: [], rent: [], linkUrl: null };
    }

    const titleKey = `provider:${type}:${tmdbId}`;
    const availabilityKey = `${titleKey}:${country}`;
    const cached = this.availabilityCache.get(availabilityKey);
    if (cached) return cached;

    const snapshot = this.snapshotCache.get(titleKey);
    if (snapshot !== undefined) {
      return this.normalizeAndCache(titleKey, availabilityKey, snapshot, type, tmdbId, country);
    }

    const requestKey = `${titleKey}:${country}`;
    const samePendingRequest = this.pendingRequests.has(titleKey) && this.activeRequestKey === requestKey;
    const token = samePendingRequest
      ? this.activeToken!
      : this.coordinator.start("watch-providers");
    if (!samePendingRequest) {
      if (this.pendingRequests.has(titleKey)) {
        this.coordinator.cancel(titleKey);
      }
      this.activeRequestKey = requestKey;
      this.activeToken = token;
      this.activeScopeToken = this.cancelScope.start();
    }
    this.pendingRequests.add(titleKey);
    const scopeToken = this.activeScopeToken!;
    try {
      const payload = await this.coordinator.submit<unknown>({
      key: titleKey,
      priority: "interactive",
      token,
      retries: 1,
      shouldRetry: () => true,
      execute: async (signal) => {
        const combined = new AbortController();
        const abort = () => combined.abort();
        signal.addEventListener("abort", abort, { once: true });
        scopeToken.signal.addEventListener("abort", abort, { once: true });
        if (signal.aborted || scopeToken.signal.aborted) combined.abort();
        const response = await this.coordinator.fetch(watchProvidersUrl(type, tmdbId, this.tmdbKey), { signal: combined.signal });
        if (!response.ok) throw new Error(`provider request failed: ${response.status}`);
        return await new BoundedBodyReader(
          this.policy.MAX_TMDB_RESPONSE_BYTES,
          "watch_providers",
        ).json<unknown>(response);
      },
      });
      this.storeSnapshot(titleKey, payload);
      return this.normalizeAndCache(titleKey, availabilityKey, payload, type, tmdbId, country);
    } finally {
      this.pendingRequests.delete(titleKey);
      if (this.activeRequestKey === requestKey) {
        this.activeRequestKey = null;
        this.activeToken = null;
        this.activeScopeToken = null;
      }
    }
  }

  private storeSnapshot(titleKey: string, payload: unknown): void {
    this.snapshotCache.set(titleKey, payload);
    while (this.snapshotCache.size > this.policy.MAX_REQUEST_CACHE_ENTRIES) {
      const oldest = this.snapshotCache.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      this.snapshotCache.delete(oldest);
    }
  }

  private normalizeAndCache(
    titleKey: string,
    availabilityKey: string,
    payload: unknown,
    type: MediaType,
    tmdbId: number,
    country: string,
  ): WatchAvailability {
    const availability = normalizeWatchProviders(payload, country, this.policy);
    const fallback = tmdbPageUrl(type, tmdbId);
    const complete: WatchAvailability = {
      streaming: availability.streaming.map((provider) => ({
        ...provider,
        linkUrl: availability.linkUrl ?? fallback,
      })),
      rent: availability.rent.map((provider) => ({
        ...provider,
        linkUrl: availability.linkUrl ?? fallback,
      })),
      linkUrl: availability.linkUrl ?? fallback,
    };
    this.storeSnapshot(titleKey, payload);
    this.availabilityCache.set(availabilityKey, complete);
    while (this.availabilityCache.size > this.policy.MAX_REQUEST_CACHE_ENTRIES) {
      const oldest = this.availabilityCache.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      this.availabilityCache.delete(oldest);
    }
    return complete;
  }

  clearCache(): void {
    this.snapshotCache.clear();
    this.availabilityCache.clear();
    this.pendingRequests.clear();
    this.activeRequestKey = null;
    this.activeToken = null;
    this.activeScopeToken = null;
    this.coordinator.clearCache();
  }

  cancel(): void {
    for (const titleKey of [...this.pendingRequests]) {
      this.coordinator.cancel(titleKey);
    }
    this.pendingRequests.clear();
    this.activeRequestKey = null;
    this.activeToken = null;
    this.activeScopeToken = null;
    this.cancelScope.cancel();
    this.coordinator.invalidate("watch-providers");
  }
}
