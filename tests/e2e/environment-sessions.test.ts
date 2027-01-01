import { expect, it } from "vitest";
import { addBySearch, journeyPage, voteFor } from "./support";
import type { JourneyPage } from "./driver";

const engine = process.env.E2E_ENGINE ?? "chromium";
const supportsTouch = engine === "chromium" || engine === "webkit";

async function remoteFocus(
  page: JourneyPage,
  target: string,
  order: string[],
): Promise<void> {
  for (let attempt = 0; attempt < order.length * 2; attempt += 1) {
    const active = await page.active();
    const id = active?.split("#")[1] ?? "";
    if (id === target) return;
    const currentIndex = order.indexOf(id);
    const targetIndex = order.indexOf(target);
    await page.remote(currentIndex > targetIndex ? 37 : 39);
  }
  throw new Error(`Remote focus did not reach #${target}`);
}

it("Private browsing session", async () => {
  // Arrange
  const journey = await journeyPage({
    firstVisit: true,
    storageUnavailable: true,
  });
  await addBySearch(journey.page);

  // Act
  await journey.page.click("#budget-plus");
  await voteFor(journey.page, "tt0113277", 5);
  await journey.page.click("#show-winner");
  await journey.page.waitFor("#winner-modal");
  const winner = await journey.page.text("#winner-title");
  await journey.page.reload();
  await journey.page.waitFor("#add-movies");
  const state = await journey.page.evaluate(() => ({
    cards: document.querySelectorAll("#movie-grid > .menu__card").length,
    heat: document.querySelector('[data-id="tt0113277"]') !== null,
    budget: document.getElementById("budget-value")!.textContent,
    winnerHidden: (document.getElementById("winner-modal") as HTMLElement).hidden,
  }));
  await journey.close();

  // Assert
  expect(winner).toContain("Heat");
  expect(state).toEqual({
    cards: 0,
    heat: false,
    budget: "4",
    winnerHidden: true,
  });
});

it.runIf(supportsTouch)("Phone in portrait", async () => {
  // Arrange
  const journey = await journeyPage({
    viewport: { width: 390, height: 844 },
    touch: true,
  });

  // Act
  await journey.page.tap("#add-movies");
  await journey.page.tap("#add-method-search");
  await journey.page.fill("#title-search-input", "Heat");
  await journey.page.tap("#title-search-submit");
  await journey.page.waitFor(
    '.title-search__result[data-media-type="movie"][data-tmdb-id="949"]',
  );
  await journey.page.tap(
    '.title-search__result[data-media-type="movie"][data-tmdb-id="949"]',
  );
  await journey.page.waitFor('[data-id="tt0113277"]');
  await journey.page.tap('[data-id="tt0113277"]');
  await journey.page.waitFor("#details-panel:not([hidden])");
  const cardBackOpen = await journey.page.evaluate(() =>
    document.querySelector("#details-panel")?.classList.contains("details-panel--card-back"));
  await journey.page.tap("#details-close");
  await journey.page.waitFor("#details-panel", "hidden");
  for (let index = 0; index < 4; index += 1) {
    await journey.page.tap("#rail-vote-inc");
  }
  await journey.page.tap("#show-winner");
  await journey.page.waitFor("#winner-modal");
  const winner = await journey.page.evaluate(() => {
    const feature = document.querySelector(".winner-feature")!.getBoundingClientRect();
    const ranking = document.querySelector(".winner-ranking")!.getBoundingClientRect();
    const poster = document.getElementById("winner-poster")!.getBoundingClientRect();
    const title = document.getElementById("winner-title");
    const votes = document.getElementById("winner-votes");
    const share = document.getElementById("winner-share");
    return {
      title: title ? title.textContent : null,
      votes: votes ? votes.textContent : null,
      share: share ? share.textContent : null,
      stacked: ranking.top >= feature.bottom - 1,
      posterRatio: poster.width / poster.height,
      rows: document.querySelectorAll("#winner-rows .winner-row").length,
    };
  });
  await journey.page.tap("#winner-close");
  await journey.page.waitFor("#winner-modal", "hidden");
  const returnedFocus = await journey.page.active();
  await journey.close();

  // Assert
  expect(cardBackOpen).toBe(true);
  expect(winner.title).toBe("Heat");
  expect(winner.votes).toBe("4 votes");
  expect(winner.share).toBe("100%");
  expect(winner.stacked).toBe(true);
  expect(winner.posterRatio).toBeCloseTo(2 / 3, 1);
  expect(winner.rows).toBe(1);
  expect(returnedFocus).toBe("button#show-winner");
});

