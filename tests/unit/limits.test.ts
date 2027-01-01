import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LimitError, LimitPolicy, limits } from "../../src/lib/limits";

describe("central limit policy", () => {
  it("documents the resource-limit policy in PRODUCT.md", () => {
    // Arrange
    const product = readFileSync(join(process.cwd(), "PRODUCT.md"), "utf8");

    // Act
    const documented = product.includes("1 to 16") &&
      product.includes("default 4") &&
      /resource-limit|resource limit/i.test(product);

    // Assert
    expect(documented).toBe(true);
  });

  it("exposes the accepted resource ceilings", () => {
    // Arrange
    const policy = new LimitPolicy();

    // Act
    const values = {
      MAX_CARDS: policy.MAX_CARDS,
      MIN_VOTE_BUDGET: policy.MIN_VOTE_BUDGET,
      DEFAULT_VOTE_BUDGET: policy.DEFAULT_VOTE_BUDGET,
      MAX_VOTE_BUDGET: policy.MAX_VOTE_BUDGET,
      MAX_VISIBLE_CARDS: policy.MAX_VISIBLE_CARDS,
      MAX_SEARCH_QUERY_CHARS: policy.MAX_SEARCH_QUERY_CHARS,
      MAX_SEARCH_RESULTS: policy.MAX_SEARCH_RESULTS,
      MAX_GIST_PAGE_ROWS: policy.MAX_GIST_PAGE_ROWS,
      MAX_GIST_CACHE_SUMMARIES: policy.MAX_GIST_CACHE_SUMMARIES,
      MAX_GIST_TEXT_BYTES: policy.MAX_GIST_TEXT_BYTES,
      MAX_DIRECT_INPUT_CHARS: policy.MAX_DIRECT_INPUT_CHARS,
      MAX_TITLE_REFS_PER_IMPORT: policy.MAX_TITLE_REFS_PER_IMPORT,
      MAX_TMDB_RESPONSE_BYTES: policy.MAX_TMDB_RESPONSE_BYTES,
      MAX_PROVIDERS_PER_CATEGORY: policy.MAX_PROVIDERS_PER_CATEGORY,
      MAX_COUNTRY_ROWS: policy.MAX_COUNTRY_ROWS,
      MAX_TOASTS: policy.MAX_TOASTS,
      MAX_CAST_MEMBERS: policy.MAX_CAST_MEMBERS,
      MAX_CONCURRENCY: policy.MAX_CONCURRENCY,
      MAX_REQUEST_QUEUE: policy.MAX_REQUEST_QUEUE,
      MAX_REQUEST_CACHE_ENTRIES: policy.MAX_REQUEST_CACHE_ENTRIES,
      MAX_BACKGROUND_AGING_LAUNCHES: policy.MAX_BACKGROUND_AGING_LAUNCHES,
      REQUEST_PACING_MS: policy.REQUEST_PACING_MS,
      REQUEST_PACING_JITTER_MS: policy.REQUEST_PACING_JITTER_MS,
      REQUEST_TIMEOUT_MS: policy.REQUEST_TIMEOUT_MS,
      MAX_RETRIES_PER_SOURCE: policy.MAX_RETRIES_PER_SOURCE,
      MAX_REQUESTS_PER_MOVIE: policy.MAX_REQUESTS_PER_MOVIE,
      RETRY_AFTER_CAP_MS: policy.RETRY_AFTER_CAP_MS,
      REQUEST_BACKOFF_BASE_MS: policy.REQUEST_BACKOFF_BASE_MS,
      REQUEST_BACKOFF_CAP_MS: policy.REQUEST_BACKOFF_CAP_MS,
      REQUEST_BACKOFF_JITTER_MS: policy.REQUEST_BACKOFF_JITTER_MS,
    };

    // Assert
    expect(values).toEqual({
      MAX_CARDS: 9,
      MIN_VOTE_BUDGET: 1,
      DEFAULT_VOTE_BUDGET: 4,
      MAX_VOTE_BUDGET: 16,
      MAX_VISIBLE_CARDS: 5,
      MAX_SEARCH_QUERY_CHARS: 60,
      MAX_SEARCH_RESULTS: 8,
      MAX_GIST_PAGE_ROWS: 20,
      MAX_GIST_CACHE_SUMMARIES: 100,
      MAX_GIST_TEXT_BYTES: 65_536,
      MAX_DIRECT_INPUT_CHARS: 2_048,
      MAX_TITLE_REFS_PER_IMPORT: 100,
      MAX_TMDB_RESPONSE_BYTES: 524_288,
      MAX_PROVIDERS_PER_CATEGORY: 12,
      MAX_COUNTRY_ROWS: 250,
      MAX_TOASTS: 3,
      MAX_CAST_MEMBERS: 10,
      MAX_CONCURRENCY: 3,
      MAX_REQUEST_QUEUE: 100,
      MAX_REQUEST_CACHE_ENTRIES: 100,
      MAX_BACKGROUND_AGING_LAUNCHES: 3,
      REQUEST_PACING_MS: 150,
      REQUEST_PACING_JITTER_MS: 250,
      REQUEST_TIMEOUT_MS: 10_000,
      MAX_RETRIES_PER_SOURCE: 1,
      MAX_REQUESTS_PER_MOVIE: 4,
      RETRY_AFTER_CAP_MS: 15_000,
      REQUEST_BACKOFF_BASE_MS: 1_500,
      REQUEST_BACKOFF_CAP_MS: 6_000,
      REQUEST_BACKOFF_JITTER_MS: 500,
    });
    expect("MAX_VISIBLE_COUNTRY_ROWS" in policy).toBe(false);
    expect(limits).toBeInstanceOf(LimitPolicy);
  });

  it("guards text, bytes, counts, vote budgets, and integer ranges with typed errors", () => {
    // Arrange
    const policy = new LimitPolicy();

    // Act
    const actions = [
      () => policy.assertTextLength("x".repeat(policy.MAX_DIRECT_INPUT_CHARS + 1), policy.MAX_DIRECT_INPUT_CHARS, "direct_input"),
      () => policy.assertByteLength(new TextEncoder().encode("x".repeat(policy.MAX_GIST_TEXT_BYTES + 1)), policy.MAX_GIST_TEXT_BYTES, "gist_text"),
      () => policy.assertArrayLength(new Array(policy.MAX_CARDS + 1), policy.MAX_CARDS, "board"),
      () => policy.assertVoteBudget(policy.MAX_VOTE_BUDGET + 1),
      () => policy.assertIntegerInRange(2.5, policy.MIN_VOTE_BUDGET, policy.MAX_VOTE_BUDGET, "vote_budget"),
    ];

    // Assert
    for (const action of actions) {
      expect(action).toThrow(LimitError);
    }
  });

  it("accepts values at the configured boundaries", () => {
    // Arrange
    const policy = new LimitPolicy();

    // Act
    const result = [
      policy.assertTextLength("x".repeat(policy.MAX_DIRECT_INPUT_CHARS), policy.MAX_DIRECT_INPUT_CHARS, "direct_input"),
      policy.assertByteLength(new TextEncoder().encode("x".repeat(policy.MAX_GIST_TEXT_BYTES)), policy.MAX_GIST_TEXT_BYTES, "gist_text"),
      policy.assertArrayLength(new Array(policy.MAX_CARDS), policy.MAX_CARDS, "board"),
      policy.assertVoteBudget(policy.MAX_VOTE_BUDGET),
      policy.assertIntegerInRange(policy.MIN_VOTE_BUDGET, policy.MIN_VOTE_BUDGET, policy.MAX_VOTE_BUDGET, "vote_budget"),
    ];

    // Assert
    expect(result).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it("detects duplicate limit names instead of accepting conflicting definitions", () => {
    // Arrange
    const definitions = [
      { name: "MAX_CARDS", value: 9 },
      { name: "MAX_CARDS", value: 10 },
      { name: "MAX_VOTE_BUDGET", value: 16 },
    ];

    // Act
    const duplicates = LimitPolicy.findDuplicates(definitions);

    // Assert
    expect(duplicates).toEqual(["MAX_CARDS"]);
  });
});
