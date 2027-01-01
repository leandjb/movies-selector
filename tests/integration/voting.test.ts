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
const select = (page: BoardHarness, n: number) => {
  const card = page.card(imdbId(n));
  page.click(card);
  return card;
};
const inc = (page: BoardHarness, n: number) => {
  select(page, n);
  return page.$<HTMLButtonElement>("rail-vote-inc");
};
const dec = (page: BoardHarness, n: number) => {
  select(page, n);
  return page.$<HTMLButtonElement>("rail-vote-dec");
};
const votesOf = (page: BoardHarness, n: number) => cardView(page.card(imdbId(n))).votes;
const readinessStatus = (page: BoardHarness) => page.$("show-winner").textContent;

describe("vote budget", () => {
  it("renders a VOTERS stepper with direct names, no dialog, and immediate trim", async () => {
    // Arrange
    const page = await boardOf(2);
    const minus = page.$<HTMLButtonElement>("budget-minus");
    const plus = page.$<HTMLButtonElement>("budget-plus");
    const group = page.document.querySelector<HTMLElement>(".budget-control")!;

    // Act
    const before = {
      label: page.$("budget-label").textContent?.trim(),
      groupName: group.getAttribute("aria-label"),
      minusName: minus.getAttribute("aria-label"),
      plusName: plus.getAttribute("aria-label"),
      modal: page.document.getElementById("budget-modal"),
    };
    for (let i = 0; i < 6; i += 1) page.click(plus);
    for (let i = 0; i < 6; i += 1) page.click(inc(page, 1));
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 2));
    for (let i = 0; i < 5; i += 1) page.click(minus);
    const trimmed = [votesOf(page, 1), votesOf(page, 2)];

    // Assert
    expect(before).toEqual({
      label: "VOTERS",
      groupName: "Set the number of voters",
      minusName: "Fewer voters",
      plusName: "More voters",
      modal: null,
    });
    expect(page.$("budget-value").textContent).toBe("5");
    expect(trimmed).toEqual(["2", "3"]);
  });

  it("disables Add movies at nine cards and rejects pointer activation", async () => {
    // Arrange
    const page = await boardOf(9);
    const add = page.$<HTMLButtonElement>("add-movies");

    // Act
    add.click();
    const disabled = add.disabled;
    const modal = page.document.getElementById("add-modal") as HTMLElement | null;

    // Assert
    expect(disabled).toBe(true);
    expect(modal?.hidden).toBe(true);
  });

  it("keeps budget editing in the top rail without opening a modal", async () => {
    // Arrange
    const page = await openBoard({ storage: { "movieVotes.v1": JSON.stringify({ budget: 4, byId: {} }) } });

    // Act
    page.click("budget-minus");
    const budget = page.$("budget-value").textContent;
    const modal = page.document.getElementById("budget-modal");

    // Assert
    expect(budget).toBe("3");
    expect(modal).toBeNull();
  });

  it("Set the vote budget with the stepper, clamped to 1 and 16", async () => {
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

  it("Budget remains numeric with no progress presentation", async () => {
    // Arrange
    const page = await boardOf(2);

    // Act
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 1));

    // Assert
    expect(page.document.querySelector('[role="progressbar"]')).toBeNull();
    expect(page.document.querySelector("#budget-bar")).toBeNull();
    expect(page.$("budget-value").textContent).toBe("4");
    expect(readinessStatus(page)).toBe("Show winner");
  });

  it("Allocation is capped by the budget: plus buttons disable at zero votes left", async () => {
    // Arrange
    const page = await boardOf(2);
    page.click("budget-minus");
    for (let i = 0; i < 3; i += 1) page.click("budget-minus");

    // Act
    page.click(inc(page, 1));
    const afterOne = inc(page, 1).getAttribute("aria-disabled");

    // Assert
    expect(page.$("budget-value").textContent).toBe("1");
    expect(afterOne).toBe("true");
    expect(inc(page, 2).getAttribute("aria-disabled")).toBe("true");
    page.click(inc(page, 2));
    expect(votesOf(page, 2)).toBe("0");
    expect(readinessStatus(page)).toBe("Show winner");
  });

  it("Lowering the budget trims excess votes", async () => {
    // Arrange
    const page = await boardOf(2);
    for (let i = 0; i < 12; i += 1) page.click("budget-plus");
    for (let i = 0; i < 6; i += 1) page.click(inc(page, 1));
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 2));

    // Act
    for (let i = 0; i < 10; i += 1) page.click("budget-minus");

    // Assert
    expect(page.$("budget-value").textContent).toBe("6");
    expect([votesOf(page, 1), votesOf(page, 2)]).toEqual(["3", "3"]);
    expect(readinessStatus(page)).toBe("Show winner");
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

  it("Counter shows the selected movie net score in the rail", async () => {
    // Arrange
    const page = await boardOf(2);
    for (let i = 0; i < 12; i += 1) page.click("budget-plus");
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 1));
    for (let i = 0; i < 2; i += 1) page.click(inc(page, 2));

    // Act
    select(page, 1);
    const full = page.$("rail-vote-count").textContent;
    select(page, 2);
    const half = page.$("rail-vote-count").textContent;

    // Assert
    expect([full, half]).toEqual(["4", "2"]);
  });

  it("Pill shows the missing count while voting, Pill updates live on every vote change, and Pill signals readiness at full allocation: Votes remain; All votes are allocated; A vote is returned after readiness", async () => {
    // Arrange
    const page = await boardOf(2);
    const start = readinessStatus(page);

    // Act
    page.click(inc(page, 1));
    const afterOne = readinessStatus(page);
    for (let i = 0; i < 3; i += 1) page.click(inc(page, 2));
    const afterFull = readinessStatus(page);

    // Assert
    expect([start, afterOne, afterFull]).toEqual(["4 votes left", "3 votes left", "Show winner"]);
    expect(readinessStatus(page)).toBe("Show winner");
    expect(page.$("show-winner").getAttribute("data-state")).toBe("complete");
    expect(page.$<HTMLButtonElement>("show-winner").hidden).toBe(false);
    page.click(dec(page, 1));
    expect(readinessStatus(page)).toBe("1 vote left");
  });

  it("uses one stable winner control for remaining votes and reveal", async () => {
    // Arrange
    const page = await boardOf(2);
    const control = page.$<HTMLButtonElement>("show-winner");

    // Act
    const incomplete = {
      node: page.document.querySelectorAll("#show-winner").length,
      same: page.$("show-winner") === control,
      text: control.textContent?.trim(),
      disabled: control.disabled,
    };
    for (let i = 0; i < 4; i += 1) page.click(inc(page, 1));
    const complete = {
      same: page.$("show-winner") === control,
      text: control.textContent?.trim(),
      disabled: control.disabled,
    };

    // Assert
    expect(incomplete).toEqual({
      node: 1,
      same: true,
      text: "4 votes left",
      disabled: true,
    });
    expect(complete).toEqual({
      same: true,
      text: "Show winner",
      disabled: false,
    });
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

  it("keeps focus on the increment control when the remaining votes reach zero", async () => {
    // Arrange
    const page = await boardOf(1);
    const railInc = page.$<HTMLButtonElement>("rail-vote-inc");
    for (let i = 0; i < 9; i += 1) page.click(railInc);

    // Act
    railInc.focus();
    page.click(railInc);

    // Assert
    expect(railInc.getAttribute("aria-disabled")).toBe("true");
    expect(page.document.activeElement).toBe(railInc);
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
    expect(readinessStatus(page)).toBe("4 votes left");
  });

  it("Failure frees the votes immediately and Freed votes update the navbar immediately", async () => {
    // Arrange
    const board = [{ id: imdbId(1), title: "Heat", year: 1995, rating: null, posterUrl: null, status: "error" }];
    const votes = { budget: 4, byId: { [imdbId(1)]: 3 } };
    world.tmdb.set(imdbId(1), { status: 500 });
    world.imdb.set(imdbId(1), { status: 500 });

    // Act
    const page = await openBoard({ storage: { "shortlistBoard.v1": JSON.stringify(board), "movieVotes.v1": JSON.stringify(votes) } });
    const firstPaint = readinessStatus(page);
    await page.idle();

    // Assert
    expect(firstPaint).toBe("4 votes left");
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
    expect(second.$("budget-value").textContent).toBe("5");
    expect(readinessStatus(second)).toBe("1 vote left");
  });

  it("Votes are per-browser: a fresh browser starts with none", async () => {
    // Arrange
    const first = await boardOf(1);
    first.click(inc(first, 1));

    // Act
    const other = await openBoard();

    // Assert
    expect(other.cards()).toHaveLength(0);
    expect(readinessStatus(other)).toBe("4 votes left");
  });
});

