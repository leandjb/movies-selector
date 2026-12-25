import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkAaa } from "../support/aaa";
import { ROOT, walk } from "../support/files";

const FIXTURES = join(ROOT, "tests/fixtures/aaa");

describe("AAA structure lint", () => {
  it("passes every test file in the suite", () => {
    // Arrange
    const files = walk(join(ROOT, "tests"), (n) => n.endsWith(".test.ts"));

    // Act
    const violations = files.flatMap((file) =>
      checkAaa(readFileSync(file, "utf8"), file).map((v) => `${file}:${v.line} "${v.title}": ${v.reason}`),
    );

    // Assert
    expect(violations).toEqual([]);
  });

  it("accepts a well-formed fixture", () => {
    // Arrange
    const source = readFileSync(join(FIXTURES, "well-formed.fixture.ts"), "utf8");

    // Act
    const violations = checkAaa(source);

    // Assert
    expect(violations).toEqual([]);
  });

  it("rejects the malformed fixture and names each broken test", () => {
    // Arrange
    const source = readFileSync(join(FIXTURES, "malformed.fixture.ts"), "utf8");

    // Act
    const violations = checkAaa(source);

    // Assert
    expect(violations.map((v) => v.title)).toEqual(
      expect.arrayContaining(["has no phase comments", "puts Assert before Act", "has code before Act but no Arrange"]),
    );
    expect(new Set(violations.map((v) => v.title)).size).toBe(3);
  });

  it("allows omitting Arrange only when no code precedes Act", () => {
    // Arrange
    const empty = `it("x", () => {\n  // Act\n  run();\n  // Assert\n  check();\n});`;
    const withSetup = `it("x", () => {\n  const a = 1;\n  // Act\n  run(a);\n  // Assert\n  check();\n});`;

    // Act
    const emptyViolations = checkAaa(empty);
    const setupViolations = checkAaa(withSetup);

    // Assert
    expect(emptyViolations).toEqual([]);
    expect(setupViolations.map((v) => v.reason)).toEqual(["missing // Arrange (code precedes // Act)"]);
  });
});
