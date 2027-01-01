import AxeBuilder from "@axe-core/playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { imdbId, world } from "../support/world";
import { closeBrowser, movieFixtures, openSession, savedSession, settle, sites } from "./support";
import { measureText } from "./contrast-lib";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
] as const;

beforeEach(() => world.reset());
afterAll(closeBrowser);

describe("winner results responsive geometry", () => {
  for (const viewport of VIEWPORTS) {
    it(`keeps the complete winner result readable at ${viewport.width}x${viewport.height}`, async () => {
      // Arrange
      movieFixtures(9);
      const votes = Object.fromEntries(Array.from({ length: 9 }, (_, index) => [imdbId(index + 1), 1]));
      const session = await openSession({ storage: savedSession(9, { budget: 9, votes }) });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);
      await session.page.click("#show-winner");
      await session.page.waitForSelector("#winner-modal:not([hidden])");
      await session.page.keyboard.press("Tab");
      await session.page.keyboard.press("Shift+Tab");

      // Act
      const geometry = await session.page.evaluate(() => {
        const rect = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector)!;
          const box = element.getBoundingClientRect();
          return { top: box.top, right: box.right, bottom: box.bottom, left: box.left, width: box.width, height: box.height };
        };
        const close = document.querySelector<HTMLElement>("#winner-close")!;
        const header = document.querySelector<HTMLElement>("#winner-modal .modal__header")!;
        const body = document.getElementById("winner-results-body")!;
        const rows = [...document.querySelectorAll<HTMLElement>("#winner-rows .winner-row")];
        const headerTop = header.getBoundingClientRect().top;
        rows[rows.length - 1]!.scrollIntoView({ block: "end", inline: "nearest" });
        const last = rows[rows.length - 1]!.getBoundingClientRect();
        const bodyRect = body.getBoundingClientRect();
        const dialogRect = close.closest(".modal__dialog")!.getBoundingClientRect();
        const closeRect = close.getBoundingClientRect();
        const closeStyle = getComputedStyle(close);
        const feature = rect(".winner-feature");
        const ranking = rect(".winner-ranking");
        const poster = rect("#winner-poster");
        return {
          layout: document.documentElement.dataset.layout,
          wideSideBySide: feature.right <= ranking.left,
          narrowStacked: ranking.top >= feature.bottom - 1,
          posterRatio: poster.width / poster.height,
          posterVisible: poster.width > 0 && poster.height > 0
            && poster.left >= 0 && poster.right <= innerWidth,
          rowCount: rows.length,
          lastReachable: last.top >= bodyRect.top - 1 && last.bottom <= bodyRect.bottom + 1,
          headerFixed: Math.abs(header.getBoundingClientRect().top - headerTop) < 1,
          bodyScrollsAlone: body.scrollHeight >= body.clientHeight
            && !getComputedStyle(document.querySelector(".winner-feature")!).overflowY.includes("auto")
            && !getComputedStyle(document.querySelector(".winner-ranking")!).overflowY.includes("auto"),
          horizontalOverflow: Math.max(
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
            body.scrollWidth - body.clientWidth,
            close.closest(".modal__dialog")!.scrollWidth - close.closest(".modal__dialog")!.clientWidth,
          ),
          closeRing: {
            width: closeStyle.outlineWidth,
            style: closeStyle.outlineStyle,
            top: closeRect.top - 3 >= dialogRect.top,
            right: closeRect.right + 3 <= dialogRect.right,
            bottom: closeRect.bottom + 3 <= dialogRect.bottom,
            left: closeRect.left - 3 >= dialogRect.left,
          },
        };
      });
      const axe = await new AxeBuilder({ page: session.page })
        .include("#winner-modal")
        .withTags(TAGS)
        .analyze();
      const contrast = [];
      for (const selector of ["#winner-title", "#winner-votes", ".winner-row__title", ".winner-row__votes"]) {
        contrast.push(await measureText(session.page, selector));
      }
      await session.close();

      // Assert
      expect(geometry.layout).toBe(viewport.width < 1000 ? "feed" : "board");
      if (viewport.width >= 1000) {
        expect(geometry.wideSideBySide).toBe(true);
      } else {
        expect(geometry.narrowStacked).toBe(true);
      }
      expect(geometry.posterRatio).toBeCloseTo(2 / 3, 2);
      expect(geometry.posterVisible).toBe(true);
      expect(geometry.rowCount).toBe(9);
      expect(geometry.lastReachable).toBe(true);
      expect(geometry.headerFixed).toBe(true);
      expect(geometry.bodyScrollsAlone).toBe(true);
      expect(geometry.horizontalOverflow).toBeLessThanOrEqual(1);
      expect(geometry.closeRing).toEqual({
        width: "3px",
        style: "solid",
        top: true,
        right: true,
        bottom: true,
        left: true,
      });
      expect(axe.violations).toEqual([]);
      expect(contrast.filter((finding) => finding.ratio < finding.required)).toEqual([]);
    });
  }
});