describe("removing movies", () => {
  it("Remove control deletes only its card", async () => {
    // Arrange
    const page = await boardOf(3);

    // Act
    select(page, 2);
    page.click("rail-remove");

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
    select(page, 1);
    page.click("rail-remove");

    // Assert
    expect(readinessStatus(page)).toBe("4 votes left");
    expect(page.stored<{ byId: object }>("movieVotes.v1")!.byId).toEqual({});
  });

  it("Removal persists across reload", async () => {
    // Arrange
    const first = await boardOf(2);
    select(first, 1);
    first.click("rail-remove");

    // Act
    const second = await openBoard({ storage: { "shortlistBoard.v1": first.window.localStorage.getItem("shortlistBoard.v1")! } });

    // Assert
    expect(second.cards().map((c) => c.dataset.id)).toEqual([imdbId(2)]);
  });

  it("Removed movie can be added again", async () => {
    // Arrange
    const page = await boardOf(1);
    select(page, 1);
    page.click("rail-remove");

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
    select(page, 1);
    page.click("rail-remove");

    // Assert
    expect(page.document.querySelector(".menu__empty")).not.toBeNull();
    expect(page.$<HTMLButtonElement>("show-winner").disabled).toBe(true);
    expect(page.document.activeElement).toBe(page.$("add-movies"));
  });

  it("The selected card is removed: Remove moves focus and open Details to the neighbouring card", async () => {
    // Arrange
    const page = await boardOf(3);
    const first = select(page, 1);
    page.press(first, "Enter");
    await page.idle();

    // Act
    page.click("rail-remove");

    // Assert
    expect(page.document.activeElement).toBe(page.card(imdbId(2)));
    expect(page.$("details-panel").hidden).toBe(false);
    expect(page.$("details-panel-title").textContent).toBe("Movie 2");
  });

  it("Accessible remove control: a labelled button naming the movie", async () => {
    // Arrange
    const page = await boardOf(1);

    // Act
    select(page, 1);
    const button = page.$("rail-remove");

    // Assert
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("aria-label")).toBe("Remove Movie 1 from the shortlist");
  });
});
