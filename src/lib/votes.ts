import { MAX_VOTE_BUDGET, MIN_VOTE_BUDGET } from "./limits";
import type { Movie, VoteState } from "./types";

/*
 * Budget and allocation rules. Functions mutate the `VoteState` they are given
 * and report whether anything changed, so callers know when to persist and repaint.
 */

export function clampBudget(next: number): number {
  return Math.min(MAX_VOTE_BUDGET, Math.max(MIN_VOTE_BUDGET, Math.round(next)));
}

export const allocatedTo = (state: VoteState, id: string): number => state.byId[id] ?? 0;
export const totalAllocated = (state: VoteState): number => Object.values(state.byId).reduce((sum, n) => sum + n, 0);
export const remaining = (state: VoteState): number => state.budget - totalAllocated(state);

/** Only movies whose details loaded can hold votes. */
export const isVotable = (movie: Pick<Movie, "status">): boolean => movie.status === "ready";

/** Removes votes from the largest allocation until the total fits the budget. */
export function trimExcess(state: VoteState, movies: readonly Movie[]): void {
  while (totalAllocated(state) > state.budget) {
    const ids = movies.length > 0 ? movies.map((m) => m.id) : Object.keys(state.byId);
    const biggest = ids.reduce((best, id) => (allocatedTo(state, id) > allocatedTo(state, best) ? id : best), ids[0]!);
    if (allocatedTo(state, biggest) <= 0) break;
    state.byId[biggest] = allocatedTo(state, biggest) - 1;
    if (state.byId[biggest]! <= 0) delete state.byId[biggest];
  }
}

export function setBudget(state: VoteState, next: number, movies: readonly Movie[]): boolean {
  const clamped = clampBudget(next);
  if (clamped === state.budget) return false;
  state.budget = clamped;
  trimExcess(state, movies);
  return true;
}

export function addVote(state: VoteState, movie: Movie): boolean {
  if (remaining(state) <= 0 || !isVotable(movie)) return false;
  state.byId[movie.id] = allocatedTo(state, movie.id) + 1;
  return true;
}

export function removeVote(state: VoteState, movie: Movie): boolean {
  if (allocatedTo(state, movie.id) <= 0 || !isVotable(movie)) return false;
  state.byId[movie.id] = allocatedTo(state, movie.id) - 1;
  if (state.byId[movie.id]! <= 0) delete state.byId[movie.id];
  return true;
}

/** Drops votes for movies that are no longer on the board. */
export function pruneOrphans(state: VoteState, movies: readonly Movie[]): boolean {
  const ids = new Set(movies.map((m) => m.id));
  let changed = false;
  for (const id of Object.keys(state.byId)) {
    if (!ids.has(id)) {
      delete state.byId[id];
      changed = true;
    }
  }
  return changed;
}

/** Frees votes held by movies that cannot be tallied (loading or failed). Returns the ids that lost votes. */
export function stripUnvotable(state: VoteState, movies: readonly Movie[]): string[] {
  const stripped: string[] = [];
  for (const movie of movies) {
    if (!isVotable(movie) && state.byId[movie.id] !== undefined) {
      delete state.byId[movie.id];
      stripped.push(movie.id);
    }
  }
  return stripped;
}
