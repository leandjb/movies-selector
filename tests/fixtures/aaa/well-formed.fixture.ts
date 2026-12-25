// Well-formed counterpart: consumed by tests/unit/aaa-structure.test.ts, never run by Vitest.
import { expect, it } from "vitest";

it("has every phase", () => {
  // Arrange
  const value = 1;
  // Act
  const result = value + 1;
  // Assert
  expect(result).toBe(2);
});

it("omits Arrange when nothing is arranged", () => {
  // Act
  const result = 1 + 1;
  // Assert
  expect(result).toBe(2);
});
