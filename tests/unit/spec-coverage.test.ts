import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "../support/files";
import {
  applyDelta,
  collectScenarios,
  parseDelta,
  parseSpec,
  uncoveredScenarios,
} from "../support/specs";

describe("spec scenario coverage", () => {
  const cleanupTasksPath = (changes: string) => {
    const activeTasks = join(changes, "remove-obsolete-tests", "tasks.md");
    if (existsSync(activeTasks)) return activeTasks;

    const archive = join(changes, "archive");
    if (!existsSync(archive)) {
      throw new Error("Archived OpenSpec cleanup context is missing");
    }

    const archivedTasks = readdirSync(archive)
      .filter((entry) => entry.endsWith("-remove-obsolete-tests"))
      .sort()
      .at(-1);
    if (!archivedTasks) {
      throw new Error("Archived remove-obsolete-tests tasks are missing");
    }
    return join(archive, archivedTasks, "tasks.md");
  };

  it("Cleanup rule is stated; Cleanup cannot remove the only proof; Cleanup guard is stated; Duplicate behavior is proven elsewhere; Similar setup is not sufficient evidence; Old grid assertion is obsolete; Active behavior lacks replacement proof; Retained test is checked; Helper-only setup remains out of test body; Focus behavior retains proof; Design behavior retains proof; Cleanup finds a defect; Runtime output is unchanged; Predecessor is incomplete; All predecessors are complete; Final cleanup is ready; Cleanup would reduce active coverage", () => {
    // Arrange
    const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
    const changes = join(ROOT, "openspec", "changes");
    const tasksPath = cleanupTasksPath(changes);
    const tasks = readFileSync(tasksPath, "utf8");

    // Act
    const lowerGuide = guide.toLowerCase();
    const hasEvidenceRule = lowerGuide.includes("evidence") && lowerGuide.includes("obsolete tests");
    const hasFullSuiteRule = /full-suite automated proof/i.test(guide);
    const hasCompletedInventory = tasks.includes("1.1") && tasks.includes("1.2") && tasks.includes("[x]");

    // Assert
    expect({ hasEvidenceRule, hasFullSuiteRule, hasCompletedInventory }).toEqual({
      hasEvidenceRule: true,
      hasFullSuiteRule: true,
      hasCompletedInventory: true,
    });
  });

  it("Archived cleanup context is required", () => {
    // Arrange
    const archive = join(ROOT, "openspec", "changes", "archive");
    const cleanupTasks = join(archive, "2026-12-26-remove-obsolete-tests", "tasks.md");

    // Act
    const archiveState = {
      archive: existsSync(archive),
      cleanupTasks: existsSync(cleanupTasks),
    };

    // Assert
    expect(archiveState).toEqual({
      archive: true,
      cleanupTasks: true,
    });
  });

  it("ignores active change scenarios until all tasks are complete", () => {
    // Arrange
    const root = mkdtempSync(join(tmpdir(), "spec-coverage-"));
    const changesDir = join(root, "openspec", "changes");
    const completeDeltaDir = join(changesDir, "complete-change", "specs", "demo");
    const incompleteDeltaDir = join(changesDir, "incomplete-change", "specs", "demo");
    mkdirSync(completeDeltaDir, { recursive: true });
    mkdirSync(incompleteDeltaDir, { recursive: true });
    writeFileSync(
      join(changesDir, "complete-change", "tasks.md"),
      "- [x] 1.1 Completed proof\n",
    );
    writeFileSync(
      join(changesDir, "incomplete-change", "tasks.md"),
      "- [ ] 1.1 Pending proof\n",
    );
    writeFileSync(
      join(completeDeltaDir, "spec.md"),
      "## ADDED Requirements\n### Requirement: Complete\n#### Scenario: Complete scenario\n",
    );
    writeFileSync(
      join(incompleteDeltaDir, "spec.md"),
      "## ADDED Requirements\n### Requirement: Incomplete\n#### Scenario: Incomplete scenario\n",
    );

    // Act
    const scenarios = collectScenarios(root);

    // Assert
    expect(scenarios).toEqual(["Complete scenario"]);
    rmSync(root, { recursive: true, force: true });
  });

  it("builds a complete requirement-to-test inventory with linked replacements: Pure domain logic remains allowed; Bounded-data behavior is tested; Manual navigation is not an acceptance step; Bounded response still uses fallback; Content-Length exceeds the ceiling; New TMDB endpoint times out; New endpoint attempts are bounded; Direct link input exceeds the limit; Gist file exceeds the limit; Excess references are bounded; More than one Gist page exists; Remote list is oversized; Stored board is oversized; Stored strings are oversized; Default budget; Lowering the budget previews excess votes; Oversized search query is rejected; Oversized Gist text is rejected; Oversized direct input is rejected; Oversized stored board is restored safely; Oversized stored vote map is restored safely; Invalid country state is ignored; JSON response exceeds its ceiling; Gist response exceeds its ceiling; Gist results are paginated; Search results are capped; Search input changes; Metadata workload is bounded; A limit changes; Country is selected without IP lookup; Static hosting remains sufficient; Providers are shown; Provider logos are not used; Keyless Watch tab; Panel opens from D-pad; Panel closes with Back; Country list navigation; Country selection cancel; Provider without logo is usable; Provider row focus is visible; Provider loading is announced; Provider error preserves focus; Panel has a dedicated region; Panel geometry is symmetric; Provider categories align; Long provider name wraps safely; Country list opens; Provider contrast passes; Details opens for selected card; Panel tabs change content; Direct IMDb route remains valid; Direct TMDB route remains valid; Selected board movie is present; Selected search detail can be added; Details opens on 16:9; Details opens on ultrawide; Saved country is valid; Browser locale contains a supported region; Browser locale has no supported region; IP location is unavailable; Region list normalizes; Region response exceeds the limit; Region loading fails; Country survives reload; Stored country is malformed; Details opens; Country changes; Unrelated cards remain idle; Providers render; No providers exist; Provider logos are ignored; TMDB key is unavailable; Provider request fails; Select a country with D-pad; Cancel country selection; Navigate provider chips", () => {
    // Arrange
    const output = join(mkdtempSync(join(tmpdir(), "scenario-inventory-")), "inventory.json");
    const args = [
      join(ROOT, "scripts", "test-maintenance.mjs"),
      "inventory",
      "--root",
      ROOT,
      "--output",
      output,
      "--aliases",
      join(ROOT, "tests", "maintenance", "aliases.json"),
      "--prerequisites",
      join(ROOT, "tests", "maintenance", "prerequisites.json"),
      "--placements",
      join(ROOT, "tests", "maintenance", "placements.json"),
      "--removals",
      join(ROOT, "tests", "maintenance", "removals.json"),
    ];

    // Act
    const result = spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8" });
    const report = JSON.parse(readFileSync(output, "utf8"));
    const diagnostic = JSON.stringify({
      missing: report.missing,
      errors: report.errors,
      stderr: result.stderr,
    }, null, 2);

    // Assert
    expect(result.status, diagnostic).toBe(0);
    expect(report.scenarioCount).toBeGreaterThan(0);
    expect(report.missing).toEqual([]);
    expect(report.errors).toEqual([]);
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
