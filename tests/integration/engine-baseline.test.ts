import { describe, expect, it } from "vitest";
import { removeJsdomPost79DomApis, withoutPost79ArrayApis } from "../support/engine-baseline";
import { openBoard, type BoardHarness } from "../support/board-harness";
import { heatSearchCandidate } from "../support/fixtures";
import { imdbId, imdbLink, installNetwork, world } from "../support/msw";

installNetwork();

function pressWebOS(page: BoardHarness, target: Element, keyCode: 13 | 461): void {
  const event = new page.window.KeyboardEvent("keydown", {
    key: "Unidentified",
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, "keyCode", { value: keyCode });
  target.dispatchEvent(event);
}

async function openObservedBoard(): Promise<{ page: BoardHarness; errors: unknown[] }> {
  const errors: unknown[] = [];
  const page = await openBoard({ onJsdomError: (error) => errors.push(error) });
  page.window.addEventListener("error", (event) => errors.push(event.error ?? event.message));
  return { page, errors };
}

function applicationErrors(errors: unknown[]): unknown[] {
  return errors.filter((error) => {
    let current: unknown = error;
    while (current instanceof Error) {
      if (current.stack?.includes("/src/")) return true;
      current = (current as Error & { cause?: unknown }).cause;
    }
    return false;
  });
}

describe("Chromium 79 Add dialog flow", () => {
  it("Add dialog advances without Array.prototype.at", async () => {
    // Arrange
    const { page, errors } = await openObservedBoard();
    page.$("add-movies").focus();
    page.click("add-movies");

    // Act
    withoutPost79ArrayApis(() => pressWebOS(page, page.document.activeElement!, 13));

    // Assert
    expect(page.$("add-screen-search").hidden).toBe(false);
    expect(page.document.activeElement).toBe(page.$("title-search-input"));
    expect(applicationErrors(errors)).toEqual([]);
  });

  it("Advanced imports advance without Array.prototype.at", async () => {
    // Arrange
    const { page, errors } = await openObservedBoard();
    page.$("add-movies").focus();
    page.click("add-movies");
    page.press(page.document.activeElement!, "ArrowDown");

    // Act
    withoutPost79ArrayApis(() => pressWebOS(page, page.document.activeElement!, 13));

    // Assert
    expect(page.$("add-screen-advanced").hidden).toBe(false);
    expect(page.document.activeElement).toBe(page.$("add-route-link"));
    expect(applicationErrors(errors)).toEqual([]);
  });

  it("Remote Back leaves a subscreen without Array.prototype.at", async () => {
    // Arrange
    const { page, errors } = await openObservedBoard();
    page.$("add-movies").focus();
    page.click("add-movies");
    page.press(page.document.activeElement!, "ArrowDown");
    page.click("add-method-advanced");

    // Act
    withoutPost79ArrayApis(() => pressWebOS(page, page.document.activeElement!, 461));

    // Assert
    expect(page.$("add-method-list").hidden).toBe(false);
    expect(page.document.activeElement).toBe(page.$("add-method-advanced"));
    expect(applicationErrors(errors)).toEqual([]);
  });

  it("Remote Back closes the dialog at its root without Array.prototype.at", async () => {
    // Arrange
    const { page, errors } = await openObservedBoard();
    page.$("add-movies").focus();
    page.click("add-movies");

    // Act
    withoutPost79ArrayApis(() => pressWebOS(page, page.document.activeElement!, 461));

    // Assert
    expect(page.$("add-modal").hidden).toBe(true);
    expect(applicationErrors(errors)).toEqual([]);
    expect(page.document.activeElement).toBe(page.$("add-movies"));
  });

  it("Title search results render without replaceChildren", async () => {
    // Arrange
    world.search.set("Heat", [heatSearchCandidate]);
    const { page, errors } = await openObservedBoard();
    page.click("add-movies");
    page.click("add-method-search");
    page.type("title-search-input", "Heat");
    const restore = removeJsdomPost79DomApis(page.window);

    // Act
    page.submit("title-search-form");
    await page.idle();
    const results = [...page.document.querySelectorAll<HTMLElement>(".title-search__result")];
    page.$("title-search-submit").focus();
    withoutPost79ArrayApis(() => page.press(page.$("title-search-submit"), "ArrowUp"));
    const focusedResult = page.document.activeElement;
    restore();

    // Assert
    expect(results).toHaveLength(1);
    expect(focusedResult).toBe(results[0]);
    expect(applicationErrors(errors)).toEqual([]);
  });

  it("Details Up from Source reaches the last control without Array.prototype.at", async () => {
    // Arrange
    world.tmdb.set(imdbId(1), { tmdbId: 1001, mediaType: "movie", title: "Movie 1", year: 2001 });
    const { page, errors } = await openObservedBoard();
    page.paste(imdbLink(1));
    await page.idle();
    const card = page.card(imdbId(1));
    card.focus();
    page.press(card, "Enter");
    await page.idle();
    const lastControl = page.document.createElement("button");
    lastControl.id = "details-baseline-last-control";
    lastControl.textContent = "Last control";
    page.$("details-watch-panel").append(lastControl);
    page.$("details-panel-source").focus();

    // Act
    withoutPost79ArrayApis(() => page.press(page.$("details-panel-source"), "ArrowUp"));

    // Assert
    expect(page.document.activeElement).toBe(lastControl);
    expect(applicationErrors(errors)).toEqual([]);
  });
});
