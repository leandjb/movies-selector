import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

const temporaryRoots: string[] = [];
const script = join(ROOT, "scripts", "test-maintenance.mjs");

function write(root: string, path: string, content: string): void {
  const target = join(root, path);
  mkdirSync(join(target, ".."), { recursive: true });
  writeFileSync(target, content);
}

function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), "test-maintenance-"));
  temporaryRoots.push(root);
  write(root, "openspec/specs/demo/spec.md", [
    "### Requirement: Demo",
    "#### Scenario: Active mapping",
    "  - **WHEN** work is active",
    "  - **THEN** it has a test",
  ].join("\n"));
  write(root, "tests/unit/demo.test.ts", [
    'it("Active mapping: parser behavior", () => {',
    "  // Arrange",
    "  // Act",
    "  // Assert",
    "});",
  ].join("\n"));
  return root;
}

function run(...args: string[]) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("automated test maintenance", () => {
  it("discovers every maintained test level and logical regression coverage", () => {
    // Arrange
    const root = fixture();
    const scenarios = [
      ["Unit scenario", "tests/unit/unit.test.ts", "unit"],
      ["Integration scenario", "tests/integration/integration.test.ts", "integration"],
      ["Accessibility scenario", "tests/a11y/accessibility.test.ts", "a11y"],
      ["Regression scenario", "tests/unit/regression.test.ts", "unit"],
      ["Compose scenario", "tests/compose/compose.test.ts", "compose"],
      ["Toolchain scenario", "tests/toolchain/toolchain.test.ts", "toolchain"],
      ["End-to-end scenario", "tests/e2e/journey.test.ts", "e2e"],
      ["Live-smoke scenario", "tests/e2e-live/live.test.ts", "e2e-live"],
    ] as const;
    write(root, "openspec/specs/demo/spec.md", [
      "### Requirement: Demo",
      ...scenarios.flatMap(([scenario]) => [`#### Scenario: ${scenario}`, ""]),
    ].join("\n"));
    for (const [scenario, path, level] of scenarios) {
      write(root, path, [
        `it("${scenario}: retained ${level} proof", () => {`,
        "  // Arrange",
        "  // Act",
        "  // Assert",
        "});",
      ].join("\n"));
    }
    write(root, "placements.json", JSON.stringify([
      { scenario: "Regression scenario", classification: "regression" },
    ]));
    const output = join(root, "inventory.json");

    // Act
    const result = run(
      "inventory",
      "--root",
      root,
      "--output",
      output,
      "--placements",
      join(root, "placements.json"),
    );
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(Object.keys(report.levels).sort()).toEqual([
      "a11y",
      "compose",
      "e2e",
      "e2e-live",
      "integration",
      "regression",
      "toolchain",
      "unit",
    ]);
    expect(report.levels.compose).toEqual({ count: 1 });
    expect(report.levels.regression).toEqual({ count: 1 });
    expect(report.rows).toContainEqual(expect.objectContaining({
      scenario: "Regression scenario",
      level: "unit",
      classification: "regression",
    }));
  });

  it("Inventory is complete: maps every active scenario to a test file and level", () => {
    // Arrange
    const root = fixture();
    const output = join(root, "inventory.json");
    const source = readFileSync(script, "utf8");

    // Act
    const result = run("inventory", "--root", root, "--output", output);
    const report = JSON.parse(readFileSync(output, "utf8"));
    const exposesHostRecorder = source.includes('command === "record"') || source.includes("function runRecord");

    // Assert
    expect(result.status).toBe(0);
    expect(report.rows).toEqual([
      expect.objectContaining({
        scenario: "Active mapping",
        level: "unit",
        file: "tests/unit/demo.test.ts",
        state: "active",
      }),
    ]);
    expect(report.missing).toEqual([]);
    expect(exposesHostRecorder).toBe(false);
  });

  it("Spatial scenario title is reconciled by a validated alias", () => {
    // Arrange
    const root = fixture();
    write(root, "openspec/specs/demo/spec.md", [
      "### Requirement: Demo",
      "#### Scenario: Spatial scenario title is reconciled",
      "  - **WHEN** differently titled proof is retained",
      "  - **THEN** the scenario remains covered",
    ].join("\n"));
    write(root, "tests/unit/demo.test.ts", 'it("Retained D-pad behavior uses a descriptive title", () => {});\n');
    write(root, "aliases.json", JSON.stringify([
      {
        scenario: "Spatial scenario title is reconciled",
        file: "tests/unit/demo.test.ts",
        title: "Retained D-pad behavior uses a descriptive title",
      },
    ]));
    const output = join(root, "inventory.json");

    // Act
    const result = run("inventory", "--root", root, "--output", output, "--aliases", join(root, "aliases.json"));
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(report.missing).toEqual([]);
    expect(report.errors).toEqual([]);
    expect(report.rows).toContainEqual(expect.objectContaining({
      scenario: "Spatial scenario title is reconciled",
      file: "tests/unit/demo.test.ts",
      state: "active",
    }));
  });

  it("Unlinked scenario remains a failure with an actionable diagnostic", () => {
    // Arrange
    const root = fixture();
    write(root, "openspec/specs/demo/spec.md", [
      "### Requirement: Demo",
      "#### Scenario: Unlinked scenario remains a failure",
      "  - **WHEN** retained proof is not linked",
      "  - **THEN** the inventory fails visibly",
    ].join("\n"));
    const output = join(root, "inventory.json");

    // Act
    const result = run("inventory", "--root", root, "--output", output);
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.missing).toEqual(["Unlinked scenario remains a failure"]);
    expect(result.stderr).toContain("Unlinked scenario remains a failure");
  });

  it("Inventory failure identifies stale aliases", () => {
    // Arrange
    const root = fixture();
    write(root, "aliases.json", JSON.stringify([
      {
        scenario: "Active mapping",
        file: "tests/unit/removed.test.ts",
        title: "Removed proof",
      },
    ]));
    const output = join(root, "inventory.json");

    // Act
    const result = run("inventory", "--root", root, "--output", output, "--aliases", join(root, "aliases.json"));
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContain("Active mapping: alias test not found");
    expect(result.stderr).toContain("Active mapping: alias test not found");
  });

  it("A candidate lacks replacement coverage: fails an obsolete candidate without a linked replacement", () => {
    // Arrange
    const root = fixture();
    const output = join(root, "inventory.json");
    write(root, "removals.json", JSON.stringify([
      {
        category: "old-route",
        source: { file: "tests/integration/old.test.ts", title: "Old route renders" },
      },
    ]));

    // Act
    const result = run("inventory", "--root", root, "--output", output, "--removals", join(root, "removals.json"));
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContain("old-route: missing replacement link");
    expect(report.errors).toContain("old-route: missing superseding requirement");
    expect(report.errors).toContain("old-route: missing cleanup command");
  });

  it("A test belongs at a lower level: classifies a higher test level as redundant", () => {
    // Arrange
    const root = fixture();
    write(root, "tests/integration/demo.test.ts", 'it("Active mapping: browser duplication", () => {});\n');
    write(root, "placements.json", JSON.stringify([
      { scenario: "Active mapping", minimumLevel: "unit" },
    ]));
    const output = join(root, "inventory.json");

    // Act
    const result = run(
      "inventory",
      "--root",
      root,
      "--output",
      output,
      "--placements",
      join(root, "placements.json"),
    );
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(report.rows).toContainEqual(expect.objectContaining({
      scenario: "Active mapping",
      file: "tests/integration/demo.test.ts",
      state: "redundant",
    }));
  });

  it("Coverage is superseded: classifies a linked removal as obsolete and retains its replacement", () => {
    // Arrange
    const root = fixture();
    write(root, "tests/integration/old.test.ts", 'it("Old route renders", () => {});\n');
    write(root, "removals.json", JSON.stringify([
      {
        category: "old-route",
        requirement: "Demo",
        command: "pnpm test:unit -- tests/unit/demo.test.ts",
        source: { file: "tests/integration/old.test.ts", title: "Old route renders" },
        replacement: { file: "tests/unit/demo.test.ts", title: "Active mapping: parser behavior" },
      },
    ]));
    const output = join(root, "inventory.json");

    // Act
    const result = run("inventory", "--root", root, "--output", output, "--removals", join(root, "removals.json"));
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(report.removals).toEqual([
      expect.objectContaining({
        category: "old-route",
        state: "obsolete",
        requirement: "Demo",
        command: "pnpm test:unit -- tests/unit/demo.test.ts",
        replacement: expect.objectContaining({ file: "tests/unit/demo.test.ts" }),
      }),
    ]);
  });

  it("fails a replacement link that is only a partial test-title match", () => {
    // Arrange
    const root = fixture();
    const output = join(root, "inventory.json");
    write(root, "removals.json", JSON.stringify([
      {
        category: "partial-replacement",
        requirement: "Demo",
        command: "pnpm test:unit -- tests/unit/demo.test.ts",
        source: { file: "tests/unit/removed.test.ts", title: "Removed proof" },
        replacement: { file: "tests/unit/demo.test.ts", title: "Active mapping" },
      },
    ]));

    // Act
    const result = run("inventory", "--root", root, "--output", output, "--removals", join(root, "removals.json"));
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContain("partial-replacement: replacement test not found");
  });

  it("Cleanup is measured; A suite grows without new behavior: fails when a test level grows without new active scenarios", () => {
    // Arrange
    const root = fixture();
    const before = join(root, "before.json");
    const after = join(root, "after.json");
    const output = join(root, "comparison.json");
    write(root, "before.json", JSON.stringify({
      scenarioCount: 1,
      levels: {
        unit: { count: 1, durationMs: 100, passed: true },
        integration: { count: 2, durationMs: 200, passed: true },
        a11y: { count: 3, durationMs: 300, passed: true },
        compose: { count: 3, durationMs: 300, passed: true },
        toolchain: { count: 3, durationMs: 300, passed: true },
        e2e: { count: 3, durationMs: 300, passed: true },
        "e2e-live": { count: 3, durationMs: 300, passed: true },
        regression: { count: 1, durationMs: 0, passed: true },
      },
    }));
    write(root, "after.json", JSON.stringify({
      scenarioCount: 1,
      levels: {
        unit: { count: 1, durationMs: 90, passed: true },
        integration: { count: 2, durationMs: 180, passed: true },
        a11y: { count: 4, durationMs: 280, passed: true },
        compose: { count: 3, durationMs: 280, passed: true },
        toolchain: { count: 3, durationMs: 280, passed: true },
        e2e: { count: 3, durationMs: 280, passed: true },
        "e2e-live": { count: 3, durationMs: 280, passed: true },
        regression: { count: 1, durationMs: 0, passed: true },
      },
    }));

    // Act
    const result = run("compare", "--before", before, "--after", after, "--output", output);
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContain("a11y test count grew without new active scenarios");
  });

  it("Cleanup starts too early: fails while a declared predecessor is incomplete", () => {
    // Arrange
    const root = fixture();
    const output = join(root, "inventory.json");
    write(root, "openspec/changes/required/tasks.md", "- [ ] 1.1 Pending verification\n");
    write(root, "prerequisites.json", JSON.stringify(["required"]));

    // Act
    const result = run(
      "inventory",
      "--root",
      root,
      "--output",
      output,
      "--prerequisites",
      join(root, "prerequisites.json"),
    );
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContain("prerequisite required is incomplete");
  });

  it("Cleanup starts in order: accepts a completed declared predecessor", () => {
    // Arrange
    const root = fixture();
    const output = join(root, "inventory.json");
    write(root, "openspec/changes/required/tasks.md", "- [x] 1.1 Completed verification\n");
    write(root, "prerequisites.json", JSON.stringify(["required"]));

    // Act
    const result = run(
      "inventory",
      "--root",
      root,
      "--output",
      output,
      "--prerequisites",
      join(root, "prerequisites.json"),
    );
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(report.errors).toEqual([]);
  });

  it("Cleanup finishes: accepts lower counts when every post-cleanup level passes", () => {
    // Arrange
    const root = fixture();
    const before = join(root, "before.json");
    const after = join(root, "after.json");
    const output = join(root, "comparison.json");
    write(root, "before.json", JSON.stringify({
      scenarioCount: 1,
      levels: {
        unit: { count: 3, durationMs: 300, passed: true },
        integration: { count: 4, durationMs: 400, passed: true },
        a11y: { count: 5, durationMs: 500, passed: true },
        compose: { count: 3, durationMs: 300, passed: true },
        toolchain: { count: 3, durationMs: 300, passed: true },
        e2e: { count: 3, durationMs: 300, passed: true },
        "e2e-live": { count: 3, durationMs: 300, passed: true },
        regression: { count: 1, durationMs: 0, passed: true },
      },
    }));
    write(root, "after.json", JSON.stringify({
      scenarioCount: 1,
      levels: {
        unit: { count: 2, durationMs: 250, passed: true },
        integration: { count: 3, durationMs: 350, passed: true },
        a11y: { count: 5, durationMs: 450, passed: true },
        compose: { count: 2, durationMs: 250, passed: true },
        toolchain: { count: 2, durationMs: 250, passed: true },
        e2e: { count: 2, durationMs: 250, passed: true },
        "e2e-live": { count: 2, durationMs: 250, passed: true },
        regression: { count: 1, durationMs: 0, passed: true },
      },
    }));

    // Act
    const result = run("compare", "--before", before, "--after", after, "--output", output);
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(report.errors).toEqual([]);
  });

  it("preserves active scenario identities when physical level counts decrease", () => {
    // Arrange
    const root = fixture();
    const before = join(root, "before.json");
    const after = join(root, "after.json");
    const output = join(root, "comparison.json");
    const levels = {
      unit: { count: 3, durationMs: 300, passed: true },
      integration: { count: 3, durationMs: 300, passed: true },
      a11y: { count: 3, durationMs: 300, passed: true },
      compose: { count: 3, durationMs: 300, passed: true },
      toolchain: { count: 3, durationMs: 300, passed: true },
      e2e: { count: 3, durationMs: 300, passed: true },
      "e2e-live": { count: 3, durationMs: 300, passed: true },
      regression: { count: 1, durationMs: 0, passed: true },
    };
    write(root, "before.json", JSON.stringify({
      scenarioCount: 2,
      scenarios: ["Active mapping", "Regression mapping"],
      levels,
    }));
    write(root, "after.json", JSON.stringify({
      scenarioCount: 2,
      scenarios: ["Active mapping", "Regression mapping"],
      levels: {
        ...levels,
        unit: { count: 2, durationMs: 250, passed: true },
      },
    }));

    // Act
    const result = run("compare", "--before", before, "--after", after, "--output", output);
    const report = JSON.parse(readFileSync(output, "utf8"));

    // Assert
    expect(result.status).toBe(0);
    expect(report.beforeScenarioCount).toBe(report.afterScenarioCount);
    expect(report.errors).toEqual([]);
  });
});
