import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

describe("interface reference contracts", () => {
  it("defines the five-change reference-first sequence and governing rules", () => {
    // Arrange
    const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
    const terms = [
      "update-interface-reference-contracts",
      "polish-minimal-board-shell",
      "simplify-add-dialog-controls",
      "refine-details-panel-surface",
      "prune-obsolete-ui-and-tests",
    ];

    // Act
    const positions = terms.map((term) => guide.indexOf(term));

    // Assert
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(guide).toContain("Impeccable");
    expect(guide).toContain("Docker");
    expect(guide).toContain("mcr.microsoft.com/playwright:v1.66.0-noble");
    expect(guide).toContain("final cleanup");
  });

  it("defines RFC 2119 references and automated proof", () => {
    // Arrange
    const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");

    // Act
    const terms = ["RFC 2119", "RFC 8174", "MUST", "SHOULD", "MAY", "Arrange", "Act", "Assert"];
    const missing = terms.filter((term) => !guide.includes(term));

    // Assert
    expect(missing).toEqual([]);
  });

  it("documents footerless, squircle, and complete-focus references", () => {
    // Arrange
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const markdownMissing = ["footerless", "head metadata", "squircle", "complete", "four sides", "gutter"].filter(
      (term) => !markdown.toLowerCase().includes(term.toLowerCase()),
    );
    const pairedMissing = ["footerless", "squircle", "complete", "four sides", "gutter"].filter(
      (term) => !design.toLowerCase().includes(term.toLowerCase()),
    );

    // Assert
    expect(markdownMissing).toEqual([]);
    expect(pairedMissing).toEqual([]);
    expect(design).not.toContain('"name": "Compact Footer"');
    expect(product.toLowerCase()).not.toContain("compact footer");
  });

  it("documents the pinned Docker browser command", () => {
    // Arrange
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");

    // Act
    const hostInstall = /playwright install chromium/i.test(readme);
    const dockerCommand = readme.includes("docker compose run --rm browser-test");
    const hostAllLevels = /pnpm test\s+# unit \+ integration \+ accessibility/.test(readme);
    const currentDetails = readme.includes("Watch and About controls");

    // Assert
    expect(hostInstall).toBe(false);
    expect(dockerCommand).toBe(true);
    expect(hostAllLevels).toBe(false);
    expect(currentDetails).toBe(true);
  });

  it("pins Playwright and removes host browser installation", () => {
    // Arrange
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
      devDependencies: Record<string, string>;
    };
    const dockerfile = readFileSync(join(ROOT, "Dockerfile"), "utf8");
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");
    const ci = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");

    // Act
    const refs = [dockerfile, readme, ci].join("\n");

    // Assert
    expect(pkg.devDependencies.playwright).toBe("1.66.0");
    expect(refs).toContain("mcr.microsoft.com/playwright:v1.66.0-noble");
    expect(refs).not.toMatch(/playwright install(?: [^\n]*)?/i);
  });

  it("defines a dedicated Docker browser-test service", () => {
    // Arrange
    const compose = parse(readFileSync(join(ROOT, "compose.yaml"), "utf8")) as {
      services: Record<string, { image?: string; command?: string[] }>;
    };

    // Act
    const service = compose.services["browser-test"];

    // Assert
    expect(service).toBeDefined();
    expect(service?.image).toBe("mcr.microsoft.com/playwright:v1.66.0-noble");
    expect(JSON.stringify(service?.command ?? [])).toContain("pnpm test:a11y");
  });
});
