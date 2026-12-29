import { expect, it } from "vitest";
import { addByLink, addBySearch, journeyPage } from "./support";

it("Title search adds a movie", async () => {
  // Arrange
  const journey = await journeyPage();

  // Act
  await addBySearch(journey.page);
  const title = await journey.page.text('[data-id="tt0113277"] .menu__title');
  await journey.close();

  // Assert
  expect(title).toBe("Heat");
});

it("TMDB movie and TV links add their IMDb identities", async () => {
  // Arrange
  const journey = await journeyPage();

  // Act
  await addByLink(
    journey.page,
    "https://www.themoviedb.org/es/movie/429-il-buono-il-brutto-il-cattivo?language=es-ES",
    "tt0060196",
  );
  await addByLink(
    journey.page,
    "https://www.themoviedb.org/tv/296244-frisco-king",
    "tt37196475",
  );
  const ids = await journey.page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("#movie-grid > .menu__card")].map((card) => card.dataset.id),
  );
  await journey.close();

  // Assert
  expect(ids).toEqual(["tt0060196", "tt37196475"]);
});

it("Localized IMDb link with tracking parameters adds one card", async () => {
  // Arrange
  const journey = await journeyPage();

  // Act
  await addByLink(
    journey.page,
    "https://www.imdb.com/es/title/tt42186253/?ref_=nv_sr_srsg_0",
    "tt42186253",
  );
  const state = await journey.page.evaluate(() => {
    const title = document.querySelector('[data-id="tt42186253"] .menu__title');
    return {
      cards: document.querySelectorAll("#movie-grid > .menu__card").length,
      title: title ? title.textContent : null,
    };
  });
  await journey.close();

  // Assert
  expect(state).toEqual({ cards: 1, title: "THE RIBBON HERO" });
});
