import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { openBoard, type BoardHarness } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, server, world } from "../support/msw";

installNetwork();

async function boardOf(
  count: number,
  viewport?: { width: number; height: number },
): Promise<BoardHarness> {
  for (let n = 1; n <= count; n += 1) {
    world.tmdb.set(imdbId(n), { tmdbId: 1000 + n, mediaType: "movie", title: `Movie ${n}`, year: 2000 + n });
  }
  const page = await openBoard({ viewport });
  page.paste(Array.from({ length: count }, (_, n) => imdbLink(n + 1)).join("\n"));
  await page.idle();
  return page;
}

describe("spatial board navigation", () => {
  it("Remove from board closes the back, selects the next card, and never opens a dialog", async () => {
    // Arrange
    const page = await boardOf(3, { width: 390, height: 844 });
    const first = page.card(imdbId(1));
    first.focus();
    page.press(first, "Enter");
    await page.idle();

    // Act
    page.click("details-remove");
    await page.idle();

    // Assert
    expect(page.cards().map((card) => card.dataset.id)).toEqual([imdbId(2), imdbId(3)]);
    expect(page.document.querySelector(".menu__card--selected")?.getAttribute("data-id"))
      .toBe(imdbId(2));
    expect(page.document.activeElement).toBe(page.card(imdbId(2)));
    expect(page.$("details-panel").hidden).toBe(true);
    expect([...page.document.querySelectorAll<HTMLElement>("[role='dialog']")]
      .some((dialog) => dialog.closest("[hidden]") === null)).toBe(false);
    expect(page.toasts().at(-1)).toBe("Removed from the shortlist.");
  });

  it("Snapping selects the centered card in portrait feed mode", async () => {
    // Arrange
    const page = await boardOf(3, { width: 390, height: 844 });
    const menu = page.document.querySelector<HTMLElement>(".menu")!;
    const cards = page.cards();
    menu.getBoundingClientRect = () => ({
      x: 0,
      y: 100,
      top: 100,
      right: 390,
      bottom: 700,
      left: 0,
      width: 390,
      height: 600,
      toJSON: () => ({}),
    });
    cards.forEach((card, index) => {
      card.getBoundingClientRect = () => {
        const top = 150 + (index * 260);
        return {
          x: 95,
          y: top,
          top,
          right: 295,
          bottom: top + 200,
          left: 95,
          width: 200,
          height: 200,
          toJSON: () => ({}),
        };
      };
    });

    // Act
    menu.dispatchEvent(new page.window.Event("scroll"));
    await new Promise((resolve) => page.window.setTimeout(resolve, 120));

    // Assert
    expect(cards[1]!.getAttribute("aria-selected")).toBe("true");
    expect(page.document.querySelector(".menu__card--selected")?.getAttribute("data-id"))
      .toBe(imdbId(2));
  });

  it("Portrait Up and Down snap adjacent cards and move to bars at the boundaries", async () => {
    // Arrange
    const page = await boardOf(3, { width: 390, height: 844 });
    const first = page.card(imdbId(1));
    first.focus();

    // Act
    page.press(first, "ArrowUp");
    const topBoundary = page.document.activeElement?.id;
    first.focus();
    page.press(first, "ArrowDown");
    const secondSelected = page.document.activeElement?.getAttribute("data-id");
    page.press(page.document.activeElement!, "ArrowDown");
    const thirdSelected = page.document.activeElement?.getAttribute("data-id");
    page.press(page.document.activeElement!, "ArrowDown");
    const bottomBoundary = page.document.activeElement?.id;

    // Assert
    expect(topBoundary).toBe("clear-all");
    expect(secondSelected).toBe(imdbId(2));
    expect(thirdSelected).toBe(imdbId(3));
    expect(bottomBoundary).toBe("add-movies");
  });

  it("First D-pad key moves from a populated board", async () => {
    // Arrange
    const movies = [
      { id: imdbId(1), title: "Movie 1", year: 2001, rating: 7, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 1001, mediaType: "movie" },
      { id: imdbId(2), title: "Movie 2", year: 2002, rating: 7, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 1002, mediaType: "movie" },
    ];
    const page = await openBoard({
      storage: { "shortlistBoard.v1": JSON.stringify(movies) },
    });

    // Act
    page.press(page.document.activeElement!, "ArrowRight");

    // Assert
    expect(page.document.activeElement).toBe(page.card(imdbId(2)));
  });

  it("First D-pad key moves from an empty board", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.press(page.document.activeElement!, "Enter");

    // Assert
    expect(page.$("add-modal").hidden).toBe(false);
    expect(page.document.activeElement).toBe(page.$("add-method-search"));
  });

  it("Late metadata hydration preserves the established spatial target", async () => {
    // Arrange
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    server.use(http.get("https://api.themoviedb.org/3/find/*", async () => {
      await gate;
      return HttpResponse.json({
        movie_results: [{
          id: 1001,
          title: "Movie 1",
          release_date: "2001-01-01",
          poster_path: null,
          vote_average: 7,
          vote_count: 100,
        }],
        tv_results: [],
      });
    }));
    const loadingMovie = {
      id: imdbId(1),
      title: null,
      year: null,
      rating: null,
      posterUrl: null,
      status: "loading",
      source: null,
    };
    const page = await openBoard({
      storage: { "shortlistBoard.v1": JSON.stringify([loadingMovie]) },
    });
    page.$("add-movies").focus();

    // Act
    release();
    await page.idle();

    // Assert
    expect(page.document.activeElement).toBe(page.$("add-movies"));
    expect(page.card(imdbId(1)).querySelector(".menu__title")?.textContent).toBe("Movie 1");
  });

  it("Top bar, cards, and rail form one D-pad spatial graph", async () => {
    // Arrange
    const page = await boardOf(3);
    const first = page.card(imdbId(1));
    first.focus();

    // Act
    page.press(first, "ArrowUp");
    const topFromCard = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowRight");
    const topNext = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowRight");
    const disabledWinnerSkipped = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowDown");
    const cardFromTop = page.document.activeElement?.getAttribute("data-id");
    page.press(page.document.activeElement!, "ArrowDown");
    const railFromCard = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowUp");
    const cardFromRail = page.document.activeElement?.getAttribute("data-id");

    // Assert
    expect(topFromCard).toBe("budget-minus");
    expect(topNext).toBe("budget-plus");
    expect(disabledWinnerSkipped).toBe("budget-plus");
    expect(cardFromTop).toBe(imdbId(2));
    expect(railFromCard).toBe("rail-details");
    expect(cardFromRail).toBe(imdbId(2));
  });

  it("Details focus stays in visible content: Left/Right selection, Enter opens Details, Back closes Details, and D-pad zones use one stable card", async () => {
    // Arrange
    const page = await boardOf(3);
    const first = page.card(imdbId(1));
    const second = page.card(imdbId(2));
    first.focus();

    // Act
    page.press(first, "ArrowRight");
    const rightSelected = [second.getAttribute("aria-selected"), page.document.activeElement === second];
    page.press(second, "ArrowDown");
    const railFocused = page.document.activeElement?.getAttribute("id");
    page.press(page.document.activeElement!, "ArrowUp");
    page.press(page.document.activeElement!, "Enter");
    const detailsOpen = page.$("details-panel").hidden;
    page.press(page.document, "Escape");
    const detailsClosed = page.$("details-panel").hidden;

    // Assert
    expect(rightSelected).toEqual(["true", true]);
    expect(railFocused).toBe("rail-details");
    expect(detailsOpen).toBe(false);
    expect(detailsClosed).toBe(true);
    expect(page.document.activeElement).toBe(second);
  });

  it("Details open state stays explicit and retains the last selected card", async () => {
    // Arrange
    const page = await boardOf(9);
    const last = page.card(imdbId(9));
    last.focus();

    // Act
    page.press(last, "Enter");
    await page.idle();
    const workspaceState = page.$("board-workspace").getAttribute("data-details-open");
    const selectedId = page.document.querySelector(".menu__card--selected")?.getAttribute("data-id");
    const insertionIds = page.cards().map((card) => card.dataset.id);
    page.press(page.document, "Escape");
    const closedState = page.$("board-workspace").getAttribute("data-details-open");

    // Assert
    expect(workspaceState).toBe("true");
    expect(selectedId).toBe(imdbId(9));
    expect(insertionIds).toEqual(Array.from({ length: 9 }, (_, n) => imdbId(n + 1)));
    expect(closedState).toBeNull();
  });

  it("Details body navigation returns to the active tab before a second Back closes the panel", async () => {
    // Arrange
    const page = await boardOf(3);
    const second = page.card(imdbId(2));
    second.focus();

    // Act
    page.press(second, "Enter");
    await page.idle();
    const watchTab = page.$("details-tab-watch");
    page.press(watchTab, "ArrowDown");
    const bodyAfterDown = page.document.activeElement?.id;
    const watchBody = page.$("details-watch-panel");
    page.press(watchBody, "ArrowLeft");
    const tabAfterLeft = page.document.activeElement?.id;
    page.press(watchTab, "ArrowDown");
    page.press(watchBody, "Back");
    const tabAfterBack = page.document.activeElement?.id;
    const openAfterBack = !page.$("details-panel").hidden;
    page.press(watchTab, "Back");
    const closedAfterBack = page.$("details-panel").hidden;

    // Assert
    expect(bodyAfterDown).toBe("details-watch-panel");
    expect(tabAfterLeft).toBe("details-tab-watch");
    expect(tabAfterBack).toBe("details-tab-watch");
    expect(openAfterBack).toBe(true);
    expect(closedAfterBack).toBe(true);
    expect(page.document.activeElement).toBe(second);
  });

  it("Details Enter entry reaches the tab and vertical body boundaries exit to Source", async () => {
    // Arrange
    const page = await boardOf(1);
    const card = page.card(imdbId(1));
    card.focus();

    // Act
    page.press(card, "Enter");
    await page.idle();
    const enteredAt = page.document.activeElement?.id;
    const watchTab = page.$("details-tab-watch");
    const watchBody = page.$("details-watch-panel");
    const lastControl = page.document.createElement("button");
    lastControl.id = "details-test-last-control";
    lastControl.textContent = "Last control";
    watchBody.append(lastControl);
    page.press(watchTab, "ArrowDown");
    lastControl.focus();
    page.press(lastControl, "ArrowDown");
    const sourceAfterControl = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowUp");
    const controlAfterSource = page.document.activeElement?.id;
    watchTab.focus();
    page.press(watchTab, "ArrowRight");
    const activeAbout = page.$("details-tab-about").getAttribute("aria-selected");
    page.press(page.document.activeElement!, "ArrowDown");
    const aboutBody = page.$("details-about-panel");
    Object.defineProperties(aboutBody, {
      clientHeight: { configurable: true, value: 40 },
      scrollHeight: { configurable: true, value: 100 },
    });
    aboutBody.scrollTop = 60;
    page.press(aboutBody, "ArrowDown");
    const sourceAfterScroll = page.document.activeElement?.id;

    // Assert
    expect(enteredAt).toBe("details-tab-watch");
    expect(sourceAfterControl).toBe("details-panel-source");
    expect(controlAfterSource).toBe("details-test-last-control");
    expect(activeAbout).toBe("true");
    expect(sourceAfterScroll).toBe("details-panel-source");
    expect(page.$("details-panel").hidden).toBe(false);
  });

  it("Entire board flow works without a pointer and Empty state remains reachable", async () => {
    // Arrange
    const page = await openBoard();
    page.$("add-movies").focus();

    // Act
    const empty = page.document.querySelector(".menu__empty") !== null;
    page.press(page.$("add-movies"), "Enter");
    const addOpen = !page.$("add-modal").hidden;
    page.press(page.document, "Escape");

    // Assert
    expect(empty).toBe(true);
    expect(addOpen).toBe(true);
    expect(page.document.activeElement).toBe(page.$("add-movies"));
  });

  it("Add main and Advanced routes are reachable with arrows and Enter", async () => {
    // Arrange
    const page = await openBoard();
    page.$("add-movies").focus();

    // Act
    page.press("add-movies", "Enter");
    const mainStart = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowDown");
    const mainAdvanced = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "Enter");
    const firstRoute = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowDown");
    page.press(page.document.activeElement!, "Enter");
    const usernameInput = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "Back");
    const usernameReturn = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowUp");
    page.press(page.document.activeElement!, "Enter");
    const linkInput = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "Back");
    page.press(page.document.activeElement!, "ArrowDown");
    page.press(page.document.activeElement!, "ArrowDown");
    page.press(page.document.activeElement!, "Enter");
    const gistInput = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "Back");
    page.press(page.document.activeElement!, "Back");
    const mainReturn = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowUp");
    page.press(page.document.activeElement!, "Enter");
    const searchInput = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "Back");
    const searchReturn = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "Escape");

    // Assert
    expect(mainStart).toBe("add-method-search");
    expect(mainAdvanced).toBe("add-method-advanced");
    expect(firstRoute).toBe("add-route-link");
    expect(usernameInput).toBe("gist-username-input");
    expect(usernameReturn).toBe("add-route-username");
    expect(linkInput).toBe("imdb-input");
    expect(gistInput).toBe("gist-input");
    expect(mainReturn).toBe("add-method-advanced");
    expect(searchInput).toBe("title-search-input");
    expect(searchReturn).toBe("add-method-search");
    expect(page.document.activeElement).toBe(page.$("add-movies"));
  });

  it("Details, Add, Clear all, and Winner Close controls are reachable and return focus", async () => {
    // Arrange
    const page = await boardOf(1);
    const card = page.card(imdbId(1));
    card.focus();

    // Act
    page.press(card, "Enter");
    await page.idle();
    page.press(page.$("details-tab-watch"), "ArrowUp");
    const detailsCloseFromTab = page.document.activeElement?.id;
    page.press(page.$("details-close"), "ArrowDown");
    const detailsTabReturn = page.document.activeElement?.id;
    page.press(page.$("details-tab-watch"), "ArrowUp");
    page.press(page.$("details-close"), "Enter");
    const detailsReturnedToCard = page.document.activeElement === card;

    page.$("add-movies").focus();
    page.click(page.$("add-movies"));
    page.press(page.$("add-method-search"), "ArrowUp");
    const addCloseFromFirst = page.document.activeElement?.getAttribute("aria-label");
    page.press(page.document.activeElement!, "ArrowDown");
    const addFirstReturn = page.document.activeElement?.id;
    page.press(page.$("add-method-search"), "ArrowUp");
    page.press(page.document.activeElement!, "Enter");
    const addReturned = page.document.activeElement === page.$("add-movies");

    page.$("clear-all").focus();
    page.click(page.$("clear-all"));
    page.press(page.document.activeElement!, "ArrowUp");
    const clearCloseFromAction = page.document.activeElement?.getAttribute("aria-label");
    page.press(page.document.activeElement!, "ArrowDown");
    const clearActionReturn = page.document.activeElement?.classList.contains("modal__cancel");
    page.press(page.document.activeElement!, "ArrowUp");
    page.press(page.document.activeElement!, "Enter");
    const clearReturned = page.document.activeElement === page.$("clear-all");

    page.click(page.card(imdbId(1)));
    for (let vote = 0; vote < 4; vote += 1) page.click("rail-vote-inc");
    page.$("show-winner").focus();
    page.click("show-winner");
    const winnerClose = page.document.querySelector<HTMLElement>("#winner-modal .modal__x")!;
    const winnerOpenedAtClose = page.document.activeElement === winnerClose;
    page.press(winnerClose, "Enter");
    const winnerReturned = page.document.activeElement === page.$("show-winner");

    // Assert
    expect([
      detailsCloseFromTab,
      detailsTabReturn,
      detailsReturnedToCard,
    ]).toEqual(["details-close", "details-tab-watch", true]);
    expect([
      addCloseFromFirst,
      addFirstReturn,
      addReturned,
    ]).toEqual(["Close add movies", "add-method-search", true]);
    expect([
      clearCloseFromAction,
      clearActionReturn,
      clearReturned,
    ]).toEqual(["Close clear board", true, true]);
    expect([winnerOpenedAtClose, winnerReturned]).toEqual([true, true]);
  });

  it("recovers lost focus inside Details, Add, Erase, Winner, and the board without activating", async () => {
    // Arrange
    const page = await boardOf(1);
    const card = page.card(imdbId(1));
    card.focus();

    // Act
    page.press(card, "Enter");
    await page.idle();
    const detailsTransient = page.document.createElement("button");
    detailsTransient.id = "details-transient";
    page.$("details-watch-panel").append(detailsTransient);
    detailsTransient.focus();
    detailsTransient.remove();
    page.press(page.document, "ArrowDown");
    const detailsRecovery = page.document.activeElement?.id;
    page.press(page.document.activeElement!, "ArrowUp");
    page.press(page.document.activeElement!, "Enter");

    page.$("add-movies").focus();
    page.click(page.$("add-movies"));
    const addTransient = page.document.createElement("button");
    page.$("add-method-list").append(addTransient);
    addTransient.focus();
    addTransient.remove();
    page.press(page.document, "Enter");
    const addRecovery = page.document.activeElement?.id;
    page.$("add-modal").querySelector<HTMLElement>(".modal__x")?.focus();
    page.press(page.document.activeElement!, "Enter");

    page.$("clear-all").focus();
    page.click(page.$("clear-all"));
    const clearTransient = page.document.createElement("button");
    page.$("clear-modal").querySelector<HTMLElement>(".modal__body")!.append(clearTransient);
    clearTransient.focus();
    clearTransient.remove();
    page.press(page.document, "Enter");
    const clearRecovery = page.document.activeElement?.classList.contains("modal__cancel");

    page.document.querySelector<HTMLElement>("#clear-modal .modal__x")?.focus();
    page.press(page.document.activeElement!, "Enter");
    page.click(page.card(imdbId(1)));
    for (let vote = 0; vote < 4; vote += 1) page.click("rail-vote-inc");
    page.$("show-winner").focus();
    page.click(page.$("show-winner"));
    const winnerTransient = page.document.createElement("button");
    page.$("winner-modal").querySelector<HTMLElement>(".modal__dialog")!.append(winnerTransient);
    winnerTransient.focus();
    winnerTransient.remove();
    page.press(page.document, "ArrowLeft");
    const winnerRecovery = page.document.activeElement?.classList.contains("modal__x");

    page.document.querySelector<HTMLElement>("#winner-modal .modal__x")!.click();
    const boardTransient = page.document.createElement("button");
    page.$("movie-grid").append(boardTransient);
    boardTransient.focus();
    boardTransient.remove();
    page.press(page.document, "ArrowRight");
    const boardRecovery = page.document.activeElement === page.card(imdbId(1));

    // Assert
    expect([
      detailsRecovery,
      addRecovery,
      clearRecovery,
      winnerRecovery,
      boardRecovery,
    ]).toEqual(["details-tab-watch", "add-method-search", true, true, true]);
  });
});
