import type { createBoard } from "./board";
import type { TmdbTitleCandidate } from "./metadata/tmdb";
import { RequestCoordinator, type RequestToken } from "./request-coordinator";

export type BoardSearchOutcome =
  | { kind: "added"; imdbId: string }
  | { kind: "duplicate"; imdbId: string }
  | { kind: "full" }
  | { kind: "no-imdb" }
  | { kind: "keyless" }
  | { kind: "failed" };

export interface BoardSearchResolver {
  tmdbEnabled: boolean;
  resolveImdbId(
    mediaType: "movie" | "tv",
    tmdbId: number,
    priority?: "interactive" | "background",
    token?: RequestToken,
  ): Promise<string | null>;
}

export interface BoardSearchBridgeOptions {
  board: ReturnType<typeof createBoard>;
  resolver: BoardSearchResolver;
  coordinator?: RequestCoordinator;
}

export class BoardSearchBridge {
  private readonly board: ReturnType<typeof createBoard>;
  private readonly resolver: BoardSearchResolver;
  private readonly coordinator?: RequestCoordinator;
  private readonly activeSelections = new Map<string, Promise<BoardSearchOutcome>>();
  private generation = 0;

  constructor(options: BoardSearchBridgeOptions) {
    this.board = options.board;
    this.resolver = options.resolver;
    this.coordinator = options.coordinator;
  }

  select(candidate: TmdbTitleCandidate): Promise<BoardSearchOutcome> {
    const key = `${candidate.mediaType}-${candidate.tmdbId}`;
    const active = this.activeSelections.get(key);
    if (active) return active;

    const generation = ++this.generation;
    const token = this.coordinator?.start("title-search-selection");
    const work = this.resolve(candidate, generation, token);
    this.activeSelections.set(key, work);
    void work.finally(() => {
      if (this.activeSelections.get(key) === work) this.activeSelections.delete(key);
    });
    return work;
  }

  cancel(): void {
    this.generation += 1;
    this.coordinator?.invalidate("title-search-selection");
    this.activeSelections.clear();
  }

  private async resolve(
    candidate: TmdbTitleCandidate,
    generation: number,
    token?: RequestToken,
  ): Promise<BoardSearchOutcome> {
    if (this.board.isFull()) return { kind: "full" };
    if (!this.resolver.tmdbEnabled) return { kind: "keyless" };

    try {
      const imdbId = token
        ? await this.resolver.resolveImdbId(candidate.mediaType, candidate.tmdbId, "interactive", token)
        : await this.resolver.resolveImdbId(candidate.mediaType, candidate.tmdbId);
      if (generation !== this.generation) return { kind: "failed" };
      if (imdbId === null) return { kind: "no-imdb" };
      if (this.board.hasId(imdbId)) return { kind: "duplicate", imdbId };

      const summary = this.board.addIds([imdbId], 0);
      if (summary.duplicates > 0) return { kind: "duplicate", imdbId };
      if (summary.skipped > 0 || summary.addedIds.length === 0) return { kind: "full" };
      return { kind: "added", imdbId };
    } catch {
      return { kind: "failed" };
    }
  }
}
