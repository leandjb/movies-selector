import { describe, expect, it } from "vitest";
import { CancelScope } from "../../src/lib/limits";

describe("cancel scope", () => {
  it("stale-request cancellation and single in-flight search scope behavior", () => {
    // Arrange
    const scope = new CancelScope();

    // Act
    const first = scope.start();
    const second = scope.start();
    const firstStale = !first.isCurrent();
    const secondCurrent = second.isCurrent();
    scope.cancel();
    const secondCancelled = second.signal.aborted;

    // Assert
    expect(first.signal.aborted).toBe(true);
    expect(firstStale).toBe(true);
    expect(secondCurrent).toBe(true);
    expect(secondCancelled).toBe(true);
  });

  it("a generation update can ignore stale results", () => {
    // Arrange
    const scope = new CancelScope();
    const first = scope.start();

    // Act
    const second = scope.start();
    const staleResult = first.isCurrent();
    const latestResult = second.isCurrent();

    // Assert
    expect(staleResult).toBe(false);
    expect(latestResult).toBe(true);
  });
});
