import { expect, it } from "vitest";
import { addByLink, addBySearch, importOwnerGist, journeyPage, remove, voteFor } from "./support";

it("First visit starts with the prequel trilogy", async () => {
  // Arrange
  const journey = await journeyPage({ firstVisit: true });

  // Act
  const ids = await journey.page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("#movie-grid > .menu__card")].map((card) => card.dataset.id),
  );
  const titles = await journey.page.evaluate(() =>
    [...document.querySelectorAll("#movie-grid .menu__title")].map((node) => node.textContent),
  );
  await journey.close();

  // Assert
  expect(ids).toEqual(["tt0120915", "tt0121765", "tt0121766"]);
  expect(titles.join(" ")).toContain("Star Wars: Episode I");
});

it("Voter count and voting lead to a winner reveal", async () => {
  // Arrange
  const journey = await journeyPage();
  await addBySearch(journey.page);
  await addByLink(
    journey.page,
    "https://www.themoviedb.org/movie/429-il-buono-il-brutto-il-cattivo",
    "tt0060196",
  );

  // Act
  await journey.page.click("#budget-plus");
  await journey.page.click("#budget-plus");
  await voteFor(journey.page, "tt0113277", 4);
  await voteFor(journey.page, "tt0060196", 2);
  const readiness = await journey.page.text("#show-winner");
  await journey.page.click("#show-winner");
  await journey.page.waitFor("#winner-modal");
  const winner = await journey.page.text("#winner-hero");
  await journey.close();

  // Assert
  expect(readiness).toBe("Show winner");
  expect(winner).toContain("Heat");
  expect(winner).toContain("4 votes");
});

it("A complete night ends with a winner", async () => {
  // Arrange
  const journey = await journeyPage({ firstVisit: true });
  await remove(journey.page, "tt0121765");
  await remove(journey.page, "tt0121766");
  await addBySearch(journey.page);
  await addByLink(
    journey.page,
    "https://www.themoviedb.org/movie/429-il-buono-il-brutto-il-cattivo",
    "tt0060196",
  );
  await addByLink(
    journey.page,
    "https://www.imdb.com/title/tt42186253/?ref_=nv_sr_srsg_0",
    "tt42186253",
  );
  await importOwnerGist(journey.page);

  // Act
  await journey.page.click("#budget-plus");
  await journey.page.click("#budget-plus");
  await voteFor(journey.page, "tt0113277", 3);
  await voteFor(journey.page, "tt0060196", 2);
  await voteFor(journey.page, "tt42186253", 1);
  await journey.page.click("#show-winner");
  await journey.page.waitFor("#winner-modal");
  const winner = await journey.page.text("#winner-hero");
  const cardCount = await journey.page.count("#movie-grid > .menu__card");
  const summary = await journey.page.text("#toast-region");
  await journey.close();

  // Assert
  expect(winner).toContain("Heat");
  expect(winner).toContain("50%");
  expect(cardCount).toBe(6);
  expect(summary).toContain("Added 2 movies");
  expect(summary).toContain("2 duplicates");
  expect(summary).toContain("3 invalid");
});
