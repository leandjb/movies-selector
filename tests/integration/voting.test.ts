import { describe, expect, it } from "vitest";
import { cardView, openBoard, type BoardHarness } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, world } from "../support/msw";

installNetwork();

function known(from: number, to: number) {
  for (let n = from; n <= to; n += 1) {
    world.tmdb.set(imdbId(n), { tmdbId: 1000 + n, mediaType: "movie", title: `Movie ${n}`, year: 2000 });
  }
}
async function boardOf(count: number, storage?: Record<string, string>): Promise<BoardHarness> {
  known(1, count);
  const page = await openBoard({ storage });
  page.paste(Array.from({ length: count }, (_, i) => imdbLink(i + 1)).join("\n"));
  await page.idle();
  return page;
}
const inc = (page: BoardHarness, n: number) => page.card(imdbId(n)).querySelector<HTMLButtonElement>(".vote__btn--inc")!;
const dec = (page: BoardHarness, n: number) => page.card(imdbId(n)).querySelector<HTMLButtonElement>(".vote__btn--dec")!;
const votesOf = (page: BoardHarness, n: number) => cardView(page.card(imdbId(n))).votes;
const pill = (page: BoardHarness) => page.$("votes-pill-label").textContent;

describe("vote budget", () => {
  it("First visit shows an empty board with a default budget of 10", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    const state = {
      empty: page.document.querySelector(".menu__empty h3")?.textContent,
      budget: page.$("budget-value").textContent,
      note: page.$("board-note").textContent,
      reveal: page.$<HTMLButtonElement>("show-winner").disabled,
      clear: page.$<HTMLButtonElement>("clear-all").disabled,
    };

    // Assert
    expect(state).toEqual({
      empty: "Your shortlist is empty",
      budget: "10",
      note: "Build tonight's shortlist — paste an IMDb link or import a gist.",
      reveal: true,
      clear: true,
    });
  });

  it("Set the vote budget with the stepper, clamped to 1 and 99", async () => {
    // Arrange
    const page = await openBoard({ storage: { "movieVotes.v1": JSON.stringify({ budget: 2, byId: {} }) } });

    // Act
    page.click("budget-minus");
    page.click("budget-minus");
    const atMin = page.$("budget-value").textContent;
    page.click("budget-plus");

    // Assert
    expect(atMin).toBe("1");
    expect(page.$("budget-value").textContent).toBe("2");
    expect(page.stored("movieVotes.v1")).toEqual({ budget: 2, byId: {} });
  });

  it("Budget progress is visible and tracks the votes given", async () => {
    // Arrange
    const page = await boardOf(2);

    // Act
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 1));
    const bar = page.$("budget-progress");

    // Assert
    expect(bar.getAttribute("aria-valuenow")).toBe("4");
    expect(bar.getAttribute("aria-valuemax")).toBe("10");
    expect(page.$("budget-bar").style.width).toBe("40%");
    expect(page.$("budget-remaining").textContent).toBe("6 votes left");
  });

  it("Allocation is capped by the budget: plus buttons disable at zero votes left", async () => {
    // Arrange
    const page = await boardOf(2);
    page.click("budget-minus");
    for (let i = 0; i < 8; i += 1) page.click("budget-minus");

    // Act
    page.click(inc(page, 1));
    const afterOne = inc(page, 1).disabled;

    // Assert
    expect(page.$("budget-value").textContent).toBe("1");
    expect(afterOne).toBe(true);
    expect(inc(page, 2).disabled).toBe(true);
    page.click(inc(page, 2));
    expect(votesOf(page, 2)).toBe("0");
    expect(page.$("budget-remaining").textContent).toBe("0 votes left");
  });

  it("Lowering the budget trims excess votes", async () => {
    // Arrange
    const page = await boardOf(2);
    for (let i = 0; i < 6; i += 1) page.click(inc(page, 1));
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 2));

    // Act
    for (let i = 0; i < 4; i += 1) page.click("budget-minus");

    // Assert
    expect(page.$("budget-value").textContent).toBe("6");
    expect([votesOf(page, 1), votesOf(page, 2)]).toEqual(["3", "3"]);
    expect(pill(page)).toBe("All votes cast");
  });
});

