import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { fillCard } from "../../src/scripts/cards";
import type { Movie } from "../../src/lib/types";

function setup() {
  const dom = new JSDOM(`
    <li role="option">
      <span class="menu__slot"></span>
      <div class="menu__poster-wrap"></div>
      <div class="menu__meta">
        <h3 class="menu__title"></h3>
        <div class="menu__badges">
          <span class="badge badge--score"></span>
          <span class="badge badge--year"></span>
        </div>
      </div>
    </li>
  `);
  const document = dom.window.document;
  const card = document.querySelector<HTMLElement>("li")!;
  const context = {
    rank: 3,
    boardSize: 6,
    share: 0,
    votes: 0,
    canAddVote: true,
    baseUrl: "/movies-selector/",
  };
  return { document, card, context };
}

function movie(overrides: Partial<Movie> = {}): Movie {
  return {
    id: "tt0113277",
    title: "Heat",
    year: 1995,
    rating: 8.7,
    posterUrl: null,
    status: "ready",
    source: "tmdb",
    ...overrides,
  };
}

describe("fillCard", () => {
  it("renders fixed score and year badge text with unavailable values", () => {
    // Arrange
    const { document, card, context } = setup();

    // Act
    fillCard(document, card, movie({ rating: null, year: null, source: "imdb" }), context);

    // Assert
    expect(card.querySelector(".badge--score")?.textContent).toBe("No score");
    expect(card.querySelector(".badge--year")?.textContent).toBe("No year");
    expect(card.querySelector<HTMLElement>(".badge--score")?.hidden).toBe(false);
  });

  it("renders a TMDB score and the complete accessible name", () => {
    // Arrange
    const { document, card, context } = setup();

    // Act
    fillCard(document, card, movie(), context);

    // Assert
    expect(card.querySelector(".badge--score")?.textContent).toBe("TMDB 8.7");
    expect(card.querySelector(".badge--year")?.textContent).toBe("1995");
    expect(card.getAttribute("aria-label")).toContain(
      "Slot 3 of 6, Heat, 1995, TMDB score 8.7",
    );
  });

  it("merges selection into the decorative slot badge and hides visual metadata", () => {
    // Arrange
    const { document, card, context } = setup();
    card.setAttribute("aria-selected", "true");

    // Act
    fillCard(document, card, movie(), context);

    // Assert
    expect(card.querySelector(".menu__slot")?.textContent).toBe("3 SELECTED");
    expect(card.querySelector(".menu__slot")?.getAttribute("aria-hidden")).toBe("true");
    expect(card.querySelector(".menu__badges")?.getAttribute("aria-hidden")).toBe("true");
  });
});
