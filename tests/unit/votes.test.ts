import { describe, expect, it } from "vitest";
import {
  addVote,
  allocatedTo,
  clampBudget,
  isVotable,
  pruneOrphans,
  remaining,
  removeVote,
  setBudget,
  stripUnvotable,
  totalAllocated,
  trimExcess,
} from "../../src/lib/votes";
import type { Movie, VoteState } from "../../src/lib/types";

const movie = (id: string, status: Movie["status"] = "ready"): Movie => ({
  id,
  title: id,
  year: 2000,
  rating: null,
  posterUrl: null,
  status,
});
const state = (budget: number, byId: Record<string, number> = {}): VoteState => ({ budget, byId });

describe("budget", () => {
  it("Set the vote budget: clamps to the 1-99 range and rounds", () => {
    // Arrange
    const inputs = [-5, 0, 1, 7.4, 99, 250];

    // Act
    const clamped = inputs.map(clampBudget);

    // Assert
    expect(clamped).toEqual([1, 1, 1, 7, 99, 99]);
  });

  it("Lowering the budget trims excess votes from the largest allocation first", () => {
    // Arrange
    const movies = [movie("a"), movie("b")];
    const votes = state(6, { a: 5, b: 1 });

    // Act
    const changed = setBudget(votes, 3, movies);

    // Assert
    expect(changed).toBe(true);
    expect(votes).toEqual(state(3, { a: 2, b: 1 }));
  });

  it("reports no change when the clamped budget is unchanged", () => {
    // Arrange
    const votes = state(99);

    // Act
    const changed = setBudget(votes, 500, []);

    // Assert
    expect(changed).toBe(false);
  });

  it("raising the budget keeps allocations", () => {
    // Arrange
    const votes = state(2, { a: 2 });

    // Act
    setBudget(votes, 5, [movie("a")]);

    // Assert
    expect(votes).toEqual(state(5, { a: 2 }));
    expect(remaining(votes)).toBe(3);
  });

  it("trims from stored allocations when no movies are listed", () => {
    // Arrange
    const votes = state(2, { a: 3 });

    // Act
    trimExcess(votes, []);

    // Assert
    expect(votes.byId).toEqual({ a: 2 });
  });
});

describe("allocation", () => {
  it("adds and removes single votes", () => {
    // Arrange
    const votes = state(3);
    const m = movie("a");

    // Act
    const first = addVote(votes, m);
    const second = addVote(votes, m);
    const removed = removeVote(votes, m);

    // Assert
    expect([first, second, removed]).toEqual([true, true, true]);
    expect(allocatedTo(votes, "a")).toBe(1);
    expect(totalAllocated(votes)).toBe(1);
  });

  it("Allocation is capped by the budget", () => {
    // Arrange
    const votes = state(2);
    const a = movie("a");
    const b = movie("b");
    addVote(votes, a);
    addVote(votes, b);

    // Act
    const accepted = addVote(votes, a);

    // Assert
    expect(accepted).toBe(false);
    expect(totalAllocated(votes)).toBe(2);
    expect(remaining(votes)).toBe(0);
  });

  it("removing a vote that was never given is a no-op", () => {
    // Arrange
    const votes = state(3);

    // Act
    const removed = removeVote(votes, movie("a"));

    // Assert
    expect(removed).toBe(false);
    expect(votes.byId).toEqual({});
  });

  it("drops the entry when its last vote is removed", () => {
    // Arrange
    const votes = state(3, { a: 1 });

    // Act
    removeVote(votes, movie("a"));

    // Assert
    expect(votes.byId).toEqual({});
  });

  it("Disabled controls cannot allocate: loading and failed movies are not votable", () => {
    // Arrange
    const votes = state(3, { c: 1 });
    const loading = movie("a", "loading");
    const failed = movie("b", "error");

    // Act
    const results = [addVote(votes, loading), addVote(votes, failed), removeVote(votes, movie("c", "error"))];

    // Assert
    expect(results).toEqual([false, false, false]);
    expect(isVotable(movie("x"))).toBe(true);
    expect(isVotable(loading)).toBe(false);
    expect(isVotable(failed)).toBe(false);
    expect(votes.byId).toEqual({ c: 1 });
  });
});

describe("pruning and stripping", () => {
  it("Votes are freed: prunes votes of movies no longer on the board", () => {
    // Arrange
    const votes = state(5, { a: 2, gone: 3 });

    // Act
    const changed = pruneOrphans(votes, [movie("a")]);

    // Assert
    expect(changed).toBe(true);
    expect(votes.byId).toEqual({ a: 2 });
  });

  it("Failure frees the votes immediately: strips votes of failed and loading movies", () => {
    // Arrange
    const votes = state(5, { ok: 2, bad: 2, wait: 1 });
    const movies = [movie("ok"), movie("bad", "error"), movie("wait", "loading")];

    // Act
    const stripped = stripUnvotable(votes, movies);

    // Assert
    expect(stripped.sort()).toEqual(["bad", "wait"]);
    expect(votes.byId).toEqual({ ok: 2 });
    expect(remaining(votes)).toBe(3);
  });

  it("Stripped votes stay missing until re-allocated: a later success does not restore them", () => {
    // Arrange
    const votes = state(4, { a: 3 });
    const failing = movie("a", "error");
    stripUnvotable(votes, [failing]);

    // Act
    const recovered = movie("a", "ready");
    const stripAgain = stripUnvotable(votes, [recovered]);

    // Assert
    expect(stripAgain).toEqual([]);
    expect(allocatedTo(votes, "a")).toBe(0);
    expect(remaining(votes)).toBe(4);
  });

  it("Failed enrichment keeps votes: a ready movie keeps its allocation", () => {
    // Arrange
    const votes = state(4, { a: 3 });
    const enrichedOrNot = movie("a", "ready");

    // Act
    const stripped = stripUnvotable(votes, [enrichedOrNot]);

    // Assert
    expect(stripped).toEqual([]);
    expect(votes.byId).toEqual({ a: 3 });
  });

  it("returns nothing when no vote is stripped", () => {
    // Arrange
    const votes = state(4);

    // Act
    const stripped = stripUnvotable(votes, [movie("a", "error")]);

    // Assert
    expect(stripped).toEqual([]);
  });
});
