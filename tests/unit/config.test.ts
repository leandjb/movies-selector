import { describe, expect, it } from "vitest";
import { readConfig } from "../../src/lib/config";

describe("build configuration", () => {
  it("enables TMDB when a key is present and trims it", () => {
    // Arrange
    const env = { PUBLIC_TMDB_API_KEY: "  abc123  " };

    // Act
    const config = readConfig(env);

    // Assert
    expect(config).toEqual({ tmdbKey: "abc123", tmdbEnabled: true });
  });

  it("Keyless build uses IMDb only: an unset or blank key disables TMDB", () => {
    // Arrange
    const envs = [{}, { PUBLIC_TMDB_API_KEY: "" }, { PUBLIC_TMDB_API_KEY: "   " }];

    // Act
    const configs = envs.map(readConfig);

    // Assert
    expect(configs.every((c) => !c.tmdbEnabled && c.tmdbKey === "")).toBe(true);
  });
});
