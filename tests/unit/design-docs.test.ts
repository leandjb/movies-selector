import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseColor } from "../support/color";
import { customProperties } from "../support/css";
import { ROOT } from "../support/files";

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
