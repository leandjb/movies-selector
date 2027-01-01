import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

describe("interface reference contracts", () => {
  it("keeps the six reference surfaces active under the governing contract", () => {
    // Arrange
    const references = [
      ["AGENTS.md", readFileSync(join(ROOT, "AGENTS.md"), "utf8")],
      ["PRODUCT.md", readFileSync(join(ROOT, "PRODUCT.md"), "utf8")],
      ["DESIGN.md", readFileSync(join(ROOT, "DESIGN.md"), "utf8")],
      [".impeccable/design.json", readFileSync(join(ROOT, ".impeccable/design.json"), "utf8")],
      [".impeccable/config.json", readFileSync(join(ROOT, ".impeccable/config.json"), "utf8")],
      ["README.md", readFileSync(join(ROOT, "README.md"), "utf8")],
    ] as const;

    // Act
    const emptyReferences = references.filter(([, content]) => content.trim().length === 0).map(([path]) => path);
    const guide = references[0][1];

    // Assert
    expect(emptyReferences).toEqual([]);
    expect(references.slice(1).every(([path]) => guide.includes(path))).toBe(true);
  });

  it("defines the ten-change reference-first sequence and governing rules", () => {
    // Arrange
    const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
    const terms = [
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
    ];

    // Act
    const positions = terms.map((term) => guide.indexOf(term));

    // Assert
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(guide.lastIndexOf(terms.at(-1)!)).toBeGreaterThan(positions.at(-2)!);
    expect(guide).toContain("Impeccable");
    expect(guide).toContain("Docker");
    expect(guide).toContain("mcr.microsoft.com/playwright:v1.66.0-noble");
    expect(guide).toContain("final cleanup");
  });

  it("Reference documents state the floor", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");

    // Act
    const references = [product, readme].map((content) => content.toLowerCase());
    const floorTerms = references.map((content) =>
      ["chromium 79", "webos tv 6.x", "chrome/79.0.3945.79"].every((term) => content.includes(term)),
    );

    // Assert
    expect(floorTerms).toEqual([true, true]);
  });

  it("Older engines are out of scope", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");

    // Act
    const references = [product, readme];
    const supportStatements = references.map((content) => content.toLowerCase().replace(/\s+/g, " "));

    // Assert
    expect(
      supportStatements.map((content) => /(?:engines )?older than chromium 79 (?:are|is) (?:not supported|unsupported)/.test(content)),
    ).toEqual([true, true]);
  });

  it("Names the end-to-end and live smoke test levels", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");

    // Act
    const levels = ["end-to-end", "live smoke"].map((level) => product.toLowerCase().includes(level));

    // Assert
    expect(levels).toEqual([true, true]);
  });

  it("defines RFC 2119 references and automated proof", () => {
    // Arrange
    const guide = readFileSync(join(ROOT, "AGENTS.md"), "utf8");

    // Act
    const terms = ["RFC 2119", "RFC 8174", "MUST", "SHOULD", "MAY", "Arrange", "Act", "Assert"];
    const missing = terms.filter((term) => !guide.includes(term));

    // Assert
    expect(missing).toEqual([]);
    expect(guide).toMatch(/MUST NOT[^.\n]*(human|manual)[^.\n]*verification/i);
  });

  it("pairs first-load TV focus ownership across product and design references", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const references = [product, markdown, design].map((content) => content.toLowerCase());
    const firstLoadTerms = references.map((content) => [
      content.includes("first load"),
      content.includes("selected or first card"),
      content.includes("add movies"),
      content.includes("without pointer"),
    ]);

    // Assert
    expect(firstLoadTerms).toEqual([
      [true, true, true, true],
      [true, true, true, true],
      [true, true, true, true],
    ]);
  });

  it("pairs the LG WebOS remote flow across product and design references", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const references = [product, markdown, design].map((content) => content.toLowerCase());
    const webOsCodes = references.map((content) =>
      ["lg webos", "13", "37", "38", "39", "40", "461"].every((term) => content.includes(term)),
    );

    // Assert
    expect(webOsCodes).toEqual([true, true, true]);
  });

  it("pairs transparent Add-dialog text with the readable and machine contracts", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const references = [product, markdown, design].map((content) => content.toLowerCase());
    const transparentTerms = references.map(
      (content) =>
        content.includes("add dialog") &&
        content.includes("headings and choice labels") &&
        content.includes("transparent") &&
        content.includes("outer modal"),
    );

    // Assert
    expect(transparentTerms).toEqual([true, true, true]);
  });

  it("pairs the responsive Winner Results contract across product and design references", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const references = [product, markdown, design].map((content) => content.toLowerCase());
    const winnerTerms = references.map((content) =>
      content.includes("winner") &&
      content.includes("2 / 3") &&
      content.includes("ranked") &&
      (content.includes("side by side") || content.includes("side-by-side")) &&
      content.includes("stack") &&
      content.includes("reduced motion"),
    );

    // Assert
    expect(winnerTerms).toEqual([true, true, true]);
  });

  it("pairs selector-independent right-side Details geometry", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const references = [product, markdown, design].map((content) => content.toLowerCase());
    const detailsTerms = references.map(
      (content) =>
        content.includes("selector-independent") &&
        content.includes("right-side") &&
        content.includes("details") &&
        content.includes("columns"),
    );

    // Assert
    expect(detailsTerms).toEqual([true, true, true]);
  });

  it("documents footerless, squircle, and complete gold focus references", () => {
    // Arrange
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const markdownMissing = ["footerless", "head metadata", "squircle", "complete", "gold", "four sides", "gutter"].filter(
      (term) => !markdown.toLowerCase().includes(term.toLowerCase()),
    );
    const pairedMissing = ["footerless", "squircle", "complete", "gold", "four sides", "gutter"].filter(
      (term) => !design.toLowerCase().includes(term.toLowerCase()),
    );

    // Assert
    expect(markdownMissing).toEqual([]);
    expect(pairedMissing).toEqual([]);
    expect(product.toLowerCase()).toContain("complete gold");
    expect(markdown.toLowerCase()).toContain("3px solid accent");
    expect(design).toContain("3px solid accent");
    expect(design).not.toContain('"name": "Compact Footer"');
    expect(product.toLowerCase()).not.toContain("compact footer");
  });

  it("keeps one inset gold focus recipe with a composed dark separator", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");
    const components = readFileSync(join(ROOT, "src/styles/components.css"), "utf8");

    // Act
    const externalOffsets = `${layout}\n${components}`.match(/outline-offset:\s*(?!-)(?:\d|\.)/g) ?? [];
    const recipe = layout.match(/html :focus-visible\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

    // Assert
    expect(externalOffsets).toEqual([]);
    expect(recipe).toContain("outline: 3px solid var(--accent)");
    expect(recipe).toContain("outline-offset: -5px");
    expect(recipe).toContain("inset 0 0 0 2px var(--ground-bottom)");
    expect(recipe).toContain("var(--component-shadow");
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
    const dockerfile = readFileSync(join(ROOT, "Dockerfile"), "utf8");
    const compose = parse(readFileSync(join(ROOT, "compose.yaml"), "utf8")) as {
      services: Record<string, { build?: { target?: string }; command?: string[] }>;
    };

    // Act
    const service = compose.services["browser-test"];

    // Assert
    expect(service).toBeDefined();
    expect(service?.build?.target).toBe("browser-toolchain");
    expect(dockerfile).toContain("FROM mcr.microsoft.com/playwright:v1.66.0-noble AS browser-toolchain");
    expect(JSON.stringify(service?.command ?? [])).toContain("pnpm test:a11y");
  });
});
