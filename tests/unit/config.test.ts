import { describe, expect, it } from "vitest";
import { readConfig } from "../../src/lib/config";

const KEY = "0123456789abcdef0123456789ABCDEF";
const V4 = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJhYmMifQ.c2lnbmF0dXJlLXZhbHVl";

describe("build configuration", () => {
  it("v3 key enables TMDB and is trimmed", () => {
    // Arrange
    const env = { PUBLIC_TMDB_API_KEY: `  ${KEY}\n` };

    // Act
    const config = readConfig(env);

    // Assert
    expect(config).toEqual({ tmdbKey: KEY, tmdbEnabled: true });
    expect(config.warning).toBeUndefined();
  });

  it("Blank key uses IMDb transport only: Keyless build uses IMDb only and Blank or unset stays keyless", () => {
    // Arrange
    const envs = [{}, { PUBLIC_TMDB_API_KEY: "" }, { PUBLIC_TMDB_API_KEY: "   " }];

    // Act
    const configs = envs.map(readConfig);

    // Assert
    expect(configs.every((c) => !c.tmdbEnabled && c.tmdbKey === "" && c.warning === undefined)).toBe(true);
  });

  it("Malformed key uses IMDb transport only: v4 token leaves the build keyless and the value is not exposed", () => {
    // Arrange
    const env = { PUBLIC_TMDB_API_KEY: V4 };

    // Act
    const config = readConfig(env);

    // Assert
    expect(config.tmdbEnabled).toBe(false);
    expect(config.tmdbKey).toBe("");
  });

  it("Wrong shape warns without leaking the value", () => {
    // Arrange
    const envs = [{ PUBLIC_TMDB_API_KEY: V4 }, { PUBLIC_TMDB_API_KEY: "abc123" }, { PUBLIC_TMDB_API_KEY: `${KEY}0` }];

    // Act
    const configs = envs.map(readConfig);

    // Assert
    configs.forEach((c, i) => {
      const value = envs[i]!.PUBLIC_TMDB_API_KEY;
      expect(c.tmdbEnabled).toBe(false);
      expect(c.warning).toContain("PUBLIC_TMDB_API_KEY");
      expect(c.warning).toContain("v3");
      expect(c.warning).not.toContain(value);
      expect(c.warning).not.toContain(value.slice(0, 8));
    });
  });

  it("Misspelled name warns", () => {
    // Arrange
    const env = { PUBLIC_TMBD_API_KEY: KEY };

    // Act
    const config = readConfig(env);

    // Assert
    expect(config.tmdbEnabled).toBe(false);
    expect(config.warning).toContain("PUBLIC_TMBD_API_KEY");
    expect(config.warning).toContain("PUBLIC_TMDB_API_KEY");
    expect(config.warning).not.toContain(KEY);
  });

  it("does not warn about the misspelling when the correct variable is set", () => {
    // Arrange
    const env = { PUBLIC_TMDB_API_KEY: KEY, PUBLIC_TMBD_API_KEY: "x" };

    // Act
    const config = readConfig(env);

    // Assert
    expect(config.tmdbEnabled).toBe(true);
    expect(config.warning).toBeUndefined();
  });
});
