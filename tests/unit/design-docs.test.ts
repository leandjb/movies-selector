import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseColor } from "../support/color";
import { customProperties } from "../support/css";
import { ROOT, walk } from "../support/files";

const tokens = customProperties("src/styles/tokens.css");
const isColor = (value: string): boolean => {
  try {
    parseColor(value);
    return true;
  } catch {
    return false;
  }
};
const colorTokens = Object.entries(tokens).filter(([, v]) => isColor(v));
const norm = (v: string) => v.replace(/\s+/g, "").toLowerCase();

/** The `colors:` map of DESIGN.md's YAML frontmatter, read line by line (no YAML dependency). */
function frontmatterColors(markdown: string): Record<string, string> {
  const front = /^---\n([\s\S]*?)\n---/.exec(markdown)?.[1] ?? "";
  const block = /^colors:\n((?:[ ]{2}.+\n?)+)/m.exec(front)?.[1] ?? "";
  const colors: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const m = /^\s{2}([\w-]+):\s*"(.+)"\s*$/.exec(line);
    if (m) colors[m[1]!] = m[2]!;
  }
  return colors;
}

describe("design documentation", () => {
  it("defines the approved product route and synchronized implementation terms", () => {
    // Arrange
    const product = readFileSync(join(ROOT, "PRODUCT.md"), "utf8");

    // Act
    const missingProduct = [
      "one-board UI",
      "full Details side panel",
      "redirect-only legacy route",
      "deterministic Colombia fallback",
      "global request coordination",
      "seeded Star Wars prequel trilogy",
    ].filter((term) => !product.toLowerCase().includes(term.toLowerCase()));

    // Assert
    expect(missingProduct).toEqual([]);
  });

  it("keeps README architecture and route terms synchronized", () => {
    // Arrange
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");

    // Act
    const missingReadme = ["one-board UI", "legacy-route redirect", "global request coordinator", "seeded prequel trilogy"].filter(
      (term) => !readme.toLowerCase().includes(term.toLowerCase()),
    );

    // Assert
    expect(missingReadme).toEqual([]);
  });

  it("defines the narrative board composition: Product and design sources agree; Reference composition is complete", () => {
    // Arrange
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");

    // Act
    const terms = [
      "sticky status bar",
      "fixed readiness",
      "larger text-first controls",
      "Close",
      "bounded panel scroll",
      "footerless shell",
      "source action",
      "squircle",
      "English",
      "no-emoji",
    ];
    const missingMarkdown = terms.filter((term) => !markdown.toLowerCase().includes(term.toLowerCase()));

    // Assert
    expect(missingMarkdown).toEqual([]);
  });

  it("keeps the machine-readable board composition synchronized: A later component changes", () => {
    // Arrange
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const terms = [
      "sticky status bar",
      "fixed readiness",
      "larger text-first controls",
      "Close",
      "bounded panel scroll",
      "footerless",
      "source action",
      "squircle",
      "English",
      "no-emoji",
    ];
    const missingDesign = terms.filter((term) => !design.toLowerCase().includes(term.toLowerCase()));

    // Assert
    expect(missingDesign).toEqual([]);
  });

  it("detects application-authored emoji in Astro, TypeScript, CSS, and design recipes", () => {
    // Arrange
    const authoredFiles = [
      ...walk(join(ROOT, "src"), (name) => /\.(?:astro|ts|css)$/.test(name)),
      join(ROOT, ".impeccable/design.json"),
    ];
    const emoji = /[\u{2600}-\u{27BF}\u{2B50}\u{1F300}-\u{1FAFF}]/u;

    // Act
    const offenders = authoredFiles
      .filter((file) => emoji.test(readFileSync(file, "utf8")))
      .map((file) => file.slice(ROOT.length + 1).replaceAll("\\", "/"));

    // Assert
    expect(offenders).toEqual([]);
  });

  it("matches controller and resource contracts in .impeccable/design.json", () => {
    // Arrange
    const design = readFileSync(join(ROOT, ".impeccable/design.json"), "utf8");

    // Act
    const contracts = ["strict TypeScript", "D-pad", "resource-limit", "security boundary"].every((term) =>
      design.toLowerCase().includes(term.toLowerCase()),
    );

    // Assert
    expect(contracts).toBe(true);
  });

  it("defines stateful controllers D-pad geometry resource limits and security boundary", () => {
    // Arrange
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");

    // Act
    const contracts = ["strict TypeScript", "stateful", "D-pad", "resource-limit", "security boundary"].every((term) =>
      markdown.toLowerCase().includes(term.toLowerCase()),
    );

    // Assert
    expect(contracts).toBe(true);
  });

  it("declares color tokens to compare", () => {
    // Arrange
    const names = colorTokens.map(([n]) => n);

    // Act
    const hasCore = ["ground-top", "pane-tint-min", "text", "accent"].every((n) => names.includes(n));

    // Assert
    expect(hasCore).toBe(true);
  });

  it("lists every color token of tokens.css with the same value in DESIGN.md frontmatter", () => {
    // Arrange
    const documented = frontmatterColors(readFileSync(join(ROOT, "DESIGN.md"), "utf8"));

    // Act
    const mismatches = colorTokens
      .filter(([name, value]) => norm(documented[name] ?? "") !== norm(value))
      .map(([name, value]) => `${name}: tokens=${value} DESIGN.md=${documented[name] ?? "(missing)"}`);

    // Assert
    expect(mismatches).toEqual([]);
  });

  it("lists every color token of tokens.css with the same value in .impeccable/design.json", () => {
    // Arrange
    const design = JSON.parse(readFileSync(join(ROOT, ".impeccable/design.json"), "utf8")) as {
      extensions: { colorMeta: Record<string, { canonical: string }> };
    };

    // Act
    const mismatches = colorTokens
      .filter(([name, value]) => norm(design.extensions.colorMeta[name]?.canonical ?? "") !== norm(value))
      .map(([name, value]) => `${name}: tokens=${value} design.json=${design.extensions.colorMeta[name]?.canonical ?? "(missing)"}`);

    // Assert
    expect(mismatches).toEqual([]);
  });

  it("documents every radius token in DESIGN.md frontmatter", () => {
    // Arrange
    const markdown = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
    const radii = Object.entries(tokens).filter(([n]) => n.startsWith("radius-"));

    // Act
    const missing = radii.filter(([n, v]) => !new RegExp(`^\\s{2}${n.replace("radius-", "")}:\\s*"${v}"`, "m").test(markdown)).map(([n]) => n);

    // Assert
    expect(missing).toEqual([]);
  });
});
