import { describe, expect, it } from "vitest";
import { assertDirectInput, buildLegacyRedirect, extractImdbIds, imdbTitleUrl, isImdbId, parseTitleRefs, parseTmdbParam } from "../../src/lib/links";
import { LimitError } from "../../src/lib/limits";

describe("IMDb link parsing", () => {
  it("extracts the id from a canonical title link", () => {
    // Arrange
    const text = "https://www.imdb.com/title/tt0118881/";

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual(["tt0118881"]);
  });

  it("Locale variants are duplicates of the same movie: locale-prefixed links yield the canonical id", () => {
    // Arrange
    const text = ["https://www.imdb.com/it/title/tt0118881/", "https://m.imdb.com/pt-br/title/tt0118881/?ref_=nv"].join("\n");

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual(["tt0118881", "tt0118881"]);
  });

  it("ignores ?ref_ tracking parameters and trailing path", () => {
    // Arrange
    const text = "imdb.com/title/tt0111161/?ref_=chttp_t_1";

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual(["tt0111161"]);
  });

  it("accepts ids with 7 to 10 digits", () => {
    // Arrange
    const text = ["imdb.com/title/tt1234567", "imdb.com/title/tt1234567890"].join("\n");

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual(["tt1234567", "tt1234567890"]);
  });

  it("Rejection rules are unchanged: ids shorter than 7 digits are rejected", () => {
    // Arrange
    const text = "imdb.com/title/tt123456";

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual([]);
  });

  it("Rejection rules are unchanged: bare ids are rejected", () => {
    // Arrange
    const text = "tt0118881";

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual([]);
  });

  it("Rejection rules are unchanged: non-IMDb domains are rejected", () => {
    // Arrange
    const text = "https://example.com/title/tt0118881/";

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual([]);
  });

  it("returns every link found across several lines in order", () => {
    // Arrange
    const text = "first https://www.imdb.com/title/tt0000001/ and\nhttps://www.imdb.com/title/tt0000002/";

    // Act
    const ids = extractImdbIds(text);

    // Assert
    expect(ids).toEqual(["tt0000001", "tt0000002"]);
  });

  it("returns nothing for empty or non-string input", () => {
    // Arrange
    const inputs = ["", null, undefined, 42];

    // Act
    const results = inputs.map((v) => extractImdbIds(v as unknown as string));

    // Assert
    expect(results).toEqual([[], [], [], []]);
  });

  it("validates ids for the details page", () => {
    // Arrange
    const valid = ["tt0111161", "tt12345678", "tt1234567890"];
    const invalid = ["", "tt12", "0111161", "tt0111161x", "TT0111161", "tt12345678901"];

    // Act
    const results = { valid: valid.map(isImdbId), invalid: invalid.map(isImdbId) };

    // Assert
    expect(results.valid.every(Boolean)).toBe(true);
    expect(results.invalid.some(Boolean)).toBe(false);
  });

  it("builds the IMDb title URL from an id", () => {
    // Arrange
    const id = "tt0111161";

    // Act
    const url = imdbTitleUrl(id);

    // Assert
    expect(url).toBe("https://www.imdb.com/title/tt0111161/");
  });
});

