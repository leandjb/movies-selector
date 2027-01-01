import { expect, it } from "vitest";
import { journeyEngine } from "./driver";
import { journeyPage } from "./support";

interface Rect {
  width: number;
  height: number;
  top: number;
  bottom: number;
}

interface Geometry {
  cards: Rect[];
  card: Rect;
  row: Rect;
  rail: Rect;
  panel: Rect | null;
  topBarBottom: number;
  overflowX: number;
  overflowY: number;
  titleBottom: number;
}

const viewports = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
] as const;

it.runIf(journeyEngine() === "chromium79")("Chromium 79 preserves board geometry at 1280x720 and 1920x1080", async () => {
  for (const viewport of viewports) {
    // Arrange
    const movies = Array.from({ length: 9 }, (_, index) => ({
      id: `tt${String(index + 1).padStart(7, "0")}`,
      title: index === 0
        ? "A Very Long Movie Title That Needs More Than Four Visible Lines at the Narrow Card Width"
        : `Movie number ${index + 1}`,
      year: 1991 + index,
      rating: 7.1,
      posterUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
      status: "ready",
      source: "tmdb",
      tmdbId: 1001 + index,
      mediaType: "movie",
    }));
    const { page, close } = await journeyPage({
      viewport,
      storage: {
        "shortlistBoard.v1": JSON.stringify(movies),
        "movieVotes.v1": JSON.stringify({ budget: 10, byId: {} }),
      },
    });
    const measure = (): Promise<Geometry> => page.evaluate(() => {
      const rect = (selector: string): Rect | null => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { width: box.width, height: box.height, top: box.top, bottom: box.bottom };
      };
      const card = rect(".menu__card");
      const row = rect(".carousel");
      const rail = rect(".command-rail");
      const panel = rect("#details-panel");
      const topBar = rect(".site-head__inner");
      const title = rect(".menu__title");
      return {
        cards: Array.from(document.querySelectorAll<HTMLElement>(".menu__card")).map((element) => {
          const box = element.getBoundingClientRect();
          return { width: box.width, height: box.height, top: box.top, bottom: box.bottom };
        }),
        card: card || { width: 0, height: 0, top: 0, bottom: 0 },
        row: row || { width: 0, height: 0, top: 0, bottom: 0 },
        rail: rail || { width: 0, height: 0, top: 0, bottom: 0 },
        panel,
        topBarBottom: topBar ? topBar.bottom : 0,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        overflowY: document.documentElement.scrollHeight - document.documentElement.clientHeight,
        titleBottom: title ? title.bottom : 0,
      };
    });

    // Act
    const closed = await measure();
    await page.click('[data-id="tt0000001"]');
    await page.click("#rail-details");
    await page.waitFor("#details-panel", "visible");
    const watch = await measure();
    await page.click("#details-tab-about");
    await page.evaluate(() => {
      const content = document.getElementById("details-about-content");
      if (content) {
        let html = "";
        for (let index = 0; index < 30; index += 1) {
          html += `<p>Long overview paragraph ${index + 1}.</p>`;
        }
        content.innerHTML = html;
      }
    });
    const about = await measure();
    await close();

    // Assert
    expect(closed.overflowX).toBeLessThanOrEqual(1);
    expect(closed.overflowY).toBeLessThanOrEqual(1);
    expect(
      Math.max(...closed.cards.map((item) => item.height)) -
      Math.min(...closed.cards.map((item) => item.height)),
    ).toBeLessThanOrEqual(1);
    for (const state of [watch, about]) {
      expect(Math.abs(state.card.width - closed.card.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(state.card.height - closed.card.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(state.row.height - closed.row.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(state.rail.top - closed.rail.top)).toBeLessThanOrEqual(1);
      expect(state.panel?.height).toBeCloseTo(state.row.height, 0);
      expect(state.panel?.width).toBeCloseTo(state.card.width, 0);
      expect(state.overflowX).toBeLessThanOrEqual(1);
      expect(state.overflowY).toBeLessThanOrEqual(1);
      expect(state.titleBottom).toBeLessThan(state.rail.top);
      expect(Math.abs((state.row.top - state.topBarBottom) - (state.rail.top - state.row.bottom))).toBeLessThanOrEqual(1);
    }
  }
});