describe("voting on cards", () => {
  it("Counter shows the net score and Counter updates live on every vote", async () => {
    // Arrange
    const page = await boardOf(1);

    // Act
    page.click(inc(page, 1));
    page.click(inc(page, 1));
    const two = votesOf(page, 1);
    page.click(dec(page, 1));

    // Assert
    expect(two).toBe("2");
    expect(votesOf(page, 1)).toBe("1");
    expect(dec(page, 1).disabled).toBe(false);
  });

  it("the counter ring sweeps by the share of the largest allocation", async () => {
    // Arrange
    const page = await boardOf(2);
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 1));
    for (let i = 0; i < 2; i += 1) page.click(inc(page, 2));

    // Act
    const arc = (n: number) => page.card(imdbId(n)).querySelector(".counter__arc")!.getAttribute("stroke-dasharray")!.split(" ").map(Number);
    const full = arc(1);
    const half = arc(2);

    // Assert
    expect(half[0]! / full[0]!).toBeCloseTo(0.5, 1);
  });

  it("Pill shows the missing count while voting, and Pill updates live on every vote change until it signals readiness", async () => {
    // Arrange
    const page = await boardOf(2);
    const start = pill(page);

    // Act
    page.click(inc(page, 1));
    const afterOne = pill(page);
    for (let i = 0; i < 8; i += 1) page.click(inc(page, 2));
    const afterNine = pill(page);
    page.click(inc(page, 1));

    // Assert
    expect([start, afterOne, afterNine]).toEqual(["10 votes missing", "9 votes missing", "1 vote missing"]);
    expect(pill(page)).toBe("All votes cast");
    expect(page.$("votes-pill").classList.contains("pill--ready")).toBe(true);
  });

  it("Voting does not move cards and New movies append to the grid", async () => {
    // Arrange
    const page = await boardOf(3);
    const order = () => page.cards().map((c) => c.dataset.id);
    const before = order();

    // Act
    for (let i = 0; i < 5; i += 1) page.click(inc(page, 3));
    const afterVotes = order();
    known(4, 4);
    page.paste(imdbLink(4));
    await page.idle();

    // Assert
    expect(afterVotes).toEqual(before);
    expect(order()).toEqual([...before, imdbId(4)]);
  });

  it("keeps keyboard focus on the vote control that was used", async () => {
    // Arrange
    const page = await boardOf(2);
    inc(page, 1).focus();

    // Act
    page.click(inc(page, 1));

    // Assert
    expect(page.document.activeElement).toBe(inc(page, 1));
  });

  it("moves focus to the remove control when the used vote control becomes disabled", async () => {
    // Arrange
    const page = await boardOf(1);
    for (let i = 0; i < 9; i += 1) page.click(inc(page, 1));
    inc(page, 1).focus();

    // Act
    page.click(inc(page, 1));

    // Assert
    expect(inc(page, 1).disabled).toBe(true);
    expect(page.document.activeElement).toBe(page.card(imdbId(1)).querySelector("[data-remove]"));
  });

  it("gives vote controls accessible names that include the movie title", async () => {
    // Arrange
    const page = await boardOf(1);

    // Act
    const names = [inc(page, 1), dec(page, 1)].map((b) => b.getAttribute("aria-label"));

    // Assert
    expect(names).toEqual(["Add a vote to Movie 1", "Remove a vote from Movie 1"]);
  });
});

describe("only loaded movies are votable", () => {
  it("Controls are disabled while details load or have failed", async () => {
    // Arrange
    world.tmdb.set(imdbId(1), { status: 500 });
    world.imdb.set(imdbId(1), { status: 500 });
    const page = await openBoard();

    // Act
    page.paste(imdbLink(1));
    const whileLoading = [inc(page, 1).disabled, dec(page, 1).disabled];
    await page.idle();

    // Assert
    expect(whileLoading).toEqual([true, true]);
    expect([inc(page, 1).disabled, dec(page, 1).disabled]).toEqual([true, true]);
  });

  it("Disabled controls cannot allocate even when activated programmatically", async () => {
    // Arrange
    world.tmdb.set(imdbId(1), { status: 500 });
    world.imdb.set(imdbId(1), { status: 500 });
    const page = await openBoard();
    page.paste(imdbLink(1));

    // Act
    page.click(inc(page, 1));
    await page.idle();

    // Assert
    expect(votesOf(page, 1)).toBe("0");
    expect(pill(page)).toBe("10 votes missing");
  });

  it("Failure frees the votes immediately and Freed votes update the navbar immediately", async () => {
    // Arrange
    const board = [{ id: imdbId(1), title: "Heat", year: 1995, rating: null, posterUrl: null, status: "error" }];
    const votes = { budget: 4, byId: { [imdbId(1)]: 3 } };
    world.tmdb.set(imdbId(1), { status: 500 });
    world.imdb.set(imdbId(1), { status: 500 });

    // Act
    const page = await openBoard({ storage: { "shortlistBoard.v1": JSON.stringify(board), "movieVotes.v1": JSON.stringify(votes) } });
    const firstPaint = pill(page);
    await page.idle();

    // Assert
    expect(firstPaint).toBe("4 votes missing");
    expect(votesOf(page, 1)).toBe("0");
    expect(page.stored<{ byId: object }>("movieVotes.v1")!.byId).toEqual({});
  });

  it("A retried card becomes votable again, and Votes are not restored on retry", async () => {
    // Arrange
    const board = [{ id: imdbId(1), title: null, year: null, rating: null, posterUrl: null, status: "error" }];
    known(1, 1);

    // Act
    const page = await openBoard({ storage: { "shortlistBoard.v1": JSON.stringify(board) } });
    await page.idle();

    // Assert
    expect(cardView(page.card(imdbId(1))).title).toBe("Movie 1");
    expect(inc(page, 1).disabled).toBe(false);
    expect(votesOf(page, 1)).toBe("0");
  });
});

