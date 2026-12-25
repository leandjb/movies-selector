import { describe, expect, it } from "vitest";
import { openBoard, type BoardHarness } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, world } from "../support/msw";

installNetwork();

function known(from: number, to: number) {
  for (let n = from; n <= to; n += 1) {
    world.tmdb.set(imdbId(n), { tmdbId: 1000 + n, mediaType: "movie", title: `Movie ${n}`, year: 2000 + n });
  }
}
async function boardOf(count: number, budget = 4): Promise<BoardHarness> {
  known(1, count);
  const page = await openBoard({ storage: { "movieVotes.v1": JSON.stringify({ budget, byId: {} }) } });
  page.paste(Array.from({ length: count }, (_, i) => imdbLink(i + 1)).join("\n"));
  await page.idle();
  return page;
}
const vote = (page: BoardHarness, n: number, times = 1) => {
  for (let i = 0; i < times; i += 1) page.click(page.card(imdbId(n)).querySelector(".vote__btn--inc")!);
};
const winnerOpen = (page: BoardHarness) => !page.$("winner-modal").hidden;
const clearOpen = (page: BoardHarness) => !page.$("clear-modal").hidden;
const rows = (page: BoardHarness) =>
  [...page.document.querySelectorAll("#winner-rows .winner-row")].map((r) => [
    r.querySelector(".winner-row__title")?.textContent,
    r.querySelector(".winner-row__votes")?.textContent,
    r.querySelector(".winner-row__pct")?.textContent,
  ]);

describe("winner reveal", () => {
  it("Revealing the winner with a full allocation shows the hero and the results rows", async () => {
    // Arrange
    const page = await boardOf(3, 4);
    vote(page, 1);
    vote(page, 2, 2);
    vote(page, 3);

    // Act
    page.click("show-winner");

    // Assert
    expect(winnerOpen(page)).toBe(true);
    expect(page.$("winner-hero").textContent).toContain("Movie 2");
    expect(page.$("winner-hero").textContent).toContain("2002 · 2 votes");
    expect(page.$("winner-hero").querySelector(".winner-hero__pct")?.textContent).toBe("50%");
    expect(rows(page)).toEqual([
      ["Movie 2", "2 votes", "50%"],
      ["Movie 1", "1 vote", "25%"],
      ["Movie 3", "1 vote", "25%"],
    ]);
    expect(page.$("winner-modal").classList.contains("celebrating")).toBe(true);
  });

  it("Tie is broken by order added", async () => {
    // Arrange
    const page = await boardOf(3, 4);
    vote(page, 3, 2);
    vote(page, 2, 2);

    // Act
    page.click("show-winner");

    // Assert
    expect(page.$("winner-hero").textContent).toContain("Movie 2");
    expect(rows(page).map((r) => r[0])).toEqual(["Movie 2", "Movie 3", "Movie 1"]);
  });

  it("Reveal is blocked while votes are missing and names how many", async () => {
    // Arrange
    const page = await boardOf(2, 4);
    vote(page, 1, 3);

    // Act
    page.click("show-winner");

    // Assert
    expect(winnerOpen(page)).toBe(false);
    expect(page.toasts().at(-1)).toBe("Allocate 1 more vote before revealing the winner.");
  });

  it("Non-ready movies are excluded from the tally", async () => {
    // Arrange
    known(1, 2);
    world.tmdb.set(imdbId(3), { status: 500 });
    world.imdb.set(imdbId(3), { status: 500 });
    const page = await openBoard({ storage: { "movieVotes.v1": JSON.stringify({ budget: 3, byId: {} }) } });
    page.paste([1, 2, 3].map(imdbLink).join("\n"));
    await page.idle();
    vote(page, 1, 2);
    vote(page, 2);

    // Act
    page.click("show-winner");

    // Assert
    expect(rows(page).map((r) => r[0])).toEqual(["Movie 1", "Movie 2"]);
  });

  it("Stripped votes stay missing until re-allocated", async () => {
    // Arrange
    const board = [
      { id: imdbId(1), title: "Movie 1", year: 2001, rating: null, posterUrl: null, status: "ready", source: "imdb" },
      { id: imdbId(2), title: null, year: null, rating: null, posterUrl: null, status: "error" },
    ];
    const votes = { budget: 3, byId: { [imdbId(1)]: 1, [imdbId(2)]: 2 } };
    world.tmdb.set(imdbId(2), { status: 500 });
    world.imdb.set(imdbId(2), { status: 500 });
    const page = await openBoard({ storage: { "shortlistBoard.v1": JSON.stringify(board), "movieVotes.v1": JSON.stringify(votes) } });
    await page.idle();

    // Act
    page.click("show-winner");
    const blocked = winnerOpen(page);
    vote(page, 1, 2);
    page.click("show-winner");

    // Assert
    expect(blocked).toBe(false);
    expect(page.toasts().at(-1)).toBe("Allocate 2 more votes before revealing the winner.");
    expect(winnerOpen(page)).toBe(true);
  });

  it("No loaded movies is reported distinctly", async () => {
    // Arrange
    world.tmdb.set(imdbId(1), { status: 500 });
    world.imdb.set(imdbId(1), { status: 500 });
    const page = await openBoard();
    page.paste(imdbLink(1));
    await page.idle();

    // Act
    page.click("show-winner");

    // Assert
    expect(winnerOpen(page)).toBe(false);
    expect(page.toasts().at(-1)).toBe("None of tonight's movies loaded — nothing to reveal yet.");
  });

  it("Empty board keeps the control disabled and says what to do if it is activated anyway", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    const disabled = page.$<HTMLButtonElement>("show-winner").disabled;
    page.$("show-winner").dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));

    // Assert
    expect(disabled).toBe(true);
    expect(winnerOpen(page)).toBe(false);
    expect(page.toasts()).toEqual(["Add some movies to the board first."]);
  });

  it("Modal closes and can be re-opened with a fresh tally, via the button, Escape, and the backdrop", async () => {
    // Arrange
    const page = await boardOf(2, 2);
    vote(page, 1, 2);
    const reveal = page.$("show-winner");
    reveal.focus();

    // Act
    page.click("show-winner");
    const focusedInside = page.$("winner-modal").contains(page.document.activeElement);
    page.click(page.document.querySelector("#winner-modal .modal__x")!);
    const afterButton = [winnerOpen(page), page.document.activeElement === reveal];
    page.click("show-winner");
    page.press(page.document, "Escape");
    const afterEscape = [winnerOpen(page), page.document.activeElement === reveal];
    for (let i = 0; i < 2; i += 1) page.click(page.card(imdbId(1)).querySelector(".vote__btn--dec")!);
    vote(page, 2, 2);
    page.click("show-winner");
    const recalculated = page.$("winner-hero").textContent;
    page.click(page.document.querySelector("#winner-modal .modal__scrim")!);

    // Assert
    expect(focusedInside).toBe(true);
    expect(afterButton).toEqual([false, true]);
    expect(afterEscape).toEqual([false, true]);
    expect(recalculated).toContain("Movie 2");
    expect(winnerOpen(page)).toBe(false);
    expect(page.$("winner-modal").classList.contains("celebrating")).toBe(false);
  });

  it("traps Tab inside the results dialog", async () => {
    // Arrange
    const page = await boardOf(1, 1);
    vote(page, 1);
    page.click("show-winner");
    const close = page.document.querySelector<HTMLElement>("#winner-modal .modal__x")!;

    // Act
    page.press(close, "Tab", { shiftKey: true });

    // Assert
    expect(page.document.activeElement).toBe(close);
  });
});

