import { describe, expect, it } from "vitest";
import { countChip, DEFAULT_LIMIT, missingVotes, readiness, view } from "../../src/lib/topbar";

describe("navbar status model", () => {
  it("Counter reflects the board size as a count chip", () => {
    // Arrange
    const inputs = [{ count: 0 }, { count: 3, limit: 9 }, { count: 12, limit: 9 }, { count: -2 }, { count: Number.NaN }];

    // Act
    const chips = inputs.map(countChip);

    // Assert
    expect(DEFAULT_LIMIT).toBe(9);
    expect(chips).toEqual(["0 / 9", "3 / 9", "9 / 9", "0 / 9", "0 / 9"]);
  });

  it("No-vote state remains visible: Votes remain; readiness shows passive remaining votes with English singular and plural copy", () => {
    // Arrange
    const many = { budget: 10, allocated: 4 };
    const one = { budget: 10, allocated: 9 };

    // Act
    const manyReadiness = readiness(many);
    const oneReadiness = readiness(one);

    // Assert
    expect(manyReadiness).toEqual({
      state: "incomplete",
      count: 6,
      label: "6 votes left",
      ariaLabel: "6 votes left",
    });
    expect(oneReadiness).toMatchObject({ state: "incomplete", count: 1, label: "1 vote left", ariaLabel: "1 vote left" });
  });

  it("Pill signals readiness at full allocation: All votes are allocated; Readiness completes; readiness becomes an actionable Show winner state", () => {
    // Arrange
    const input = { budget: 5, allocated: 5 };

    // Act
    const result = readiness(input);

    // Assert
    expect(result).toEqual({
      state: "complete",
      count: 0,
      label: "Show winner",
      ariaLabel: "Show winner",
    });
  });

  it("Readiness returns to passive status after a vote is removed", () => {
    // Arrange
    const complete = readiness({ budget: 5, allocated: 5 });

    // Act
    const incomplete = readiness({ budget: 5, allocated: 4 });

    // Assert
    expect(complete.state).toBe("complete");
    expect(incomplete).toMatchObject({ state: "incomplete", count: 1, label: "1 vote left" });
  });

  it("Readiness is a fixed two-state model", () => {
    // Arrange
    const incomplete = readiness({ budget: 4, allocated: 1 });
    const complete = readiness({ budget: 4, allocated: 4 });

    // Act
    const states = [incomplete.state, complete.state];

    // Assert
    expect(states).toEqual(["incomplete", "complete"]);
  });

  it("never reports negative missing votes and ignores a nonsensical budget", () => {
    // Arrange
    const over = { budget: 3, allocated: 8 };
    const bad = { budget: 0, allocated: 0 };
    const nan = { budget: Number.NaN, allocated: 2 };

    // Act
    const results = [missingVotes(over), missingVotes(bad), missingVotes(nan), missingVotes(undefined as never)];

    // Assert
    expect(results).toEqual([0, 0, 0, 0]);
  });

  it("builds the whole navbar view and disables reveal on an empty board", () => {
    // Arrange
    const empty = { budget: 10, allocated: 0, count: 0, limit: 9 };
    const filled = { budget: 10, allocated: 10, count: 4, limit: 9 };

    // Act
    const emptyView = view(empty);
    const filledView = view(filled);

    // Assert
    expect(emptyView).toMatchObject({ chip: "0 / 9", revealDisabled: true, pill: { state: "missing", count: 10 } });
    expect(filledView).toMatchObject({ chip: "4 / 9", revealDisabled: false, pill: { state: "ready" } });
  });
});
