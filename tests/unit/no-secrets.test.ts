import { describe, expect, it } from "vitest";
import { findSecrets, repoFiles } from "../support/secrets";

const file = (path: string, content: string) => ({ path, content });

describe("no secrets in the repository", () => {
  it("No key in tracked files: nothing but .env.example names the key, and it is empty", () => {
    // Arrange
    const files = repoFiles();

    // Act
    const problems = findSecrets(files);

    // Assert
    expect(files.some((f) => f.path === ".env.example")).toBe(true);
    const assignments = (files.find((f) => f.path === ".env.example")?.content ?? "")
      .split("\n")
      .filter((line) => line.trim() !== "" && !line.trim().startsWith("#"));
    expect(assignments).toEqual(["PUBLIC_TMDB_API_KEY="]);
    expect(problems).toEqual([]);
  });

  it("fails on a file that assigns a literal key", () => {
    // Arrange
    const files = [
      file("src/leak.ts", "const x = 1;\nPUBLIC_TMDB_API_KEY=abc123def456\n"),
      file("deploy.yml", "env:\n  TMDB_API_KEY: 0123456789abcdef\n"),
      file("scripts/run.sh", "export PUBLIC_TMDB_API_KEY='abc123'\n"),
      file(".env.example", "PUBLIC_TMDB_API_KEY=abc123\n"),
    ];

    // Act
    const problems = findSecrets(files);

    // Assert
    expect(problems).toEqual([
      "src/leak.ts:2: assigns a TMDB key",
      "deploy.yml:2: assigns a TMDB key",
      "scripts/run.sh:1: assigns a TMDB key",
      ".env.example:1: assigns a TMDB key",
    ]);
  });

  it("fails on a tracked .env file, whatever it contains", () => {
    // Arrange
    const files = [file(".env", "OTHER=1\n"), file("config/.env.production", ""), file(".env.example", "PUBLIC_TMDB_API_KEY=\n")];

    // Act
    const problems = findSecrets(files);

    // Assert
    expect(problems).toEqual([".env: tracked env file", "config/.env.production: tracked env file"]);
  });

  it("accepts empty values and run-time references such as CI secrets", () => {
    // Arrange
    const files = [
      file(".env.example", "PUBLIC_TMDB_API_KEY=\n"),
      file(".github/workflows/ci.yml", "        env:\n          PUBLIC_TMDB_API_KEY: ${{ secrets.TMDB_API_KEY }}\n"),
      file("compose.yaml", "    environment:\n      - PUBLIC_TMDB_API_KEY=${PUBLIC_TMDB_API_KEY:-}\n"),
      file("src/env.d.ts", "  readonly PUBLIC_TMDB_API_KEY?: string;\n"),
      file("README.md", "Set `PUBLIC_TMDB_API_KEY` in `.env`.\n"),
    ];

    // Act
    const problems = findSecrets(files);

    // Assert
    expect(problems).toEqual([]);
  });
});