describe("clear all", () => {
  it("Clear all is inert on an empty board", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.$("clear-all").dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));

    // Assert
    expect(page.$<HTMLButtonElement>("clear-all").disabled).toBe(true);
    expect(clearOpen(page)).toBe(false);
  });

  it("Confirming erases everything: cards, votes, and the stored board", async () => {
    // Arrange
    const page = await boardOf(3, 4);
    vote(page, 1, 2);

    // Act
    page.click("clear-all");
    const count = page.$("clear-modal-count").textContent;
    const focused = page.document.activeElement;
    page.click("clear-confirm");

    // Assert
    expect(count).toBe("3");
    expect(focused).toBe(page.$("clear-confirm"));
    expect(clearOpen(page)).toBe(false);
    expect(page.cards()).toHaveLength(0);
    expect(page.document.querySelector(".menu__empty")).not.toBeNull();
    expect(page.window.localStorage.getItem("shortlistBoard.v1")).toBeNull();
    expect(page.stored<{ byId: object }>("movieVotes.v1")!.byId).toEqual({});
    expect(page.toasts().at(-1)).toBe("Board cleared.");
  });

  it("Canceling keeps the board and returns focus to the trigger", async () => {
    // Arrange
    const page = await boardOf(2, 4);
    page.$("clear-all").focus();

    // Act
    page.click("clear-all");
    page.click(page.document.querySelector("#clear-modal .modal__cancel")!);

    // Assert
    expect(clearOpen(page)).toBe(false);
    expect(page.cards()).toHaveLength(2);
    expect(page.document.activeElement).toBe(page.$("clear-all"));
  });

  it("closes with Escape and with a backdrop click, and traps focus while open", async () => {
    // Arrange
    const page = await boardOf(2, 4);
    page.click("clear-all");
    const cancel = page.document.querySelector<HTMLElement>("#clear-modal .modal__cancel")!;
    const confirm = page.$("clear-confirm");

    // Act
    confirm.focus();
    page.press(confirm, "Tab");
    const wrappedForward = page.document.activeElement;
    cancel.focus();
    page.press(cancel, "Tab", { shiftKey: true });
    const wrappedBackward = page.document.activeElement;
    page.press(page.document, "Escape");
    const afterEscape = clearOpen(page);
    page.click("clear-all");
    page.click(page.document.querySelector("#clear-modal .modal__scrim")!);

    // Assert
    expect(wrappedForward).toBe(cancel);
    expect(wrappedBackward).toBe(confirm);
    expect(afterEscape).toBe(false);
    expect(clearOpen(page)).toBe(false);
    expect(page.cards()).toHaveLength(2);
  });
});
