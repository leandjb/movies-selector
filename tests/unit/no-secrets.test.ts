import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  findFixtureSecrets,
  sanitizeRecording,
  type RecordedResponse,
} from "../support/e2e-fixtures";
import { ROOT, walk } from "../support/files";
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

  it("Fixtures are key-free", () => {
    // Arrange
    const directory = join(ROOT, "tests/fixtures/e2e");
    const fixtures = existsSync(directory)
      ? walk(directory, (name) => name.endsWith(".json")).map((path) => ({
          path: path.slice(ROOT.length + 1),
          content: readFileSync(path, "utf8"),
        }))
      : [];

    // Act
    const problems = findFixtureSecrets(fixtures);

    // Assert
    expect(problems).toEqual([]);
  });

  it("Sanitizer removes known credential-like request and header samples", () => {
    // Arrange
    const samples: RecordedResponse = {
      method: "GET",
      url: "https://api.themoviedb.org/3/movie/1?api_key=secret-key&language=en",
      status: 200,
      headers: {
        "content-type": "application/json",
        authorization: "Bearer secret-token",
        cookie: "session=secret-cookie",
        "set-cookie": "session=secret-cookie",
      },
      body: "{\"ok\":true}",
      sourceUrl: "https://app.example.test/",
      recordedAt: "2026-12-29T00:00:00.000Z",
    };

    // Act
    const sanitized = sanitizeRecording(samples);

    // Assert
    expect(sanitized.url).toBe("https://api.themoviedb.org/3/movie/1?language=en");
    expect(sanitized.headers).toEqual({ "content-type": "application/json" });
    expect(sanitized.body).toBe(samples.body);
  });
});