it.runIf(supportsTouch)("Phone in landscape", async () => {
  // Arrange
  const journey = await journeyPage({
    viewport: { width: 844, height: 390 },
    touch: true,
  });

  // Act
  const state = await journey.page.evaluate(() => ({
    rotateVisible: !(document.getElementById("rotate-landscape") as HTMLElement).hidden,
    boardHidden: (document.querySelector(".board-shell") as HTMLElement).hidden,
    addVisible: (document.getElementById("add-movies") as HTMLElement).getBoundingClientRect().height > 0,
    layout: document.documentElement.dataset.layout,
  }));
  await journey.close();

  // Assert
  expect(state).toEqual({
    rotateVisible: true,
    boardHidden: true,
    addVisible: false,
    layout: "upright-notice",
  });
});

it("Remote-only TV session", async () => {
  // Arrange
  const journey = await journeyPage();
  const initialFocus = await journey.page.active();

  // Act
  await journey.page.remote(13);
  await journey.page.waitFor("#add-modal");
  await journey.page.remote(13);
  await journey.page.waitFor("#title-search-input");
  await journey.page.fill("#title-search-input", "Heat");
  await journey.page.remote(13);
  await journey.page.waitFor(
    '.title-search__result[data-media-type="movie"][data-tmdb-id="949"]',
  );
  const searchResultFocus = await journey.page.evaluate(
    () => (document.activeElement as HTMLElement).className,
  );
  expect(searchResultFocus).toContain("title-search__result");
  await journey.page.remote(40);
  const selectedResult = await journey.page.evaluate(
    () => (document.activeElement as HTMLElement).dataset.tmdbId,
  );
  expect(selectedResult).toBe("949");
  await journey.page.remote(13);
  await journey.page.waitFor('[data-id="tt0113277"]');
  await journey.page.waitFor(
    '[data-id="tt0113277"] .menu__poster-skeleton',
    "detached",
  );
  const addFocusReturn = await journey.page.active();

  await journey.page.remote(38);
  await journey.page.remote(39);
  await journey.page.remote(13);
  await journey.page.remote(40);
  await journey.page.remote(40);
  const railEntryFocus = await journey.page.active();
  expect(railEntryFocus).toBe("button#rail-details");
  await remoteFocus(
    journey.page,
    "rail-vote-inc",
    ["rail-details", "rail-vote-inc", "rail-remove", "clear-all", "add-movies"],
  );
  const voteFocus = await journey.page.active();
  expect(voteFocus).toBe("button#rail-vote-inc");
  for (let index = 0; index < 5; index += 1) {
    await journey.page.remote(13);
  }
  const readiness = await journey.page.text("#show-winner");
  await journey.page.remote(38);
  await journey.page.remote(38);
  await remoteFocus(
    journey.page,
    "show-winner",
    ["budget-minus", "budget-plus", "show-winner"],
  );
  const revealFocus = await journey.page.active();
  expect(readiness).toBe("Show winner");
  expect(revealFocus).toBe("button#show-winner");
  await journey.page.remote(13);
  await journey.page.waitFor("#winner-modal");
  const winner = {
    title: await journey.page.text("#winner-title"),
    votes: await journey.page.text("#winner-votes"),
  };
  await journey.page.remote(461);
  await journey.page.waitFor("#winner-modal", "hidden");
  const finalFocus = await journey.page.active();
  await journey.close();

  // Assert
  expect(initialFocus).toBe("button#add-movies");
  expect(addFocusReturn).toBe('li[data-id="tt0113277"]');
  expect(winner).toEqual({ title: "Heat", votes: "5 votes" });
  expect(finalFocus).toBe("button#show-winner");
});
