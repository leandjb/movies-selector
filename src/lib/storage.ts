import type { MediaType, MetadataSource, Movie, VoteState } from "./types";
import { limits } from "./limits";
import { PREQUEL_SEED_MARKER } from "./seed";

/** Storage keys stay on `.v1` so boards saved by the vanilla version keep loading (design D5). */
export const KEYS = {
  board: "shortlistBoard.v1",
  votes: "movieVotes.v1",
  gistUser: "gistUser.v1",
  watchRegion: "watchRegion.v1",
  seed: "shortlistSeed.v1",
} as const;

export const DEFAULT_BUDGET = limits.DEFAULT_VOTE_BUDGET;
export const MIN_BUDGET = limits.MIN_VOTE_BUDGET;
export const MAX_BUDGET = limits.MAX_VOTE_BUDGET;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function normalizeMovie(value: unknown): Movie | null {
  if (!isRecord(value) || typeof value.id !== "string" || value.id.length === 0 || value.id.length > limits.MAX_STORED_ID_CHARS) return null;
  const title = typeof value.title === "string" && value.title.length <= limits.MAX_STORED_TITLE_CHARS ? value.title : null;
  const year = typeof value.year === "number" ? value.year : null;
  const rating = typeof value.rating === "number" ? value.rating : null;
  const posterUrl =
    typeof value.posterUrl === "string" && value.posterUrl.length <= limits.MAX_STORED_POSTER_URL_CHARS ? value.posterUrl : null;
  const hasData = title !== null || posterUrl !== null || year !== null || rating !== null;
  const status = value.status === "ready" || value.status === "loading" ? value.status : hasData && value.status !== "error" ? "ready" : "error";
  const movie: Movie = { id: value.id, title, year, rating, posterUrl, status };
  if (value.source === "tmdb" || value.source === "imdb") movie.source = value.source as MetadataSource;
  if (typeof value.tmdbId === "number") movie.tmdbId = value.tmdbId;
  if (value.mediaType === "movie" || value.mediaType === "tv") movie.mediaType = value.mediaType as MediaType;
  return movie;
}

export type VoteBudgetMigration = "legacy" | "invalid" | null;
export interface NormalizedVotes {
  state: VoteState;
  migration: VoteBudgetMigration;
}

export class StorageNormalizer {
  constructor(private readonly policy = limits) {}

  normalizeBoard(raw: string | null): Movie[] {
    if (raw === null || raw.length > this.policy.MAX_STORAGE_PAYLOAD_CHARS) return [];
    const parsed = parseJson(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeMovie)
      .filter((movie): movie is Movie => movie !== null)
      .slice(0, this.policy.MAX_CARDS);
  }

  normalizeVotesDetailed(raw: string | null, boardIds?: readonly string[]): NormalizedVotes {
    if (raw === null || raw.length > this.policy.MAX_STORAGE_PAYLOAD_CHARS) {
      return { state: { budget: this.policy.DEFAULT_VOTE_BUDGET, byId: {} }, migration: "invalid" };
    }
    const parsed = parseJson(raw);
    if (!isRecord(parsed)) {
      return { state: { budget: this.policy.DEFAULT_VOTE_BUDGET, byId: {} }, migration: "invalid" };
    }

    let budget = this.policy.DEFAULT_VOTE_BUDGET;
    let migration: VoteBudgetMigration = null;
    if (typeof parsed.budget === "number" && Number.isInteger(parsed.budget)) {
      if (parsed.budget >= this.policy.MIN_VOTE_BUDGET && parsed.budget <= this.policy.MAX_VOTE_BUDGET) {
        budget = parsed.budget;
      } else if (parsed.budget >= this.policy.MAX_VOTE_BUDGET + 1 && parsed.budget <= this.policy.MAX_LEGACY_VOTE_BUDGET) {
        budget = this.policy.MAX_VOTE_BUDGET;
        migration = "legacy";
      } else {
        migration = "invalid";
      }
    } else {
      migration = "invalid";
    }

    const boardIdSet = boardIds ? new Set(boardIds) : null;
    const byId: Record<string, number> = {};
    if (isRecord(parsed.byId)) {
      for (const [id, value] of Object.entries(parsed.byId).slice(0, this.policy.MAX_VOTE_MAP_ENTRIES)) {
        if (id.length > this.policy.MAX_STORED_ID_CHARS || (boardIdSet && !boardIdSet.has(id))) continue;
        if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) continue;
        byId[id] = Math.min(value, budget);
      }
    }

