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
  const winner = {
    title: await journey.page.text("#winner-title"),
    votes: await journey.page.text("#winner-votes"),
  };
  await journey.close();

  // Assert
  expect(readiness).toBe("Show winner");
  expect(winner).toEqual({ title: "Heat", votes: "4 votes" });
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
  const talliedCount = await journey.page.evaluate(() => {
    const count = [...document.querySelectorAll<HTMLElement>("#movie-grid > .menu__card")]
      .filter((card) => {
        const title = card.querySelector(".menu__title");
        return card.querySelector(".menu__poster-skeleton") === null
          && title !== null
          && title.textContent !== "Unavailable";
      })
      .length;
    const showWinner = document.getElementById("show-winner") as HTMLButtonElement;
    showWinner.focus();
    showWinner.click();
    return count;
  });
  await journey.page.waitFor("#winner-modal");
  const winner = await journey.page.evaluate(() => {
    const poster = document.querySelector<HTMLImageElement>("#winner-poster");
    const title = document.getElementById("winner-title");
    const year = document.getElementById("winner-year");
    const votes = document.getElementById("winner-votes");
    const share = document.getElementById("winner-share");
    const rowText = (row: Element, selector: string) => {
      const node = row.querySelector(selector);
      return node ? node.textContent : null;
    };
    return {
      poster: poster ? poster.getAttribute("src") : null,
      posterAlt: poster ? poster.getAttribute("alt") : null,
      title: title ? title.textContent : null,
      year: year ? year.textContent : null,
      votes: votes ? votes.textContent : null,
      share: share ? share.textContent : null,
      rows: [...document.querySelectorAll("#winner-rows .winner-row")].map((row) => ({
        title: rowText(row, ".winner-row__title"),
        votes: rowText(row, ".winner-row__votes"),
        share: rowText(row, ".winner-row__pct"),
      })),
    };
  });
  const initialFocus = await journey.page.active();
  const cardCount = await journey.page.count("#movie-grid > .menu__card");
  const summary = await journey.page.text("#toast-region");
  await journey.page.click("#winner-close");
  await journey.page.waitFor("#winner-modal", "hidden");
  const returnedFocus = await journey.page.active();
  await journey.close();

  // Assert
  expect(winner.poster).toContain("image.tmdb.org");
  expect(winner.posterAlt).toBe("Heat poster");
  expect(winner.title).toBe("Heat");
  expect(winner.year).toBe("1995");
  expect(winner.votes).toBe("3 votes");
  expect(winner.share).toBe("50%");
  expect(winner.rows).toHaveLength(talliedCount);
  expect(winner.rows.slice(0, 3)).toEqual([
    { title: "Heat", votes: "3 votes", share: "50%" },
    { title: "The Good, the Bad and the Ugly", votes: "2 votes", share: "33%" },
    { title: "THE RIBBON HERO", votes: "1 vote", share: "17%" },
  ]);
  expect(initialFocus).toBe("button#winner-close");
  expect(returnedFocus).toBe("button#show-winner");
  expect(cardCount).toBe(6);
  expect(summary).toContain("Added 2 movies");
  expect(summary).toContain("2 duplicates");
  expect(summary).toContain("3 invalid");
});
