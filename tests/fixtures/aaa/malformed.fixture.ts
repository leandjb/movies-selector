// Deliberately malformed: consumed by tests/unit/aaa-structure.test.ts, never run by Vitest.
import { expect, it } from "vitest";

it("has no phase comments", () => {
  const value = 1 + 1;
  expect(value).toBe(2);
});

it("puts Assert before Act", () => {
  // Arrange
  const value = 1;
  // Assert
  expect(value).toBe(1);
  // Act
  value + 1;
});

it("has code before Act but no Arrange", () => {
  const value = 1;
  // Act
  const result = value + 1;
  // Assert
  expect(result).toBe(2);
});
