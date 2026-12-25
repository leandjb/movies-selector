import type { MediaType, MetadataSource, Movie, VoteState } from "./types";

/** Storage keys stay on `.v1` so boards saved by the vanilla version keep loading (design D5). */
export const KEYS = {
  board: "shortlistBoard.v1",
  votes: "movieVotes.v1",
  gistUser: "gistUser.v1",
} as const;

export const DEFAULT_BUDGET = 10;
export const MIN_BUDGET = 1;
export const MAX_BUDGET = 99;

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
  if (!isRecord(value) || typeof value.id !== "string") return null;
  const title = typeof value.title === "string" ? value.title : null;
  const year = typeof value.year === "number" ? value.year : null;
  const rating = typeof value.rating === "number" ? value.rating : null;
  const posterUrl = typeof value.posterUrl === "string" ? value.posterUrl : null;
  const hasData = title !== null || posterUrl !== null || year !== null || rating !== null;
  const status = value.status === "ready" || value.status === "loading" ? value.status : hasData && value.status !== "error" ? "ready" : "error";
  const movie: Movie = { id: value.id, title, year, rating, posterUrl, status };
  if (value.source === "tmdb" || value.source === "imdb") movie.source = value.source as MetadataSource;
  if (typeof value.tmdbId === "number") movie.tmdbId = value.tmdbId;
  if (value.mediaType === "movie" || value.mediaType === "tv") movie.mediaType = value.mediaType as MediaType;
  return movie;
}

/** Tolerant parse of a stored board: invalid entries are dropped, unknown fields ignored. */
export function parseBoard(raw: string | null): Movie[] {
  const parsed = parseJson(raw);
  return Array.isArray(parsed) ? parsed.map(normalizeMovie).filter((m): m is Movie => m !== null) : [];
}

/** Tolerant parse of stored votes; an invalid budget falls back to the default. */
export function parseVotes(raw: string | null): VoteState {
  const parsed = parseJson(raw);
  if (!isRecord(parsed)) return { budget: DEFAULT_BUDGET, byId: {} };
  const budget =
    typeof parsed.budget === "number" && Number.isInteger(parsed.budget) && parsed.budget >= MIN_BUDGET && parsed.budget <= MAX_BUDGET
      ? parsed.budget
      : DEFAULT_BUDGET;
  const byId: Record<string, number> = {};
  if (isRecord(parsed.byId)) {
    for (const [id, v] of Object.entries(parsed.byId)) {
      const n = Number(v);
      if (Number.isInteger(n) && n > 0) byId[id] = n;
    }
  }
  return { budget, byId };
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
  write(storage, KEYS.board, JSON.stringify(movies));
export const clearBoardStorage = (storage: StorageLike | null): void => write(storage, KEYS.board, null);

export const loadVotes = (storage: StorageLike | null): VoteState => parseVotes(read(storage, KEYS.votes));
export const saveVotes = (storage: StorageLike | null, state: VoteState): void =>
  write(storage, KEYS.votes, JSON.stringify(state));

export const loadGistUser = (storage: StorageLike | null): string => read(storage, KEYS.gistUser) ?? "";
export const saveGistUser = (storage: StorageLike | null, username: string): void =>
  write(storage, KEYS.gistUser, username || null);
