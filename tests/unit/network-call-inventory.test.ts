import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT, walk } from "../support/files";

describe("network call inventory", () => {
  it("Application network call sites use the coordinator instead of direct fetch", () => {
    // Arrange
    const sourceFiles = walk(join(ROOT, "src"), (name) =>
      name.endsWith(".ts") || name.endsWith(".astro"),
    );

    // Act
    const bypasses = sourceFiles.flatMap((file) => {
      if (file.endsWith("src/lib/request-coordinator.ts")) return [];
      const source = readFileSync(file, "utf8");
      return source.split(/\r?\n/u).flatMap((line, index) => {
        const bypass = /\b(?:globalThis\.fetch|doFetch\s*\(|fetchImpl\s*\(|this\.fetchImpl\s*\()/u.test(line);
        return bypass ? [`${file.slice(ROOT.length + 1)}:${index + 1}:${line.trim()}`] : [];
      });
    });

    // Assert
    expect(bypasses, `Direct runtime fetch bypasses:\n${bypasses.join("\n")}`).toEqual([]);
  });
});
