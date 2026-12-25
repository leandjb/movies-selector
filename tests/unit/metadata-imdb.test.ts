import { describe, expect, it } from "vitest";
import { normalizeSuggestion, suggestionUrl, transportUrl } from "../../src/lib/metadata/imdb";

describe("IMDb suggestion normalization", () => {
  it("IMDb fallback hydrates without a score: maps title, year, and poster", () => {
    // Arrange
    const payload = { d: [{ id: "tt0113277", l: "Heat", y: 1995, i: { imageUrl: "https://m.media-amazon.com/heat.jpg" } }] };

    // Act
    const details = normalizeSuggestion("tt0113277", payload);

    // Assert
    expect(details).toEqual({ source: "imdb", title: "Heat", year: 1995, posterUrl: "https://m.media-amazon.com/heat.jpg" });
    expect(details).not.toHaveProperty("rating");
  });

  it("picks the entry matching the id, else the first entry", () => {
    // Arrange
    const payload = { d: [{ id: "tt9", l: "Other" }, { id: "tt1", l: "Match" }] };

    // Act
    const matched = normalizeSuggestion("tt1", payload);
    const fallback = normalizeSuggestion("tt404", payload);

    // Assert
    expect(matched?.title).toBe("Match");
    expect(fallback?.title).toBe("Other");
  });

  it("accepts a string poster and coerces a numeric-string year", () => {
    // Arrange
    const payload = { d: [{ id: "tt1", l: "T", y: "2001", i: "https://img/p.jpg" }] };

    // Act
    const details = normalizeSuggestion("tt1", payload);

    // Assert
    expect(details).toMatchObject({ year: 2001, posterUrl: "https://img/p.jpg" });
  });

  it("a response with no usable fields is a failure", () => {
    // Arrange
    const payloads = [null, {}, { d: [] }, { d: [{ id: "tt1" }] }, { d: "x" }, { d: [null] }];

    // Act
    const results = payloads.map((p) => normalizeSuggestion("tt1", p));

    // Assert
    expect(results).toEqual([null, null, null, null, null, null]);
  });

  it("keeps a partial result when only one field is usable", () => {
    // Arrange
    const payload = { d: [{ id: "tt1", y: 1999 }] };

    // Act
    const details = normalizeSuggestion("tt1", payload);

    // Assert
    expect(details).toEqual({ source: "imdb", title: null, year: 1999, posterUrl: null });
  });

  it("builds the exact CORS transport URL from a fixed IMDb suggestion upstream", () => {
    // Arrange
    const id = "tt0113277";
    const upstream = "https://v3.sg.media-imdb.com/suggestion/x/tt0113277.json";

    // Act
    const url = suggestionUrl(id);
    const outer = transportUrl(id);

    // Assert
    expect(url).toBe(upstream);
    expect(outer).toBe(`https://proxy.cors.dev/${upstream}`);
  });

  it("Arbitrary upstreams cannot be selected and Upstream host cannot be changed by input: title id cannot change hosts", () => {
    // Arrange
    const id = "tt?evil.example";

    // Act
    const outer = transportUrl(id);

    // Assert
    expect(outer).toBe("https://proxy.cors.dev/https://v3.sg.media-imdb.com/suggestion/x/tt%3Fevil.example.json");
    expect(new URL(outer).hostname).toBe("proxy.cors.dev");
  });
});