describe("persistence", () => {
  it("Votes survive a reload", async () => {
    // Arrange
    const first = await boardOf(2);
    for (let i = 0; i < 3; i += 1) first.click(inc(first, 1));
    first.click(inc(first, 2));
    first.click("budget-plus");
    const storage = {
      "shortlistBoard.v1": first.window.localStorage.getItem("shortlistBoard.v1")!,
      "movieVotes.v1": first.window.localStorage.getItem("movieVotes.v1")!,
    };

    // Act
    const second = await openBoard({ storage });
    await second.idle();

    // Assert
    expect([votesOf(second, 1), votesOf(second, 2)]).toEqual(["3", "1"]);
    expect(second.$("budget-value").textContent).toBe("11");
    expect(pill(second)).toBe("7 votes missing");
  });

  it("Votes are per-browser: a fresh browser starts with none", async () => {
    // Arrange
    const first = await boardOf(1);
    first.click(inc(first, 1));

    // Act
    const other = await openBoard();

    // Assert
    expect(other.cards()).toHaveLength(0);
    expect(pill(other)).toBe("10 votes missing");
  });
});

describe("removing movies", () => {
  it("Remove control deletes only its card", async () => {
    // Arrange
    const page = await boardOf(3);

    // Act
    page.click(page.card(imdbId(2)).querySelector("[data-remove]")!);

    // Assert
    expect(page.cards().map((c) => c.dataset.id)).toEqual([imdbId(1), imdbId(3)]);
    expect(page.$("board-count-chip").textContent).toBe("2 / 9");
    expect(page.toasts().at(-1)).toBe("Removed from the shortlist.");
  });

  it("Votes are freed when a voted movie is removed", async () => {
    // Arrange
    const page = await boardOf(2);
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 1));

    // Act
    page.click(page.card(imdbId(1)).querySelector("[data-remove]")!);

    // Assert
    expect(pill(page)).toBe("10 votes missing");
    expect(page.stored<{ byId: object }>("movieVotes.v1")!.byId).toEqual({});
  });

  it("Removal persists across reload", async () => {
    // Arrange
    const first = await boardOf(2);
    first.click(first.card(imdbId(1)).querySelector("[data-remove]")!);

    // Act
    const second = await openBoard({ storage: { "shortlistBoard.v1": first.window.localStorage.getItem("shortlistBoard.v1")! } });

    // Assert
    expect(second.cards().map((c) => c.dataset.id)).toEqual([imdbId(2)]);
  });

  it("Removed movie can be added again", async () => {
    // Arrange
    const page = await boardOf(1);
    page.click(page.card(imdbId(1)).querySelector("[data-remove]")!);

    // Act
    page.paste(imdbLink(1));
    await page.idle();

    // Assert
    expect(page.cards().map((c) => c.dataset.id)).toEqual([imdbId(1)]);
  });

  it("Last removal restores the empty state and returns focus to the add field", async () => {
    // Arrange
    const page = await boardOf(1);

    // Act
    page.click(page.card(imdbId(1)).querySelector("[data-remove]")!);

    // Assert
    expect(page.document.querySelector(".menu__empty")).not.toBeNull();
    expect(page.$<HTMLButtonElement>("show-winner").disabled).toBe(true);
    expect(page.document.activeElement).toBe(page.$("imdb-input"));
  });

  it("moves focus to a neighbouring card's remove control after a removal", async () => {
    // Arrange
    const page = await boardOf(3);

    // Act
    page.click(page.card(imdbId(1)).querySelector("[data-remove]")!);

    // Assert
    expect(page.document.activeElement).toBe(page.card(imdbId(2)).querySelector("[data-remove]"));
  });

  it("Accessible remove control: a labelled button naming the movie", async () => {
    // Arrange
    const page = await boardOf(1);

    // Act
    const button = page.card(imdbId(1)).querySelector("[data-remove]")!;

    // Assert
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("aria-label")).toBe("Remove Movie 1 from the shortlist");
  });
});