    const state: VoteState = { budget, byId };
    trimStoredVotes(state);
    return { state, migration };
  }

  normalizeVotes(raw: string | null, boardIds?: readonly string[]): VoteState {
    return this.normalizeVotesDetailed(raw, boardIds).state;
  }

  normalizeGistUser(raw: string | null): string {
    if (raw === null || raw.length > this.policy.MAX_STORED_USERNAME_CHARS) return "";
    return /^[a-zA-Z0-9-]{1,39}$/.test(raw) ? raw : "";
  }

  board(raw: string | null): Movie[] {
    return this.normalizeBoard(raw);
  }

  votes(raw: string | null, boardIds?: readonly string[]): VoteState {
    return this.normalizeVotes(raw, boardIds);
  }

  gistUser(raw: string | null): string {
    return this.normalizeGistUser(raw);
  }

  normalizeSeedMarker(raw: string | null): string {
    if (raw === null || raw.length > this.policy.MAX_STORED_SEED_MARKER_CHARS) return "";
    return raw === PREQUEL_SEED_MARKER ? PREQUEL_SEED_MARKER : "";
  }
}

function trimStoredVotes(state: VoteState): void {
  while (Object.values(state.byId).reduce((sum, count) => sum + count, 0) > state.budget) {
    const biggest = Object.keys(state.byId).sort((left, right) => {
      const countDifference = (state.byId[right] ?? 0) - (state.byId[left] ?? 0);
      return countDifference !== 0 ? countDifference : left.localeCompare(right);
    })[0];
    if (!biggest) break;
    state.byId[biggest]! -= 1;
    if (state.byId[biggest]! <= 0) delete state.byId[biggest];
  }
}

export const storageNormalizer = new StorageNormalizer();

/** Tolerant parse of a stored board: invalid entries are dropped, unknown fields ignored. */
export function parseBoard(raw: string | null): Movie[] {
  return storageNormalizer.normalizeBoard(raw);
}

/** Tolerant parse of stored votes; an invalid budget falls back to the default. */
export function parseVotes(raw: string | null): VoteState {
  return storageNormalizer.normalizeVotes(raw);
}

function read(storage: StorageLike | null, key: string): string | null {
  try {
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
}

function write(storage: StorageLike | null, key: string, value: string | null): void {
  try {
    if (!storage) return;
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    /* storage unavailable: state is session-only */
  }
}

export const loadBoard = (storage: StorageLike | null): Movie[] => parseBoard(read(storage, KEYS.board));
export const saveBoard = (storage: StorageLike | null, movies: Movie[]): void =>
  write(storage, KEYS.board, JSON.stringify(movies.slice(0, limits.MAX_CARDS)));
export const clearBoardStorage = (storage: StorageLike | null): void => write(storage, KEYS.board, null);
export const saveSeedMarker = (storage: StorageLike | null): void =>
  write(storage, KEYS.seed, PREQUEL_SEED_MARKER);

export const loadVotes = (storage: StorageLike | null): VoteState =>
  storageNormalizer.normalizeVotes(read(storage, KEYS.votes), loadBoard(storage).map((movie) => movie.id));
export const loadVotesWithMigration = (
  storage: StorageLike | null,
): NormalizedVotes =>
  storageNormalizer.normalizeVotesDetailed(read(storage, KEYS.votes), loadBoard(storage).map((movie) => movie.id));
export const saveVotes = (storage: StorageLike | null, state: VoteState): void =>
  write(storage, KEYS.votes, JSON.stringify(state));

export const loadGistUser = (storage: StorageLike | null): string =>
  storageNormalizer.normalizeGistUser(read(storage, KEYS.gistUser));
export const saveGistUser = (storage: StorageLike | null, username: string): void =>
  write(storage, KEYS.gistUser, storageNormalizer.normalizeGistUser(username) || null);

export function loadWatchRegion(storage: StorageLike | null): string {
  return read(storage, KEYS.watchRegion)?.trim().toUpperCase() || "";
}

export function saveWatchRegion(storage: StorageLike | null, region: string): void {
  if (/^[A-Z]{2}$/.test(region)) write(storage, KEYS.watchRegion, region);
}
