import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

describe("ground pattern", () => {
  it("Pattern is decorative, Pattern remains subtle, and Pattern is local and bounded: uses one local, static, reusable pattern", () => {
    // Arrange
    const source = readFileSync(join(ROOT, "src/components/GroundPattern.astro"), "utf8");

    // Act
    const facts = [
      source.includes('aria-hidden="true"'),
      source.includes('focusable="false"'),
      source.includes("ground-octagon-pattern"),
      source.includes("<pattern"),
      !source.includes("<script"),
      source.includes("stroke-width=\"18\""),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true, true, true]);
  });

  it("Pattern respects reduced transparency: the pattern is suppressed", () => {
    // Arrange
    const source = readFileSync(join(ROOT, "src/styles/glass.css"), "utf8");

    // Act
    const facts = [
      source.includes("prefers-reduced-transparency"),
      source.includes(".ground-pattern"),
      source.includes("display: none"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true]);
  });
});
