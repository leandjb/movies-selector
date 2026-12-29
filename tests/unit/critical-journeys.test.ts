import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CRITICAL_JOURNEY_TITLES,
  inspectCriticalJourneyMatrix,
  inspectCriticalJourneyRepository,
  type CriticalJourneyMatrix,
} from "../support/critical-journeys";
import { ROOT } from "../support/files";

const fixture = (name: string): CriticalJourneyMatrix =>
  JSON.parse(readFileSync(join(ROOT, "tests/fixtures/critical-journeys", name), "utf8")) as CriticalJourneyMatrix;

const available = {
  unit: ["Example test"],
  integration: ["Example test"],
  a11y: ["Example test"],
  e2e: ["Example test"],
};
const requirements = ["e2e-verification/Critical journeys are listed in one matrix"];

describe("critical journey matrix", () => {
  it("Matrix lists every critical journey", () => {
    // Arrange
    const matrix = fixture("all-journeys.json");

    // Act
    const issues = inspectCriticalJourneyMatrix(matrix, {
      canonicalTitles: CRITICAL_JOURNEY_TITLES,
      available,
      requirements,
    });

    // Assert
    expect(issues).toEqual([]);
  });

  it("A named test is missing", () => {
    // Arrange
    const matrix = fixture("missing-test.json");

    // Act
    const issues = inspectCriticalJourneyMatrix(matrix, {
      canonicalTitles: ["First visit"],
      available,
      requirements,
    });

    // Assert
    expect(issues).toContain("First visit: integration test not found: Test that does not exist");
  });

  it("A level is skipped without a reason", () => {
    // Arrange
    const matrix = fixture("missing-reason.json");

    // Act
    const issues = inspectCriticalJourneyMatrix(matrix, {
      canonicalTitles: ["First visit"],
      available,
      requirements,
    });

    // Assert
    expect(issues).toContain("First visit: integration is empty without a notApplicable reason");
  });

  it("Repository matrix references existing requirements and tests", () => {
    // Arrange
    const root = ROOT;

    // Act
    const issues = inspectCriticalJourneyRepository(root);

    // Assert
    expect(issues).toEqual([]);
  });

  it("End-to-end coverage is complete", () => {
    // Arrange
    const root = ROOT;

    // Act
    const issues = inspectCriticalJourneyRepository(root, true);

    // Assert
    expect(issues).toEqual([]);
  });
});