describe("TMDB link parsing", () => {
  it("bounds direct input and parsed title references before mapping", () => {
    // Arrange
    const oversized = "imdb.com/title/tt0000001\n".repeat(205);
    const tooManyRefs = Array.from({ length: 101 }, (_, i) =>
      `https://www.themoviedb.org/movie/${1000 + i}`,
    ).join("\n");

    // Act
    const actions = [
      () => assertDirectInput(oversized),
      () => parseTitleRefs(tooManyRefs),
    ];
    const oversizedResult = (() => {
      try {
        actions[0]!();
        return "accepted";
      } catch (error) {
        return error;
      }
    })();
    const refs = actions[1]!();

    // Assert
    expect(oversizedResult).toBeInstanceOf(LimitError);
    expect(refs).toHaveLength(100);
  });

  it("Canonical and slugged links are recognized", () => {
    // Arrange
    const text = "https://www.themoviedb.org/movie/278\nhttps://www.themoviedb.org/tv/1396-breaking-bad";

    // Act
    const refs = parseTitleRefs(text);

    // Assert
    expect(refs).toEqual([
      { kind: "tmdb", type: "movie", id: 278 },
      { kind: "tmdb", type: "tv", id: 1396 },
    ]);
  });

  it("Localized and decorated links are recognized", () => {
    // Arrange
    const text = [
      "https://www.themoviedb.org/es/movie/278-cadena-perpetua?language=es-ES",
      "themoviedb.org/pt-BR/tv/1396#cast",
    ].join("\n");

    // Act
    const refs = parseTitleRefs(text);

    // Assert
    expect(refs).toEqual([
      { kind: "tmdb", type: "movie", id: 278 },
      { kind: "tmdb", type: "tv", id: 1396 },
    ]);
  });

  it("Other links are not recognized", () => {
    // Arrange
    const text = [
      "https://www.themoviedb.org/person/287-brad-pitt",
      "https://example.com/movie/278",
      "https://notthemoviedb.org/movie/278",
      "278",
    ].join("\n");

    // Act
    const refs = parseTitleRefs(text);

    // Assert
    expect(refs).toEqual([]);
  });

  it("returns IMDb and TMDB references in order of appearance", () => {
    // Arrange
    const text = [
      "https://www.themoviedb.org/movie/278",
      "https://www.imdb.com/title/tt0111161/",
      "https://www.themoviedb.org/tv/1396",
    ].join("\n");

    // Act
    const refs = parseTitleRefs(text);

    // Assert
    expect(refs).toEqual([
      { kind: "tmdb", type: "movie", id: 278 },
      { kind: "imdb", id: "tt0111161" },
      { kind: "tmdb", type: "tv", id: 1396 },
    ]);
  });

  it("returns nothing for empty or non-string input", () => {
    // Arrange
    const inputs = ["", null, undefined, 42];

    // Act
    const results = inputs.map((v) => parseTitleRefs(v as unknown as string));

    // Assert
    expect(results).toEqual([[], [], [], []]);
  });

  it("parses the details page reference form", () => {
    // Arrange
    const valid = ["movie-278", "tv-1396"];
    const invalid = ["", "movie", "movie-", "movie-x", "person-1", "movie-278x", "MOVIE-278", null];

    // Act
    const parsed = valid.map(parseTmdbParam);
    const rejected = invalid.map(parseTmdbParam);

    // Assert
    expect(parsed).toEqual([
      { kind: "tmdb", type: "movie", id: 278 },
      { kind: "tmdb", type: "tv", id: 1396 },
    ]);
    expect(rejected.every((r) => r === null)).toBe(true);
  });
});

describe("legacy Details redirect", () => {
  it("validates IMDb and TMDB refs and keeps redirects under the configured base", () => {
    // Arrange
    const validId = "tt0113277";
    const validTmdb = "movie-949";
    const invalid = ["tt12", "abc", "tt0113277x", "movie-", "person-1"];

    // Act
    const redirects = {
      id: buildLegacyRedirect("/movies-selector/", validId, null, true),
      tmdb: buildLegacyRedirect("/movies-selector/", null, validTmdb, true),
      invalid: invalid.map((value) => isImdbId(value) ? buildLegacyRedirect("/movies-selector/", value, null, true) : buildLegacyRedirect("/movies-selector/", null, value, true)),
      keyless: buildLegacyRedirect("/movies-selector/", null, validTmdb, false),
    };

    // Assert
    expect(redirects.id).toBe("/movies-selector/?id=tt0113277&details=1");
    expect(redirects.tmdb).toBe("/movies-selector/?tmdb=movie-949&details=1");
    expect(redirects.invalid.every((url) => url === null)).toBe(true);
    expect(redirects.keyless).toBe("/movies-selector/?tmdb=movie-949&details=1&error=tmdb-key");
  });
});
