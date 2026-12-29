import { expect, it } from "vitest";
import { addByLink, addBySearch, journeyPage, recordingFor, recordingsReplacing, voteFor } from "./support";

const storedMovie = (index: number) => ({
  id: `tt900000${index}`,
  title: `Stored ${index}`,
  year: 2000 + index,
  rating: 7,
  posterUrl: null,
  status: "ready",
  source: "tmdb",
  tmdbId: 9000 + index,
  mediaType: "movie",
});

it("Board capacity is enforced and remove frees a slot", async () => {
  // Arrange
  const journey = await journeyPage({
    storage: {
      "shortlistBoard.v1": JSON.stringify(Array.from({ length: 9 }, (_, index) => storedMovie(index + 1))),
    },
  });
  const disabled = await journey.page.evaluate(() =>
    (document.getElementById("add-movies") as HTMLButtonElement).disabled,
  );

  // Act
  await journey.page.evaluate(() =>
    (document.querySelector('[data-id="tt9000009"]') as HTMLElement).click(),
  );
  await journey.page.click("#rail-remove");
  await addBySearch(journey.page);
  const count = await journey.page.count("#movie-grid > .menu__card");
  const enabled = await journey.page.evaluate(() =>
    (document.getElementById("add-movies") as HTMLButtonElement).disabled,
  );
  await journey.close();

  // Assert
  expect(disabled).toBe(true);
  expect(enabled).toBe(true);
  expect(count).toBe(9);
});

it("The next night starts clean", async () => {
  // Arrange
  const journey = await journeyPage();
  await addBySearch(journey.page);
  await addByLink(
    journey.page,
    "https://www.themoviedb.org/movie/429-il-buono-il-brutto-il-cattivo",
    "tt0060196",
  );
  await journey.page.click("#budget-plus");
  await voteFor(journey.page, "tt0113277", 5);
  await journey.page.click("#show-winner");
  await journey.page.waitFor("#winner-modal");

  // Act
  await journey.page.click("#winner-modal .modal__x");
  await journey.page.focus("#clear-all");
  await journey.page.press("#clear-all", "Enter");
  await journey.page.focus("#clear-confirm");
  await journey.page.press("#clear-confirm", "Enter");
  await journey.page.reload();
  await journey.page.waitFor("#movie-grid .menu__empty");
  const state = await journey.page.evaluate(() => ({
    cards: document.querySelectorAll("#movie-grid > .menu__card").length,
    budget: document.getElementById("budget-value")
      ? document.getElementById("budget-value")!.textContent
      : null,
    winnerHidden: (document.getElementById("winner-modal") as HTMLElement).hidden,
  }));
  await journey.close();

  // Assert
  expect(state).toEqual({ cards: 0, budget: "5", winnerHidden: true });
});

it("Details shows full data and watch availability", async () => {
  // Arrange
  const journey = await journeyPage();
  await addBySearch(journey.page);

  // Act
  await journey.page.click('[data-id="tt0113277"]');
  await journey.page.click("#rail-details");
  await journey.page.waitFor("#details-panel");
  await journey.page.waitFor(
    '#watch-streaming a[aria-label="Amazon Prime Video watch provider"]',
  );
  const watch = await journey.page.text("#watch-streaming");
  await journey.page.click("#details-tab-about");
  await journey.page.waitFor("#details-panel-runtime");
  const about = await journey.page.text("#details-about-content");
  await journey.page.click("#details-close");
  const focused = await journey.page.active();
  await journey.close();

  // Assert
  expect(watch).toContain("Amazon Prime Video");
  expect(about).toContain("Obsessive master thief");
  expect(focused).toContain("tt0113277");
});

it("TMDB failure falls back to IMDb", async () => {
  // Arrange
  const tmdb = recordingFor("/3/find/tt0113277");
  const failedTmdb = { ...tmdb, status: 503, body: "" };
  const journey = await journeyPage({
    replaceReplay: true,
    replay: recordingsReplacing([{ original: tmdb, responses: [failedTmdb] }]),
  });

  // Act
  await addByLink(
    journey.page,
    "https://www.imdb.com/title/tt0113277/?ref_=nv_sr_srsg_0",
    "tt0113277",
  );
  const title = await journey.page.text('[data-id="tt0113277"] .menu__title');
  const scoreHidden = await journey.page.evaluate(
    () =>
      (document.querySelector(
        '[data-id="tt0113277"] .badge--score',
      ) as HTMLElement).hidden,
  );
  await journey.close();

  // Assert
  expect(title).toBe("Heat");
  expect(scoreHidden).toBe(true);
});

it("Total metadata failure frees votes", async () => {
  // Arrange
  const tmdb = recordingFor("/3/find/tt0113277");
  const imdb = recordingFor("proxy.cors.dev");
  const failedTmdb = { ...tmdb, status: 503, body: "" };
  const failedImdb = { ...imdb, status: 503, body: "" };
  const journey = await journeyPage({
    replaceReplay: true,
    replay: recordingsReplacing([
      { original: tmdb, responses: [failedTmdb] },
      { original: imdb, responses: [failedImdb] },
    ]),
    storage: {
      "shortlistBoard.v1": JSON.stringify([{
        id: "tt0113277",
        title: null,
        year: null,
        rating: null,
        posterUrl: null,
        status: "loading",
      }]),
      "movieVotes.v1": JSON.stringify({ budget: 4, byId: { tt0113277: 4 } }),
    },
  });

  // Act
  await journey.page.waitFor('[data-id="tt0113277"] .menu__poster-skeleton', "detached");
  const state = await journey.page.evaluate(() => {
    const title = document.querySelector('[data-id="tt0113277"] .menu__title');
    const readiness = document.getElementById("show-winner");
    return {
      title: title ? title.textContent : null,
      readiness: readiness ? readiness.textContent : null,
    };
  });
  await journey.close();

  // Assert
  expect(state).toEqual({ title: "Unavailable", readiness: "4 votes left" });
});

it("Details watch availability retry succeeds", async () => {
  // Arrange
  const regions = recordingFor("/3/watch/providers/regions");
  const failedRegions = { ...regions, status: 503, body: "" };
  const journey = await journeyPage({
    replaceReplay: true,
    replay: recordingsReplacing([
      { original: regions, responses: [failedRegions, failedRegions, regions] },
    ]),
  });
  await addBySearch(journey.page);

  // Act
  await journey.page.click('[data-id="tt0113277"]');
  await journey.page.click("#rail-details");
  await journey.page.waitFor("#watch-retry");
  await journey.page.click("#watch-retry");
  await journey.page.waitFor(
    '#watch-streaming a[aria-label="Amazon Prime Video watch provider"]',
  );
  const provider = await journey.page.text("#watch-streaming");
  await journey.close();

  // Assert
  expect(provider).toContain("Amazon Prime Video");
});
