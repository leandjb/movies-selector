import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  brokenReferences,
  getSection,
  GUIDE_PATH,
  listReferencedPaths,
  missingHeadings,
  readGuide,
} from "../support/agents-guide";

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

    it("Every referenced path exists in the repository", () => {
      // Arrange
      const guide = readGuide();

      // Act
      const broken = brokenReferences(guide);

      // Assert
      expect(broken).toEqual([]);
    });

    it("Broken reference fails the suite and names the broken path", () => {
      // Arrange
      const guide = readGuide().replace("## Reference Files\n", "## Reference Files\n\n- `docs/does-not-exist.md` — a path that is not there");

      // Act
      const broken = brokenReferences(guide);

      // Assert
      expect(broken).toEqual(["docs/does-not-exist.md"]);
    });
  });

  describe("section content", () => {
    it("Normative rules are stated: RFC 2119, RFC 8174 and the core keywords", () => {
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
