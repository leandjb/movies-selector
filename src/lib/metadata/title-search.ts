import { CancelScope, LimitPolicy, LimitError, limits } from "../limits";
import { createResolver, type Resolver } from "./resolve";
import { normalizeTitleSearchQuery, type TmdbTitleCandidate } from "./tmdb";
import { RequestCoordinator } from "../request-coordinator";

export interface TmdbTitleSearchOptions {
  resolver?: Resolver;
  fetch?: typeof fetch;
  tmdbKey?: string;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  limitPolicy?: LimitPolicy;
  cancelScope?: CancelScope;
  coordinator?: RequestCoordinator;
  language?: string;
}

export class TitleSearchError extends Error {
  constructor(
    readonly code: "keyless" | "query-too-short" | "request-failed",
    message: string,
  ) {
    super(message);
    this.name = "TitleSearchError";
  }
}

/** Bounded TMDB title lookup with one active dialog request. */
export class TmdbTitleSearchService {
  readonly tmdbEnabled: boolean;
  private readonly resolver: Resolver;
  private readonly scope: CancelScope;
  private readonly policy: LimitPolicy;
  private readonly coordinator: RequestCoordinator;
  private readonly language?: string;
  private activeQuery: string | null = null;
  private activeRequest: Promise<TmdbTitleCandidate[]> | null = null;

  constructor(options: TmdbTitleSearchOptions = {}) {
    this.policy = options.limitPolicy ?? limits;
    this.scope = options.cancelScope ?? new CancelScope(this.policy.REQUEST_TIMEOUT_MS);
    this.coordinator = options.coordinator ?? new RequestCoordinator({
      fetch: options.fetch,
      sleep: options.sleep,
      random: options.random,
      gapMs: 0,
      jitterMs: 0,
    });
    this.resolver = options.resolver ?? createResolver({
      fetch: options.fetch,
      tmdbKey: options.tmdbKey ?? "",
      sleep: options.sleep,
      random: options.random,
      coordinator: this.coordinator,
    });
    this.tmdbEnabled = this.resolver.tmdbEnabled;
    this.language = options.language;
  }

  cancel(): void {
    this.scope.cancel();
    this.coordinator.invalidate("title-search");
    this.activeQuery = null;
    this.activeRequest = null;
  }

  async search(raw: unknown): Promise<TmdbTitleCandidate[]> {
    if (!this.tmdbEnabled) {
      throw new TitleSearchError("keyless", "Title search is unavailable without a TMDB key.");
    }

    let query: string;
    try {
      query = normalizeTitleSearchQuery(raw, this.policy);
    } catch (error) {
      throw error instanceof LimitError ? error : new TitleSearchError("request-failed", "Could not validate the title search.");
    }
    if (query.length < 2) {
      throw new TitleSearchError("query-too-short", "Enter at least two characters to search.");
    }

    if (this.activeQuery === query && this.activeRequest !== null) {
      return this.activeRequest;
    }

    this.activeQuery = query;
    const token = this.coordinator.start("title-search");
    const request = this.scope.run((signal) =>
      this.resolver.searchTitles(
        query,
        signal,
        this.language,
        "interactive",
        token,
      ),
    );
    this.activeRequest = request;

    try {
      return await request;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new TitleSearchError("request-failed", "Could not search TMDB. Try again.");
    } finally {
      if (this.activeRequest === request) {
        this.activeQuery = null;
        this.activeRequest = null;
      }
    }
  }
}
