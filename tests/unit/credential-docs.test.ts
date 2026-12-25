import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

const read = (name: string) => readFileSync(join(ROOT, name), "utf8");

describe("credential documentation", () => {
  it("Documentation names every place: README.md and .env.example", () => {
    // Arrange
    const docs = { "README.md": read("README.md"), ".env.example": read(".env.example") };

    // Act
    const missing = Object.entries(docs).flatMap(([name, text]) =>
      [
        ["PUBLIC_TMDB_API_KEY", /PUBLIC_TMDB_API_KEY/],
        ["the .env file", /`?\.env`?/],
        ["the dev Compose service", /\bdev\b/],
        ["the TMDB_API_KEY secret", /(?<!PUBLIC_)TMDB_API_KEY/],
        ["the v3 key", /\bv3\b/],
      ].flatMap(([label, pattern]) => ((pattern as RegExp).test(text) ? [] : [`${name} does not mention ${label}`])),
    );

    // Assert
    expect(missing).toEqual([]);
  });

  it("says a v4 token is not accepted", () => {
    // Arrange
    const text = read("README.md");

    // Act
    const mentionsV4 = /v4/.test(text) && /not accepted|is rejected|refus|never/i.test(text);

    // Assert
    expect(mentionsV4).toBe(true);
  });

  it("documents the fixed CORS transport, keyless privacy, and placeholder degradation", () => {
    // Arrange
    const docs = { "README.md": read("README.md"), "PRODUCT.md": read("PRODUCT.md") };

    // Act
    const missing = Object.entries(docs).flatMap(([name, text]) =>
      [
        ["fixed proxy host", /proxy\.cors\.dev/],
        ["keyless operation", /keyless/i],
        ["credential privacy", /credential[^.\n]*(never|omit|not)/i],
        ["placeholder degradation", /placeholder/i],
      ].flatMap(([label, pattern]) => ((pattern as RegExp).test(text) ? [] : [`${name} does not mention ${label}`])),
    );

    // Assert
    expect(missing).toEqual([]);
  });
});
