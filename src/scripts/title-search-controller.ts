import { CancelScope, LimitError } from "../lib/limits";
import type { TmdbTitleCandidate } from "../lib/metadata/tmdb";
import { TitleSearchError } from "../lib/metadata/title-search";

export type TitleSearchState =
  | { kind: "idle" }
  | { kind: "loading"; query: string }
  | { kind: "results"; query: string; results: TmdbTitleCandidate[] }
  | { kind: "empty"; query: string }
  | { kind: "error"; message: string }
  | { kind: "resolving-result"; candidate: TmdbTitleCandidate };

export interface TitleSearchService {
  search(raw: unknown): Promise<TmdbTitleCandidate[]>;
  cancel(): void;
}

export interface TitleSearchControllerOptions {
  service: TitleSearchService;
  cancelScope?: CancelScope;
}

export class TitleSearchController {
  private currentState: TitleSearchState = { kind: "idle" };
  private readonly service: TitleSearchService;
  private readonly cancelScope: CancelScope;
  private generation = 0;
  private readonly listeners = new Set<(state: TitleSearchState) => void>();

  constructor(options: TitleSearchControllerOptions) {
    this.service = options.service;
    this.cancelScope = options.cancelScope ?? new CancelScope();
  }

  get state(): TitleSearchState {
    return this.currentState;
  }

  subscribe(listener: (state: TitleSearchState) => void): () => void {
    this.listeners.add(listener);
    listener(this.currentState);
    return () => this.listeners.delete(listener);
  }

  private setState(state: TitleSearchState): void {
    this.currentState = state;
    for (const listener of this.listeners) listener(state);
  }

  async search(raw: unknown): Promise<void> {
    const query = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
    const generation = ++this.generation;
    this.setState({ kind: "loading", query });

    try {
      const results = await this.service.search(query);
      if (generation !== this.generation) return;
      this.setState(results.length === 0
        ? { kind: "empty", query }
        : { kind: "results", query, results });
    } catch (error) {
      if (generation !== this.generation) return;
      if (error instanceof DOMException && error.name === "AbortError") {
        this.setState({ kind: "idle" });
        return;
      }
      if (error instanceof LimitError) {
        this.setState({ kind: "error", message: "Enter a shorter name." });
        return;
      }
      if (error instanceof TitleSearchError) {
        if (error.code === "keyless") {
          this.setState({ kind: "error", message: "Title search is unavailable. Paste an IMDb link or import a gist." });
        } else if (error.code === "query-too-short") {
          this.setState({ kind: "error", message: "Enter at least two characters." });
        } else {
          this.setState({ kind: "error", message: "Search did not load. Try again." });
        }
        return;
      }
      this.setState({ kind: "error", message: "Search did not load. Try again." });
    }
  }

  beginResolving(candidate: TmdbTitleCandidate): void {
    this.setState({ kind: "resolving-result", candidate });
  }

  finishResolving(): void {
    this.setState({ kind: "idle" });
  }

  cancel(): void {
    this.generation += 1;
    this.cancelScope.cancel();
    this.service.cancel();
    this.setState({ kind: "idle" });
  }
}
