import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";
import {
  applyDelta,
  collectScenarios,
  collectTestTitles,
  parseDelta,
  parseSpec,
  uncoveredScenarios,
} from "../support/specs";

describe("spec scenario coverage", () => {
  it("has a test title containing every scenario name in force", () => {
    // Arrange
    const scenarios = collectScenarios(ROOT);
    const titles = collectTestTitles(ROOT);

    // Act
    const uncovered = uncoveredScenarios(scenarios, titles);

    // Assert
    expect(scenarios.length).toBeGreaterThan(0);
    expect(uncovered, `Scenarios with no test title:\n - ${uncovered.join("\n - ")}`).toEqual([]);
  });

  it("uses delta text for MODIFIED requirements and drops REMOVED ones", () => {
    // Arrange
    const main = parseSpec(
      [
        "### Requirement: Keep",
        "#### Scenario: Keep old",
        "### Requirement: Change",
        "#### Scenario: Change old",
        "### Requirement: Drop",
        "#### Scenario: Drop old",
      ].join("\n"),
    );
    const delta = parseDelta(
      [
        "## MODIFIED Requirements",
        "### Requirement: Change",
        "#### Scenario: Change new",
        "## REMOVED Requirements",
        "### Requirement: Drop",
        "**Reason**: gone",
        "## ADDED Requirements",
        "### Requirement: Fresh",
        "#### Scenario: Fresh one",
      ].join("\n"),
    );

    // Act
    const merged = applyDelta(main, delta).flatMap((r) => r.scenarios);

    // Assert
    expect(merged.sort()).toEqual(["Change new", "Fresh one", "Keep old"]);
  });

  it("reports a scenario whose name appears in no title", () => {
    // Arrange
    const scenarios = ["Covered one", "Missing one"];
    const titles = ["Covered one: extra words"];

    // Act
    const uncovered = uncoveredScenarios(scenarios, titles);

    // Assert
    expect(uncovered).toEqual(["Missing one"]);
  });
});
