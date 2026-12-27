import { describe, expect, it, vi } from "vitest";
import { openBoard, type BoardHarness } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, world } from "../support/msw";
import { heatSearchCandidate } from "../support/fixtures";

installNetwork();

function documentActiveId(document: Document): string | null {
  return document.activeElement?.id ?? null;
}

function pressWebOS(page: BoardHarness, target: Element, keyCode: number): void {
  const event = new page.window.KeyboardEvent("keydown", {
    key: "Unidentified",
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, "keyCode", { value: keyCode });
  target.dispatchEvent(event);
}

describe("title search", () => {
  it("WebOS Enter advances", async () => {
    // Arrange
    world.search.set("Heat", [heatSearchCandidate]);
    const page = await openBoard();
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.$("title-search-submit").focus();

    // Act
    pressWebOS(page, page.$("title-search-submit"), 13);
    await page.idle();

    // Assert
    expect(page.document.querySelectorAll(".title-search__result")).toHaveLength(1);
    expect(page.document.activeElement).toBe(page.document.querySelector(".title-search__result"));
  });

  it("WebOS directional keys traverse results", async () => {
    // Arrange
    const second = { tmdbId: 1396, mediaType: "tv" as const, title: "Breaking Bad", year: 2008, rating: 9.1 };
    world.search.set("Choices", [heatSearchCandidate, second]);
    const page = await openBoard();
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Choices");
    page.submit("title-search-form");
    await page.idle();
    const results = [...page.document.querySelectorAll<HTMLElement>(".title-search__result")];

    // Act
    pressWebOS(page, results[0]!, 40);
    const afterDown = page.document.activeElement;
    pressWebOS(page, results[1]!, 38);
    const afterUp = page.document.activeElement;

    // Assert
    expect(afterDown).toBe(results[1]);
    expect(afterUp).toBe(results[0]);
  });

  it("WebOS Back returns one level", async () => {
    // Arrange
    world.search.set("Heat", [heatSearchCandidate]);
    const page = await openBoard();
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    await page.idle();
    const result = page.document.querySelector<HTMLElement>(".title-search__result")!;

    // Act
    pressWebOS(page, result, 461);

    // Assert
    expect(page.$("add-screen-search").hidden).toBe(true);
    expect(page.$("add-method-list").hidden).toBe(false);
    expect(page.document.activeElement).toBe(page.$("add-method-search"));
    expect(page.cards()).toHaveLength(0);
  });

  it("Search overlap with board hydration: combined peak never exceeds the global ceiling", async () => {
    // Arrange
    let active = 0;
    let peak = 0;
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 50));
      active -= 1;
      const url = new URL(String(input));
      if (url.pathname === "/3/search/multi") {
        return new Response(JSON.stringify({
          results: [{ id: 949, media_type: "movie", title: "Heat", release_date: "1995-12-15" }],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      return new Response(JSON.stringify({
        movie_results: [{ id: 949, title: "Heat", release_date: "1995-12-15", poster_path: null }],
        tv_results: [],
      }), { status: 200, headers: { "content-type": "application/json" } });
    });
    const page = await openBoard({ mount: { fetch: fetchImpl as unknown as typeof fetch } });

    // Act
    page.paste([imdbLink(1), imdbLink(2), imdbLink(3)].join("\n"));
    await new Promise((resolve) => page.window.setTimeout(resolve, 20));
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    await new Promise((resolve) => page.window.setTimeout(resolve, 300));

    // Assert
    expect(peak).toBeLessThanOrEqual(3);
  });

  it("The Add dialog exposes Search and Advanced imports with one active route", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.click("add-movies");
    const mainChoices = [...page.document.querySelectorAll<HTMLElement>("#add-method-list .modal__choice")]
      .map((choice) => choice.textContent?.trim());
    page.click("add-method-search");
    const searchVisible = !page.$("add-screen-search").hidden;
    page.press(page.document, "Escape");
    page.click("add-movies");
    page.click("add-method-advanced");
    const advancedChoices = [...page.document.querySelectorAll<HTMLElement>("#add-screen-advanced .modal__choice")]
      .map((choice) => choice.textContent?.trim());
    page.click("add-route-link");
    const linkVisible = !page.$("add-screen-link").hidden;
    page.press(page.document, "Back");
    page.click("add-route-username");
    const usernameVisible = !page.$("add-screen-username").hidden;
    page.press(page.document, "Back");
    page.click("add-route-gist");
    const gistVisible = !page.$("add-screen-gist").hidden;

    // Assert
    expect(mainChoices).toEqual([
      "Search by title",
      "Advanced imports",
    ]);
    expect(searchVisible).toBe(true);
    expect(advancedChoices).toEqual([
      "Paste an IMDb or TMDB link",
      "Import from GitHub username",
      "Import from a Gist URL or ID",
    ]);
    expect([linkVisible, usernameVisible, gistVisible]).toEqual([true, true, true]);
  });

  it("Back and Escape preserve the add hierarchy and restore Add trigger focus", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.click("add-movies");
    page.click("add-method-advanced");
    page.click("add-route-link");
    page.press(page.document, "Back");
    const backFromLink = [
      !page.$("add-screen-advanced").hidden,
      documentActiveId(page.document) === "add-route-link",
    ];
    page.press(page.document, "Back");
    const backFromAdvanced = [
      !page.$("add-method-list").hidden,
      documentActiveId(page.document) === "add-method-advanced",
    ];
    page.click("add-method-search");
    page.press(page.document, "Escape");
    const escapeFromSearch = [
      page.$("add-modal").hidden,
      documentActiveId(page.document) === "add-movies",
    ];

    // Assert
    expect(backFromLink).toEqual([true, true]);
    expect(backFromAdvanced).toEqual([true, true]);
    expect(escapeFromSearch).toEqual([true, true]);
  });

  it("Search result resolves and Dialog returns after add: hydrates once in insertion order", async () => {
    // Arrange
    world.tmdb.set(imdbId(1), { tmdbId: 1001, mediaType: "movie", title: "Existing", year: 2001 });
    const candidate = heatSearchCandidate;
    world.search.set("Heat", [candidate]);
    world.tmdb.set("tt0113277", candidate);
    const page = await openBoard();
    page.paste(imdbLink(1));
    await page.idle();

    // Act
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    await page.idle();
    const result = page.document.querySelector<HTMLElement>(".title-search__result");
    expect(result).not.toBeNull();
    page.click(result!);
    await page.idle();

    // Assert
    expect(page.cards().map((card) => card.dataset.id)).toEqual([imdbId(1), "tt0113277"]);
    expect(world.to("api.themoviedb.org").filter((url) => url.pathname === "/3/movie/949/external_ids")).toHaveLength(1);
    expect(world.to("api.themoviedb.org").filter((url) => url.pathname === "/3/find/tt0113277")).toHaveLength(1);
  });

  it("Search result has no IMDb id and leaves the board unchanged", async () => {
    // Arrange
    const candidate = heatSearchCandidate;
    world.search.set("Heat", [candidate]);
    world.externalIds.set("movie-949", null);
    const page = await openBoard();

    // Act
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    await page.idle();
    const result = page.document.querySelector<HTMLElement>(".title-search__result")!;
    page.click(result);
    await page.idle();

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.$("title-search-status").textContent).toBe("This title cannot be added. Choose another result.");
    expect(page.document.activeElement).toBe(result);
  });

  it("Close invalidates active title search and stale results cannot mutate the board", async () => {
    // Arrange
    let releaseSearch!: (response: Response) => void;
    const fetchImpl = vi.fn((input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === "/3/search/multi") {
        return new Promise<Response>((resolve) => { releaseSearch = resolve; });
      }
      return Promise.resolve(new Response(JSON.stringify({}), {
        status: 200,
        headers: { "content-type": "application/json" },
      }));
    });
    const page = await openBoard({ mount: { fetch: fetchImpl as unknown as typeof fetch } });

    // Act
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    page.click(page.document.querySelector<HTMLElement>("#add-modal .modal__x")!);
    releaseSearch(new Response(JSON.stringify({
      results: [{ id: 949, media_type: "movie", title: "Heat", release_date: "1995-12-15" }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    await page.idle();
    const closedState = [
      page.$("add-modal").hidden,
      page.document.activeElement === page.$("add-movies"),
      page.document.querySelectorAll(".title-search__result").length,
      page.cards().length,
      page.$("title-search-status").textContent,
    ];

    // Assert
    expect(closedState).toEqual([true, true, 0, 0, ""]);
  });

  it("Search loading and pre-result states keep focus in the dialog", async () => {
    // Arrange
    let releaseSearch!: (response: Response) => void;
    const fetchImpl = vi.fn((input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === "/3/search/multi") {
        return new Promise<Response>((resolve) => { releaseSearch = resolve; });
      }
      return Promise.resolve(new Response(JSON.stringify({}), {
        status: 200,
        headers: { "content-type": "application/json" },
      }));
    });
    const loadingPage = await openBoard({ mount: { fetch: fetchImpl as unknown as typeof fetch } });

    // Act
    loadingPage.click("add-movies");
    loadingPage.click("add-method-search");
    loadingPage.type("title-search-input", "Heat");
    loadingPage.submit("title-search-form");
    const loadingActive = loadingPage.document.activeElement;
    releaseSearch(new Response(JSON.stringify({
      results: [{ id: 949, media_type: "movie", title: "Heat", release_date: "1995-12-15" }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    await loadingPage.idle();

    // Assert
    expect([loadingPage.$("title-search-submit"), loadingPage.$("title-search-input")])
      .toContain(loadingActive);

    // Arrange
    world.search.set("Nobody", []);
    const emptyPage = await openBoard();

    // Act
    emptyPage.click("add-movies");
    emptyPage.click("add-method-search");
    emptyPage.type("title-search-input", "Nobody");
    emptyPage.submit("title-search-form");
    await emptyPage.idle();

    // Assert
    expect(emptyPage.document.activeElement).toBe(emptyPage.$("title-search-input"));

    // Arrange
    world.search.set("Failure", { status: 500 });
    const failurePage = await openBoard();

    // Act
    failurePage.click("add-movies");
    failurePage.click("add-method-search");
    failurePage.type("title-search-input", "Failure");
    failurePage.submit("title-search-form");
    await failurePage.idle();

    // Assert
    expect(failurePage.document.activeElement).toBe(failurePage.$("title-search-submit"));
  });

  it("Duplicate and timeout outcomes return focus to the selected result", async () => {
    // Arrange
    const candidate = heatSearchCandidate;
    world.search.set("Heat", [candidate]);
    world.tmdb.set("tt0113277", candidate);
    const duplicatePage = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([{
          id: "tt0113277",
          title: "Heat",
          year: 1995,
          rating: 8.7,
          posterUrl: null,
          status: "ready",
          source: "tmdb",
          tmdbId: 949,
          mediaType: "movie",
        }]),
      },
    });

    // Act
    duplicatePage.click("add-movies");
    duplicatePage.click("add-method-search");
    duplicatePage.type("title-search-input", "Heat");
    duplicatePage.submit("title-search-form");
    await duplicatePage.idle();
    const duplicateResult = duplicatePage.document.querySelector<HTMLElement>(".title-search__result")!;
    duplicatePage.click(duplicateResult);
    await duplicatePage.idle();

    // Assert
    expect(duplicatePage.document.activeElement).toBe(duplicateResult);

    // Arrange
    world.search.set("Timeout", [candidate]);
    world.externalIds.set("movie-949", { status: 504 });
    const timeoutPage = await openBoard();

    // Act
    timeoutPage.click("add-movies");
    timeoutPage.click("add-method-search");
    timeoutPage.type("title-search-input", "Timeout");
    timeoutPage.submit("title-search-form");
    await timeoutPage.idle();
    const timeoutResult = timeoutPage.document.querySelector<HTMLElement>(".title-search__result")!;
    timeoutPage.click(timeoutResult);
    await timeoutPage.idle();

    // Assert
    expect(timeoutPage.document.activeElement).toBe(timeoutResult);
  });

  it("Full-board Add is rejected and keyless outcomes return focus to the selected result", async () => {
    // Arrange
    const candidate = heatSearchCandidate;
    world.search.set("Heat", [candidate]);
    const fullPage = await openBoard();
    fullPage.paste(Array.from({ length: 9 }, (_, index) => imdbLink(index + 1)).join("\n"));
    await fullPage.idle();

    // Act
    const fullAdd = fullPage.$<HTMLButtonElement>("add-movies");
    fullAdd.click();
    const fullModalHidden = fullPage.$("add-modal").hidden;
    const fullAddDisabled = fullAdd.disabled;

    // Assert
    expect(fullPage.cards()).toHaveLength(9);
    expect(fullAddDisabled).toBe(true);
    expect(fullModalHidden).toBe(true);

    // Arrange
    const keylessPage = await openBoard({ tmdbKey: "" });

    // Act
    keylessPage.click("add-movies");
    keylessPage.click("add-method-search");
    keylessPage.type("title-search-input", "Heat");
    keylessPage.submit("title-search-form");
    await keylessPage.idle();
    const keylessResult = keylessPage.document.querySelector<HTMLElement>(".title-search__result");
    if (keylessResult) {
      keylessPage.click(keylessResult);
      await keylessPage.idle();
    }

    // Assert
    expect(keylessPage.document.activeElement).toBe(keylessResult ?? keylessPage.$("title-search-submit"));
  });

  it.each([1, 2, 6, 8])("Result boundary navigation with %i result(s) reaches Back and returns; Search flow uses arrow navigation; Search text owns arrow keys; Result count is announced", async (count) => {
    // Arrange
    const candidates = Array.from({ length: count }, (_, index) => ({
      tmdbId: 949 + index,
      mediaType: "movie" as const,
      title: `Title ${index + 1}`,
      year: 1995 + index,
      posterPath: null,
      rating: 8.7,
    }));
    world.search.set("Boundary", candidates);
    const page = await openBoard();

    // Act
    page.click("add-movies");
    page.click("add-method-search");
    const input = page.$<HTMLInputElement>("title-search-input");
    page.press(input, "ArrowDown");
    page.press(input, "ArrowUp");
    page.press(input, "ArrowLeft");
    page.press(input, "ArrowRight");
    const activeAfterArrows = page.document.activeElement;
    const statusDescription = input.getAttribute("aria-describedby");
    page.type(input, "Boundary");
    page.submit("title-search-form");
    await page.idle();
    const results = [...page.document.querySelectorAll<HTMLElement>(".title-search__result")];
    const status = page.$("title-search-status").textContent;
    const lastResult = results.at(-1)!;
    page.press(lastResult, "ArrowDown");
    const downFocused = page.document.activeElement;
    page.press(page.$("title-search-submit"), "ArrowUp");
    const upFocused = page.document.activeElement;
    page.press(lastResult, "Escape");
    const escapeClosed = [
      page.$("add-modal").hidden,
      documentActiveId(page.document) === "add-movies",
    ];
    const remainingResults = page.document.querySelectorAll(".title-search__result").length;

    // Assert
    expect(results).toHaveLength(count);
    expect(activeAfterArrows).toBe(input);
    expect(statusDescription).toBe("title-search-status");
    expect(status).toBe(`${count} ${count === 1 ? "result" : "results"} found.`);
    expect(downFocused).toBe(page.$("title-search-submit"));
    expect(upFocused).toBe(lastResult);
    expect(escapeClosed).toEqual([true, true]);
    expect(remainingResults).toBe(0);
  });

  it("Search is canceled and Search editing is canceled: Result navigation, Result activation, Enter add, Back return, and Dialog returns after add work without a pointer", async () => {
    // Arrange
    const first = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
    const second = { tmdbId: 1396, mediaType: "tv" as const, title: "Breaking Bad", year: 2008, rating: 9.1 };
    world.search.set("Heat", [first, second]);
    world.tmdb.set("tt0113277", first);
    world.tmdb.set("tt0903747", second);
    const page = await openBoard();

    // Act
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    await page.idle();
    const results = [...page.document.querySelectorAll<HTMLElement>(".title-search__result")];
    page.press(results[0]!, "ArrowDown");
    const downFocused = page.document.activeElement;
    page.press(downFocused!, "Enter");
    await page.idle();
    const afterAdd = [page.$("add-modal").hidden, page.document.activeElement === page.card("tt0903747")];

    page.$("add-movies").focus();
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    page.submit("title-search-form");
    await page.idle();
    const resultAgain = page.document.querySelector<HTMLElement>(".title-search__result");
    page.press(resultAgain!, "Escape");
    const afterEscape = [
      page.document.activeElement === page.$("add-movies"),
      page.document.querySelectorAll(".title-search__result").length,
      page.$("add-modal").hidden,
    ];

    // Assert
    expect(downFocused).toBe(results[1]);
    expect(afterAdd).toEqual([true, true]);
    expect(afterEscape).toEqual([true, 0, true]);
  });
});
