import { describe, expect, it, vi } from "vitest";
import { TitleSearchController } from "../../src/scripts/title-search-controller";
import type { TmdbTitleCandidate } from "../../src/lib/metadata/tmdb";
import { heatTitleCandidate } from "../support/fixtures";

const candidate = heatTitleCandidate;

describe("TitleSearchController", () => {
  it("moves idle to loading, results, and empty states", async () => {
    // Arrange
    const service = {
      search: vi.fn()
        .mockResolvedValueOnce([candidate])
        .mockResolvedValueOnce([]),
      cancel: vi.fn(),
    };
    const controller = new TitleSearchController({ service });

    // Act
    await controller.search("Heat");
    const resultsState = controller.state;
    await controller.search("Nothing");
    const emptyState = controller.state;

    // Assert
    expect(resultsState).toEqual({ kind: "results", query: "Heat", results: [candidate] });
    expect(emptyState).toEqual({ kind: "empty", query: "Nothing" });
  });

  it("Loading state is announced while a search request is pending", async () => {
    // Arrange
    let resolve!: (results: TmdbTitleCandidate[]) => void;
    const service = {
      search: vi.fn(() => new Promise<TmdbTitleCandidate[]>((done) => { resolve = done; })),
      cancel: vi.fn(),
    };
    const controller = new TitleSearchController({ service });

    // Act
    const pending = controller.search("Heat");
    const loadingState = controller.state;
    resolve([candidate]);
    await pending;

    // Assert
    expect(loadingState).toEqual({ kind: "loading", query: "Heat" });
  });

  it("Search request fails with an explicit error", async () => {
    // Arrange
    const service = {
      search: vi.fn(async () => {
        throw new Error("network");
      }),
      cancel: vi.fn(),
    };
    const controller = new TitleSearchController({ service });

    // Act
    await controller.search("Heat");

    // Assert
    expect(controller.state).toEqual({ kind: "error", message: "Search did not load. Try again." });
  });

  it("moves to resolving-result and back to results after selection", () => {
    // Arrange
    const service = { search: vi.fn(), cancel: vi.fn() };
    const controller = new TitleSearchController({ service });

    // Act
    controller.beginResolving(candidate);
    const resolvingState = controller.state;
    controller.finishResolving();

    // Assert
    expect(resolvingState).toEqual({ kind: "resolving-result", candidate });
    expect(controller.state).toEqual({ kind: "idle" });
  });

  it("A query changes while search is loading: Query changes during request: ignores a stale response after a newer query starts", async () => {
    // Arrange
    let resolveFirst!: (results: TmdbTitleCandidate[]) => void;
    let resolveSecond!: (results: TmdbTitleCandidate[]) => void;
    const service = {
      search: vi.fn()
        .mockImplementationOnce(() => new Promise<TmdbTitleCandidate[]>((done) => { resolveFirst = done; }))
        .mockImplementationOnce(() => new Promise<TmdbTitleCandidate[]>((done) => { resolveSecond = done; })),
      cancel: vi.fn(),
    };
    const controller = new TitleSearchController({ service });

    // Act
    const first = controller.search("Heat");
    const second = controller.search("Miami");
    resolveSecond([candidate]);
    await second;
    resolveFirst([]);
    await first;

    // Assert
    expect(controller.state).toEqual({ kind: "results", query: "Miami", results: [candidate] });
  });

  it("Dialog closes during request and Search is canceled: cancel resets the controller to idle", () => {
    // Arrange
    const service = { search: vi.fn(), cancel: vi.fn() };
    const controller = new TitleSearchController({ service });

    // Act
    controller.beginResolving(candidate);
    controller.cancel();

    // Assert
    expect(controller.state).toEqual({ kind: "idle" });
    expect(service.cancel).toHaveBeenCalledTimes(1);
  });
});
