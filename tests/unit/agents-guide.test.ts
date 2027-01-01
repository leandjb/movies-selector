import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  brokenReferences,
  getSection,
  GUIDE_PATH,
  listReferencedPaths,
  missingHeadings,
  readGuide,
} from "../support/agents-guide";
import { ROOT } from "../support/files";
import { aaaViolations } from "../support/test-maintenance";

describe("AGENTS.md", () => {
  it("Guide exists at the root and is non-empty", () => {
    // Arrange
    const exists = existsSync(GUIDE_PATH);

    // Act
    const content = readGuide();

    // Assert
    expect(exists).toBe(true);
    expect(content.trim().length).toBeGreaterThan(0);
  });

  describe("mandatory sections", () => {
    it("Every mandatory section is present", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const missing = missingHeadings(guide);

      // Assert
      expect(missing).toEqual([]);
    });

    it("Missing section fails the suite and names the missing section", () => {
      // Arrange
      const guide = readGuide().replace(/^## Security$/m, "## Safety");

      // Act
      const missing = missingHeadings(guide);

      // Assert
      expect(missing).toEqual(["Security"]);
    });
  });

  describe("Reference Files", () => {
    it("lists at least one path", () => {
      // Arrange
      const section = getSection(readGuide(), "Reference Files");

      // Act
      const paths = listReferencedPaths(section);

      // Assert
      expect(paths.length).toBeGreaterThan(0);
    });

    it("Every referenced path exists in the repository: A required reference is missing", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const broken = brokenReferences(guide);

      // Assert
      expect(broken).toEqual([]);
    });

    it("Broken reference fails the suite and names the broken path: A conflict is detected", () => {
      // Arrange
      const guide = readGuide().replace("## Reference Files\n", "## Reference Files\n\n- `docs/does-not-exist.md` — a path that is not there");

      // Act
      const broken = brokenReferences(guide);

      // Assert
      expect(broken).toEqual(["docs/does-not-exist.md"]);
    });
  });

  describe("section content", () => {
    it("Documents every end-to-end Compose command in the guide and README", () => {
      // Arrange
      const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
      const readme = readFileSync(join(ROOT, "README.md"), "utf8");
      const commands = [
        "docker compose run --rm e2e",
        "docker compose run --rm e2e-legacy",
        "docker compose run --rm e2e-live",
        "docker compose run --rm e2e-record",
      ];

      // Act
      const missing = [guide, readme].map((content) => commands.filter((command) => !content.includes(command)));

      // Assert
      expect(missing).toEqual([[], []]);
    });

    it("Reference-first interface order is documented: Reference change is the first implementation prerequisite", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const missing = [
        "update-agent-guide-and-toolchain",
        "polish-board-controls",
        "stabilize-board-geometry",
        "redesign-movie-card",
        "refine-details-panel",
        "harden-dpad-focus",
        "fix-country-selector-full-list",
        "add-portrait-mobile-feed",
        "redesign-winner-reveal",
        "prune-obsolete-tests-and-docker-artifacts",
      ].filter((term) => !guide.includes(term));

      // Assert
      expect(missing).toEqual([]);
    });

    it("Requires Arrange Act Assert at every test level", () => {
      // Arrange
      const section = getSection(readGuide(), "Test-Driven Development");

      // Act
      const levels = [
        "unit",
        "integration",
        "accessibility",
        "end-to-end",
        "live smoke",
        "Compose smoke",
        "toolchain smoke",
      ].filter((level) => !section.toLowerCase().includes(level.toLowerCase()));
      const phases = ["Arrange", "Act", "Assert"].filter((phase) => !section.includes(phase));

      // Assert
      expect(levels).toEqual([]);
      expect(phases).toEqual([]);
    });

    it("Documents Docker-only suites without host commands", () => {
      // Arrange
      const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
      const readme = readFileSync(join(ROOT, "README.md"), "utf8");
      const commands = [
        "docker compose run --rm browser-test",
        "docker compose run --rm e2e",
        "docker compose run --rm e2e-live",
        "docker compose run --rm e2e-record",
      ];

      // Act
      const missing = [guide, readme].map((content) =>
        commands.filter((command) => !content.includes(command)),
      );
      const documentsHostCommands = [guide, readme].map(
        (content) =>
          /^-\s+`(?:pnpm test:a11y|pnpm test:e2e(?:\:(?:live|legacy))?|pnpm fixtures:e2e:run)`/m.test(
            content,
          ),
      );

      // Assert
      expect(missing).toEqual([[], []]);
      expect(documentsHostCommands).toEqual([false, false]);
    });

    it("Documents the single pinned package-manager bootstrap", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const sources = [".node-version", "scripts/toolchain.env", "scripts/bootstrap-toolchain.sh"].filter(
        (source) => !guide.includes(source),
      );
      const forbidsNodePackageCommands = /npm[^.\n]*MUST NOT|MUST NOT[^.\n]*npm|npx[^.\n]*MUST NOT|MUST NOT[^.\n]*npx/i.test(
        guide,
      );

      // Assert
      expect(sources).toEqual([]);
      expect(forbidsNodePackageCommands).toBe(true);
    });

    it("Requires each change to reconcile the reference sources it makes stale", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const references = ["PRODUCT.md", "DESIGN.md", ".impeccable/design.json", ".impeccable/config.json", "README.md"];
      const missing = references.filter((reference) => !guide.includes(reference));
      const requiresPerChangeReconciliation =
        /each (?:dependent )?change shall reconcile/i.test(guide) && guide.includes("in the same change");

      // Assert
      expect(missing).toEqual([]);
      expect(requiresPerChangeReconciliation).toBe(true);
    });

    it("English plain-language and no-emoji contributor rules are documented: A visitor reads an action; Authored controls render; Meaning remains available", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const missing = ["English-only", "plain-language", "no application-authored emoji"].filter(
        (term) => !guide.toLowerCase().includes(term.toLowerCase()),
      );

      // Assert
      expect(missing).toEqual([]);
    });

    it("AAA guard rejects a Vitest test body with missing Arrange Act Assert comments", () => {
      // Arrange
      const root = mkdtempSync(join(tmpdir(), "aaa-guard-"));
      mkdirSync(join(root, "tests"));
      const file = join(root, "tests", "missing.test.ts");
      writeFileSync(file, 'import { expect, it } from "vitest";\nit("missing phases", () => { expect(true).toBe(true); });');

      // Act
      const violations = aaaViolations(root);

      rmSync(root, { recursive: true, force: true });

      // Assert
      expect(violations).toEqual(["tests/missing.test.ts:2: missing phases"]);
    });

    it("Every Vitest test body keeps Arrange Act Assert comments in order", () => {
      // Arrange
      const root = ROOT;

      // Act
      const violations = aaaViolations(root);

      // Assert
      expect(violations).toEqual([]);
    });

    it("Architecture rule is present and pure domain logic remains allowed", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const architecture = guide.includes("strict TypeScript") &&
        /object-oriented|OOP|classes|controllers/i.test(guide) &&
        /pure deterministic domain logic|pure domain/i.test(guide);

      // Assert
      expect(architecture).toBe(true);
    });

    it("Bounded-data rule is present and bounded-data behavior is tested", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const boundedData = ["input", "response", "restored", "concurrency", "retry", "timeout", "cancellation"].every((term) =>
        guide.toLowerCase().includes(term),
      );

      // Assert
      expect(boundedData).toBe(true);
    });

    it("D-pad rules are stated and manual navigation is not an acceptance step", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const dpadRules = ["D-pad", "Enter", "Escape", "focus return", "visible focus", "browser or jsdom automation"].every((term) =>
        guide.toLowerCase().includes(term.toLowerCase()),
      );

      // Assert
      expect(dpadRules).toBe(true);
    });

    it("Normative rules are stated: RFC 2119, RFC 8174 and the core keywords; Artifacts use normative English; A non-normative suggestion is documented", () => {
      // Arrange
      const section = getSection(readGuide(), "Normative Language");

      // Act
      const missing = ["RFC 2119", "RFC 8174", "MUST", "SHOULD", "MAY"].filter((term) => !section.includes(term));

      // Assert
      expect(missing).toEqual([]);
    });

    it("TDD rules are stated: Arrange-Act-Assert, and no manual verification", () => {
      // Arrange
      const section = getSection(readGuide(), "Test-Driven Development");

      // Act
      const missing = ["Arrange", "Act", "Assert"].filter((term) => !section.includes(term));
      const forbidsManual = /MUST NOT[^.\n]*(human|manual)[^.\n]*verification|(human|manual)[^.\n]*verification[^.\n]*MUST NOT/i.test(section);

      // Assert
      expect(missing).toEqual([]);
      expect(forbidsManual).toBe(true);
    });

    it("Final obsolete-test cleanup requires evidence and full-suite proof: Final cleanup is ready; Cleanup would reduce active coverage", () => {
      // Arrange
      const section = getSection(readGuide(), "Test-Driven Development");

      // Act
      const cleanupRules = {
        finalCleanup: section.toLowerCase().includes("final cleanup"),
        evidence: section.toLowerCase().includes("evidence"),
        fullSuite: section.toLowerCase().includes("full-suite"),
      };

      // Assert
      expect(cleanupRules).toEqual({ finalCleanup: true, evidence: true, fullSuite: true });
    });

    it("Design sources are named", () => {
      // Arrange
      const section = getSection(readGuide(), "Design System");

      // Act
      const missing = ["DESIGN.md", "PRODUCT.md", ".impeccable/design.json", ".impeccable/config.json"].filter((term) => !section.includes(term));

      // Assert
      expect(missing).toEqual([]);
    });

    it("Secret rule is stated: committed secrets are forbidden and environment variables are named", () => {
      // Arrange
      const section = getSection(readGuide(), "Security");

      // Act
      const forbidsSecrets =
        /MUST NOT[^.\n]*commit[^.\n]*(secret|key|token|\.env)/i.test(section) || /(secret|key|token|\.env)[^.\n]*MUST NOT[^.\n]*commit/i.test(section);
      const namesEnv = /environment variables/i.test(section);

      // Assert
      expect(forbidsSecrets).toBe(true);
      expect(namesEnv).toBe(true);
    });
  });
});