describe("winner results input and motion", () => {
  it("supports Enter, Escape, Back, and Up/Down reading with focus return", async () => {
    // Arrange
    movieFixtures(9);
    const votes = Object.fromEntries(Array.from({ length: 9 }, (_, index) => [imdbId(index + 1), 1]));
    const session = await openSession({ storage: savedSession(9, { budget: 9, votes }) });
    await session.page.setViewportSize({ width: 1280, height: 720 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.focus("#show-winner");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#winner-modal:not([hidden])");
    const openedFocus = await session.page.evaluate(() => document.activeElement?.id);
    await session.page.keyboard.press("Tab");
    const readingFocus = await session.page.evaluate(() => document.activeElement?.id);
    await session.page.keyboard.press("ArrowDown");
    const down = await session.page.evaluate(() => document.getElementById("winner-results-body")!.scrollTop);
    await session.page.keyboard.press("ArrowUp");
    const up = await session.page.evaluate(() => document.getElementById("winner-results-body")!.scrollTop);
    await session.page.keyboard.press("Shift+Tab");
    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#winner-modal", { state: "hidden" });
    const escapeReturn = await session.page.evaluate(() => document.activeElement?.id);

    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#winner-modal:not([hidden])");
    await session.page.evaluate(() => {
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", {
        key: "Back",
        bubbles: true,
        cancelable: true,
      }));
    });
    await session.page.waitForSelector("#winner-modal", { state: "hidden" });
    const backReturn = await session.page.evaluate(() => document.activeElement?.id);

    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#winner-modal:not([hidden])");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#winner-modal", { state: "hidden" });
    const enterReturn = await session.page.evaluate(() => document.activeElement?.id);
    await session.close();

    // Assert
    expect(openedFocus).toBe("winner-close");
    expect(readingFocus).toBe("winner-results-body");
    expect(down).toBeGreaterThan(0);
    expect(up).toBe(0);
    expect(escapeReturn).toBe("show-winner");
    expect(backReturn).toBe("show-winner");
    expect(enterReturn).toBe("show-winner");
  });

  it("renders the final winner state without reveal motion when reduced motion is requested", async () => {
    // Arrange
    movieFixtures(3);
    const votes = Object.fromEntries(Array.from({ length: 3 }, (_, index) => [imdbId(index + 1), 1]));
    const session = await openSession({
      storage: savedSession(3, { budget: 3, votes }),
      reducedMotion: "reduce",
    });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.click("#show-winner");
    await session.page.waitForSelector("#winner-modal:not([hidden])");
    const motion = await session.page.evaluate(() => {
      const feature = getComputedStyle(document.querySelector(".winner-feature")!);
      const results = getComputedStyle(document.getElementById("winner-results-body")!);
      return {
        featureAnimation: feature.animationName,
        featureDuration: feature.animationDuration,
        resultTransition: results.transitionDuration,
        transform: feature.transform,
      };
    });
    await session.close();

    // Assert
    expect(motion).toEqual({
      featureAnimation: "none",
      featureDuration: "0s",
      resultTransition: "0s",
      transform: "none",
    });
  });
});
