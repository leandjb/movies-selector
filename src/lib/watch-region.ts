import { TMDB_API } from "./metadata/tmdb";
import { LimitPolicy, limits, BoundedBodyReader, CancelScope } from "./limits";
import { RequestCoordinator } from "./request-coordinator";
import { KEYS, type StorageLike } from "./storage";

export interface WatchRegion {
  code: string;
  name: string;
}

export interface WatchRegionPolicyNavigator {
  languages?: readonly string[];
  language?: string;
  geolocation?: unknown;
}

export interface WatchRegionPolicyOptions {
  storage?: StorageLike | null;
  navigator?: WatchRegionPolicyNavigator | null;
  policy?: LimitPolicy;
}

type Json = Record<string, unknown>;
const isRecord = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const isRegionCode = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z]{2}$/.test(value);

export function normalizeWatchRegions(payload: unknown, policy: LimitPolicy = limits): WatchRegion[] {
  if (!isRecord(payload) || !Array.isArray(payload.results)) return [];
  const unique = new Map<string, WatchRegion>();

  for (const entry of payload.results) {
    if (!isRecord(entry) || typeof entry.english_name !== "string") continue;
    if (!isRegionCode(entry.iso_3166_1)) continue;
    const code = entry.iso_3166_1.toUpperCase();
    const name = entry.english_name.trim().replace(/\s+/g, " ").slice(0, policy.MAX_COUNTRY_NAME_CHARS);
    if (!name) continue;
    if (!unique.has(code)) unique.set(code, { code, name });
  }

  return [...unique.values()]
    .sort((left, right) => left.name.localeCompare(right.name, "en") || left.code.localeCompare(right.code))
    .slice(0, policy.MAX_COUNTRY_ROWS);
}

export const normalizeRegionPayload = normalizeWatchRegions;

export function watchRegionsUrl(key: string): string {
  const url = new URL(`${TMDB_API}/watch/providers/regions`);
  url.searchParams.set("api_key", key);
  return url.toString();
}

export const regionProvidersUrl = watchRegionsUrl;

export class WatchRegionPolicy {
  private readonly storage: StorageLike | null;
  private readonly navigator: WatchRegionPolicyNavigator | null;
  private readonly policy: LimitPolicy;

  constructor(
    options: WatchRegionPolicyOptions | StorageLike | null = null,
    navigator: WatchRegionPolicyNavigator | null = null,
    policy: LimitPolicy = limits,
  ) {
    if (options && "storage" in options) {
      this.storage = options.storage ?? null;
      this.navigator = options.navigator ?? null;
      this.policy = options.policy ?? policy;
    } else {
      this.storage = options as StorageLike | null;
      this.navigator = navigator;
      this.policy = policy;
    }
  }

  resolve(supported: readonly WatchRegion[]): string {
    const supportedByCode = new Set(supported.map((region) => region.code.toUpperCase()));
    const saved = this.readSaved();
    if (saved && supportedByCode.has(saved)) return saved;
    return "CO";
  }

  getRegion(supported: readonly WatchRegion[]): string {
    return this.resolve(supported);
  }

  persist(region: string): boolean {
    if (!/^[A-Z]{2}$/.test(region)) return false;
    try {
      this.storage?.setItem(KEYS.watchRegion, region);
      return true;
    } catch {
      return false;
    }
  }

  save(region: string): boolean {
    return this.persist(region);
  }

  private readSaved(): string {
    try {
      const raw = this.storage?.getItem(KEYS.watchRegion) ?? "";
      if (!/^[A-Za-z]{2}$/.test(raw)) return "";
      return raw.toUpperCase();
    } catch {
      return "";
    }
  }
}

export interface WatchRegionServiceOptions {
  fetch?: typeof fetch;
  tmdbKey?: string;
  policy?: LimitPolicy;
  cancelScope?: CancelScope;
  coordinator?: RequestCoordinator;
  navigator?: WatchRegionPolicyNavigator | null;
  storage?: StorageLike | null;
}

export class WatchRegionService {
  private cached: WatchRegion[] | null = null;
  private retryGeneration = 0;
  private readonly tmdbKey: string;
  private readonly policy: LimitPolicy;
  private readonly cancelScope: CancelScope;
  private readonly coordinator: RequestCoordinator;
  readonly regionPolicy: WatchRegionPolicy;

  constructor(options: WatchRegionServiceOptions = {}) {
    this.tmdbKey = options.tmdbKey ?? "";
    this.policy = options.policy ?? limits;
    this.cancelScope = options.cancelScope ?? new CancelScope(this.policy.REQUEST_TIMEOUT_MS);
    this.coordinator = options.coordinator ?? new RequestCoordinator({
      fetch: options.fetch,
      gapMs: 0,
      jitterMs: 0,
    });
    this.regionPolicy = new WatchRegionPolicy({
      storage: options.storage ?? null,
      navigator: options.navigator ?? null,
      policy: this.policy,
    });
  }

  async load(force = false): Promise<WatchRegion[]> {
    if (!force && this.cached !== null) return this.cached;
    if (!/^[0-9a-f]{32}$/i.test(this.tmdbKey)) return [];

    const baseKey = `watch-regions:${this.tmdbKey}`;
    const key = force ? `${baseKey}:retry:${++this.retryGeneration}` : baseKey;
    const token = this.coordinator.start("watch-regions");
    const scopeToken = this.cancelScope.start();
    const request = async (): Promise<WatchRegion[]> =>
      this.coordinator.submit<WatchRegion[]>({
        key,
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
          const response = await this.coordinator.fetch(watchRegionsUrl(this.tmdbKey), { signal: combined.signal });
          if (!response.ok) throw new Error(`region request failed: ${response.status}`);
          const payload = await new BoundedBodyReader(this.policy.MAX_TMDB_RESPONSE_BYTES, "watch_regions").json<unknown>(response);
          return normalizeWatchRegions(payload, this.policy);
        },
      });

    try {
      const regions = await request();
      this.cached = regions;
      return regions;
    } catch {
      return [];
    }
  }

  clearCache(): void {
    this.cached = null;
    this.coordinator.deleteCache(`watch-regions:${this.tmdbKey}`);
  }

  cancel(): void {
    this.cancelScope.cancel();
    this.coordinator.invalidate("watch-regions");
  }
}
