import type { Page } from "playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { removePost79ApisBeforePlaywrightLoad } from "../support/engine-baseline";
import { imdbId, imdbLink, textGist, world } from "../support/world";
import { closeBrowser, movieFixtures, openSession, savedSession, settle, sites, type Session } from "./support";

beforeEach(() => world.reset());
afterAll(closeBrowser);

const active = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el && el !== document.body ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}` : null;
  });

async function webOSKey(page: Page, selector: string, keyCode: number): Promise<void> {
  await page.locator(selector).evaluate((element, code) => {
    const event = new KeyboardEvent("keydown", {
      key: "Unidentified",
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, "keyCode", { value: code });
    element.dispatchEvent(event);
  }, keyCode);
}

/** Presses Tab until the focused element matches `selector`, failing if it is unreachable. */
async function tabTo(page: Page, selector: string, max = 80): Promise<void> {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate((sel) => document.activeElement?.matches(sel) ?? false, selector)) return;
  }
  throw new Error(`${selector} is not reachable with Tab`);
}

async function boardPage(storage: Record<string, string> = {}): Promise<Session> {
  const session = await openSession({ storage });
  await session.page.goto(sites().keyed);
  await settle(session.page);
  return session;
}

async function addLinkWithKeyboard(page: Page, link: string, id: string) {
  await tabTo(page, "#add-movies");
  await page.keyboard.press("Enter");
  await tabTo(page, "#add-method-advanced");
  await page.keyboard.press("Enter");
  await tabTo(page, "#add-route-link");
  await page.keyboard.press("Enter");
  await tabTo(page, "#imdb-input");
  await page.keyboard.type(link);
  await page.keyboard.press("Enter");
  await page.waitForSelector(`[data-id="${id}"]`);
  await page.waitForSelector("#add-modal", { state: "hidden" });
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const width = Number.parseFloat(style.outlineWidth);
    return {
      focused: `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}`,
      visibleFocus: element.matches(":focus-visible"),
      style: style.outlineStyle,
      width,
      top: rect.top - width >= 0,
      right: rect.right + width <= innerWidth,
      bottom: rect.bottom + width <= innerHeight,
      left: rect.left - width >= 0,
    };
  });
}

describe("keyboard operation", () => {
  it("Portrait card back keeps Details page reading, country popover, and Close routes", async () => {
    // Arrange
    movieFixtures(1);
    world.providers.set("movie-1001", {
      CO: { flatrate: [{ provider_id: 8, provider_name: "Netflix" }], rent: [] },
    });
    const session = await openSession({ storage: savedSession(1) });
    await session.page.setViewportSize({ width: 390, height: 844 });
    await session.page.goto(sites().keyed);
    await settle(session.page);
    const card = session.page.locator(`[data-id="${imdbId(1)}"]`);

    // Act
    await card.press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    const enteredAt = await active(session.page);
    await session.page.locator("#details-tab-watch").press("ArrowDown");
    const pageReadingTarget = await active(session.page);
    await session.page.click("#country-control");
    const popover = await session.page.evaluate(() => {
      const body = document.getElementById("details-watch-panel")!.getBoundingClientRect();
      const panel = document.getElementById("country-selector")!.getBoundingClientRect();
      const head = document.querySelector<HTMLElement>(".details-panel__head")!;
      return {
        inside: panel.left >= body.left && panel.right <= body.right
          && panel.top >= body.top && panel.bottom <= body.bottom,
        headerVisible: head.getBoundingClientRect().height > 0,
      };
    });
    await session.page.keyboard.press("Escape");
    const canceledAt = await active(session.page);
    await session.page.locator("#details-tab-watch").focus();
    await session.page.keyboard.press("ArrowUp");
    const closeTarget = await active(session.page);
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#details-panel", { state: "hidden" });
    const returned = await session.page.evaluate(() =>
      document.activeElement === document.querySelector(".menu__card--selected"));
    await session.close();

    // Assert
    expect(enteredAt).toBe("button#details-tab-watch");
    expect(pageReadingTarget).toBe("section#details-watch-panel");
    expect(popover).toEqual({ inside: true, headerVisible: true });
    expect(canceledAt).toBe("button#country-control");
    expect(closeTarget).toBe("button#details-close");
    expect(returned).toBe(true);
  });

  it("Adding by TMDB link is keyboard-only and returns visible focus", async () => {
    // Arrange
    movieFixtures(1);
    const { page, close } = await boardPage();

    // Act
    const state = await addLinkWithKeyboard(page, "https://www.themoviedb.org/movie/1001-movie-number-1", imdbId(1));
    await close();

    // Assert
    expect(state).toEqual({
      focused: "button#add-movies",
      visibleFocus: true,
      style: "solid",
      width: 3,
      top: true,
      right: true,
      bottom: true,
      left: true,
    });
  });

  it("Adding by IMDb link is keyboard-only and returns visible focus", async () => {
    // Arrange
    movieFixtures(1);
    const { page, close } = await boardPage();

    // Act
    const state = await addLinkWithKeyboard(page, `https://www.imdb.com/es/title/${imdbId(1)}/?ref_=nv_sr`, imdbId(1));
    await close();

    // Assert
    expect(state).toEqual({
      focused: "button#add-movies",
      visibleFocus: true,
      style: "solid",
      width: 3,
      top: true,
      right: true,
      bottom: true,
      left: true,
    });
  });

  it("WebOS remote adds a search result", async () => {
    // Arrange
    const candidate = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
    world.search.set("Heat", [candidate]);
    world.tmdb.set("tt0113277", candidate);
    const { page, close } = await boardPage();

    // Act
    await webOSKey(page, "#add-movies", 13);
    await page.waitForSelector("#add-modal:not([hidden])");
    await webOSKey(page, "#add-method-search", 13);
    await page.fill("#title-search-input", "Heat");
    await page.locator("#title-search-submit").focus();
    await webOSKey(page, "#title-search-submit", 13);
    await page.waitForSelector(".title-search__result");
    await webOSKey(page, ".title-search__result", 13);
    await page.waitForSelector('[data-id="tt0113277"]');
    const state = await page.evaluate(() => ({
      closed: document.getElementById("add-modal")?.hidden,
      focused: document.activeElement?.getAttribute("data-id"),
      count: document.querySelectorAll(".menu__card").length,
    }));
    await close();

    // Assert
    expect(state).toEqual({ closed: true, focused: "tt0113277", count: 1 });
  });

  it("Real Chromium flow without post-79 APIs", async () => {
    // Arrange
    const session = await openSession();
    const pageErrors: Error[] = [];
    session.page.on("pageerror", (error) => pageErrors.push(error));
    await removePost79ApisBeforePlaywrightLoad(session.page);
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#add-modal:not([hidden])");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#add-screen-search:not([hidden])");
    await webOSKey(session.page, "#title-search-input", 461);
    await session.page.keyboard.press("ArrowDown");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#add-screen-advanced:not([hidden])");
    await webOSKey(session.page, "#add-route-link", 461);
    await webOSKey(session.page, "#add-method-advanced", 461);
    const state = {
      closed: await session.page.locator("#add-modal").isHidden(),
      focused: await active(session.page),
      errors: pageErrors.map((error) => error.message),
    };
    await session.close();

    // Assert
    expect(state).toEqual({ closed: true, focused: "button#add-movies", errors: [] });
  });

  it("The first visit renders: seed metadata is still loading and a seed card fails while ready cards remain D-pad operable with Enter Details and focus return", async () => {
    // Arrange
    world.tmdb.set("tt0120915", { tmdbId: 1893, mediaType: "movie", title: "Episode I", year: 1999 });
    world.tmdb.set("tt0121765", { status: 500 });
    world.imdb.set("tt0121765", { status: 500 });
    world.tmdb.set("tt0121766", { tmdbId: 1895, mediaType: "movie", title: "Episode III", year: 2005 });
    const session = await openSession({ seed: true, hold: ["tt0121766"] });
    await session.page.goto(sites().keyed);

    // Act
    await session.page.waitForSelector('[data-id="tt0120915"]');
    await session.page.waitForSelector('[data-id="tt0120915"] .menu__title:has-text("Episode I")');
    await session.page.waitForSelector('[data-id="tt0121765"] .menu__title:has-text("Unavailable")');
    const loadingBeforeRelease = await session.page.locator('[data-id="tt0121766"] .menu__poster-skeleton').count();
    await session.page.locator('[data-id="tt0120915"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    const firstTitle = await session.page.textContent("#details-panel-title");
    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#details-panel", { state: "hidden" });
    const returnedCard = await session.page.evaluate(() => document.activeElement?.getAttribute("data-id"));
    await session.page.keyboard.press("ArrowRight");
    const failedCard = await session.page.evaluate(() => document.activeElement?.getAttribute("data-id"));
    session.release();
    await session.page.waitForSelector('[data-id="tt0121766"] .menu__title:has-text("Episode III")');
    await session.close();

    // Assert
    expect(loadingBeforeRelease).toBe(1);
    expect(firstTitle).toBe("Episode I");
    expect(returnedCard).toBe("tt0120915");
    expect(failedCard).toBe("tt0121765");
  });

  it("Add main and Advanced choices move with arrows before Enter activation", async () => {
    // Arrange
    const session = await boardPage();

    // Act
    await tabTo(session.page, "#add-movies");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#add-modal:not([hidden])");
    await tabTo(session.page, "#add-method-search");
    const mainStart = await active(session.page);
    await session.page.keyboard.press("ArrowDown");
    const mainDown = await active(session.page);
    const visibleFocus = await session.page.evaluate(() =>
      document.activeElement?.matches(":focus-visible") ?? false);
    const screenAfterArrow = await session.page.locator("#add-modal").getAttribute("data-screen");
    await session.page.keyboard.press("Enter");
    const firstRoute = await active(session.page);
    await session.page.keyboard.press("ArrowDown");
    const secondRoute = await active(session.page);
    await session.page.keyboard.press("ArrowDown");
    const lastRoute = await active(session.page);
    await session.page.keyboard.press("ArrowDown");
    const clampedRoute = await active(session.page);
    await session.page.evaluate(() => {
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", {
        key: "Back",
        bubbles: true,
        cancelable: true,
      }));
    });
    const backChoice = await active(session.page);
    await session.page.keyboard.press("Escape");
    const returned = await active(session.page);
    await session.close();

    // Assert
    expect(mainStart).toBe("button#add-method-search");
    expect(mainDown).toBe("button#add-method-advanced");
    expect(visibleFocus).toBe(true);
    expect(screenAfterArrow).toBe("MAIN");
    expect(firstRoute).toBe("button#add-route-link");
    expect(secondRoute).toBe("button#add-route-username");
    expect(lastRoute).toBe("button#add-route-gist");
    expect(clampedRoute).toBe("button#add-route-gist");
    expect(backChoice).toBe("button#add-method-advanced");
    expect(returned).toBe("button#add-movies");
  });

  it("Focus indicator applies without focus-visible support", async () => {
    // Arrange
    const { page, close } = await boardPage();
    await page.evaluate(() => document.documentElement.setAttribute("data-focus-fallback", ""));

    // Act
    await tabTo(page, "#add-movies");
    const ring = await page.evaluate(() => {
      const control = document.activeElement as HTMLElement;
      const style = getComputedStyle(control);
      const rect = control.getBoundingClientRect();
      const width = Number.parseFloat(style.outlineWidth);
      const accentProbe = document.createElement("span");
      accentProbe.style.color = "var(--accent)";
      document.body.append(accentProbe);
      const accent = getComputedStyle(accentProbe).color;
      accentProbe.remove();
      return {
        style: style.outlineStyle,
        width,
        accent: style.outlineColor === accent,
        top: rect.top - width >= 0,
        right: rect.right + width <= innerWidth,
        bottom: rect.bottom + width <= innerHeight,
        left: rect.left - width >= 0,
      };
    });
    await close();

    // Assert
    expect(ring).toEqual({ style: "solid", width: 3, accent: true, top: true, right: true, bottom: true, left: true });
  });

  it("Pointer focus stays unmarked in modern engines", async () => {
    // Arrange
    const { page, close } = await boardPage();

    // Act
    await page.locator("#budget-plus").click();
    const focus = await page.evaluate(() => {
      const control = document.activeElement as HTMLElement;
      const style = getComputedStyle(control);
      return {
        fallback: document.documentElement.hasAttribute("data-focus-fallback"),
        id: control.id,
        visible: control.matches(":focus-visible"),
        outline: style.outlineStyle,
      };
    });
    await close();

    // Assert
    expect(focus).toEqual({ fallback: false, id: "budget-plus", visible: false, outline: "none" });
  });

  it("Flex gap fallback preserves command-rail, modal header, and chip spacing", async () => {
    // Arrange
    const { page, close } = await boardPage();

    const measure = (disableGap = false) =>
      page.evaluate((disableNativeGap) => {
        const selectors = [".command-rail__zone", ".modal__header", ".details-panel__chips"];
        return selectors.map((selector) => {
          const parent = document.createElement("div");
          parent.className = selector.slice(1);
          parent.style.position = "fixed";
          parent.style.width = "max-content";
          parent.style.visibility = "hidden";
          parent.style.justifyContent = "flex-start";
          parent.style.paddingRight = "0";
          if (disableNativeGap) parent.style.gap = "0";
          document.body.append(parent);
          for (let index = 0; index < 3; index += 1) {
            const child = document.createElement("span");
            child.style.display = "block";
            child.style.width = "20px";
            child.style.height = "20px";
            parent.append(child);
          }
          const children = [...parent.children].map((child) => child.getBoundingClientRect());
          const gaps = children.slice(1).map((rect, index) => rect.left - children[index]!.right);
          parent.remove();
          return gaps;
        });
      }, disableGap);

    // Act
    const modern = await measure();
    await page.evaluate(() => document.documentElement.setAttribute("data-flex-gap-fallback", ""));
    const fallback = await measure(true);
    await close();

    // Assert
    expect(fallback).toHaveLength(modern.length);
    for (let index = 0; index < modern.length; index += 1) {
      expect(fallback[index]).toHaveLength(modern[index]!.length);
      for (let gap = 0; gap < modern[index]!.length; gap += 1) {
        expect(Math.abs(fallback[index]![gap]! - modern[index]![gap]!)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("Thin scrollbars are unavailable", async () => {
    // Arrange
    movieFixtures(6);
    const { page, close } = await boardPage(savedSession(6));
    await page.locator(".menu").evaluate((element) => {
      (element as HTMLElement).style.scrollbarWidth = "auto";
    });

    // Act
    const first = page.locator('[data-id="tt0000001"]');
    await first.focus();
    for (let index = 0; index < 5; index += 1) await page.keyboard.press("ArrowRight");
    const state = await page.evaluate(() => {
      const carousel = document.querySelector<HTMLElement>(".menu")!;
      const card = document.activeElement as HTMLElement;
      const track = carousel.getBoundingClientRect();
      const rect = card.getBoundingClientRect();
      return {
        snap: getComputedStyle(carousel).scrollSnapType,
        scrollbar: getComputedStyle(carousel).scrollbarWidth,
        focusedId: card.dataset.id,
        visible: rect.left >= track.left - 1 && rect.right <= track.right + 1,
      };
    });
    await close();

    // Assert
    expect(state).toEqual({
      snap: "x mandatory",
      scrollbar: "auto",
      focusedId: "tt0000006",
      visible: true,
    });
  });

  it("Details Enter entry can escape Watch and About lower boundaries to Source", async () => {
    // Arrange
    movieFixtures(1);
    world.providers.set("movie-1001", {
      CO: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
        rent: [],
      },
    });
    const results = [];

    // Act
    for (const viewport of [
      { name: "desktop", width: 1280, height: 800 },
      { name: "mobile-portrait", width: 390, height: 844 },
    ]) {
      const session = await openSession({ storage: savedSession(1) });
      await session.page.setViewportSize({ width: viewport.width, height: viewport.height });
      await session.page.goto(sites().keyed);
      await settle(session.page);
      await session.page.locator('[data-id="tt0000001"]').press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");
      await session.page.waitForSelector(".provider-chip");
      const enteredAt = await active(session.page);
      for (let step = 0; step < 120 && await active(session.page) !== "a#details-panel-source"; step += 1) {
        await session.page.keyboard.press("ArrowDown");
      }
      const watchSource = await active(session.page);
      await session.page.keyboard.press("ArrowUp");
      const watchReturn = await active(session.page);
      await session.page.keyboard.press("Escape");
      await session.page.keyboard.press("ArrowRight");
      await session.page.keyboard.press("ArrowDown");
      const boardBefore = await session.page.evaluate(() => window.scrollY);
      await session.page.locator("#details-about-panel").evaluate((element) => {
        for (const control of element.querySelectorAll<HTMLElement>("button, a[href], [role='button']")) {
          control.hidden = true;
        }
        element.scrollTop = element.scrollHeight;
      });
      await session.page.keyboard.press("ArrowDown");
      const aboutSource = await active(session.page);
      const visibleFocus = await session.page.evaluate(() =>
        document.activeElement?.matches(":focus-visible") ?? false);
      const openState = await session.page.locator("#details-panel").isVisible();
      const boardAfter = await session.page.evaluate(() => window.scrollY);
      await session.page.keyboard.press("Escape");
      const tabAfterSourceEscape = await active(session.page);
      const openAfterAscent = await session.page.locator("#details-panel").isVisible();
      await session.page.keyboard.press("Escape");
      const closed = await session.page.locator("#details-panel").isHidden();
      const returned = await active(session.page);
      results.push({
        viewport: viewport.name,
        enteredAt,
        watchSource,
        watchReturn,
        aboutSource,
        visibleFocus,
        openState,
        boardBefore,
        boardAfter,
        tabAfterSourceEscape,
        openAfterAscent,
        closed,
        returned,
      });
      await session.close();
    }

    // Assert
    for (const result of results) {
      expect(result).toEqual({
        viewport: result.viewport,
        enteredAt: "button#details-tab-watch",
        watchSource: "a#details-panel-source",
        watchReturn: "a",
        aboutSource: "a#details-panel-source",
        visibleFocus: true,
        openState: true,
        boardBefore: result.boardBefore,
        boardAfter: result.boardBefore,
        tabAfterSourceEscape: "button#details-tab-about",
        openAfterAscent: true,
        closed: true,
        returned: "li",
      });
    }
  });

  it("About pages through thirty paragraphs before focusing the trailer at 1280x720", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1) });
    await session.page.setViewportSize({ width: 1280, height: 720 });
    await session.page.goto(sites().keyed);
    await settle(session.page);
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.click("#details-tab-about");
    await session.page.locator("#details-about-content").evaluate((content) => {
      content.replaceChildren();
      for (let paragraph = 0; paragraph < 30; paragraph += 1) {
        const row = document.createElement("p");
        row.className = "details-panel__overview test-overview-paragraph";
        row.dataset.paragraph = String(paragraph);
        row.textContent = `Overview paragraph ${paragraph + 1}.`;
        row.style.minHeight = "1rem";
        row.style.marginBottom = "1rem";
        content.append(row);
      }
      const trailer = document.createElement("a");
      trailer.id = "test-trailer";
      trailer.className = "details-panel__trailer";
      trailer.href = "https://www.youtube.com/watch?v=abc123";
      trailer.textContent = "Watch trailer";
      content.append(trailer);
    });

    // Act
    await session.page.locator("#details-tab-about").focus();
    await session.page.keyboard.press("ArrowDown");
    const seen = new Set<number>();
    for (let step = 0; step < 80; step += 1) {
      const visible = await session.page.evaluate(() => {
        const body = document.getElementById("details-about-panel")!;
        const viewport = body.getBoundingClientRect();
        return [...document.querySelectorAll<HTMLElement>(".test-overview-paragraph")]
          .filter((paragraph) => {
            const rect = paragraph.getBoundingClientRect();
            return rect.top >= viewport.top - 1 && rect.bottom <= viewport.bottom + 1;
          })
          .map((paragraph) => Number(paragraph.dataset.paragraph));
      });
      visible.forEach((paragraph) => seen.add(paragraph));
      if (await active(session.page) === "a#test-trailer") break;
      await session.page.keyboard.press("ArrowDown");
    }
    const result = {
      focused: await active(session.page),
      seenParagraphs: seen.size,
      remainingScroll: await session.page.evaluate(() => {
        const body = document.getElementById("details-about-panel")!;
        return body.scrollHeight - body.scrollTop - body.clientHeight;
      }),
    };
    await session.close();

    // Assert
    expect(result.focused).toBe("a#test-trailer");
    expect(result.seenParagraphs).toBe(30);
    expect(result.remainingScroll).toBeGreaterThanOrEqual(0);
  });

  it("Watch shows the complete attribution plate before Source and reads upward at 1280x720", async () => {
    // Arrange
    movieFixtures(1);
    world.providers.set("movie-1001", {
      CO: {
        flatrate: Array.from({ length: 12 }, (_, index) => ({
          provider_id: 100 + index,
          provider_name: `Streaming Provider ${index + 1}`,
        })),
        rent: Array.from({ length: 12 }, (_, index) => ({
          provider_id: 200 + index,
          provider_name: `Rent Provider ${index + 1}`,
        })),
      },
    });
    const session = await openSession({ storage: savedSession(1) });
    await session.page.setViewportSize({ width: 1280, height: 720 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.waitForFunction(() => document.querySelectorAll(".provider-chip").length === 24);
    await session.page.locator("#details-tab-watch").focus();
    await session.page.keyboard.press("ArrowDown");
    let plateShownBeforeSource = false;
    for (let step = 0; step < 120; step += 1) {
      const plate = await session.page.evaluate(() => {
        const body = document.getElementById("details-watch-panel")!;
        const attribution = document.querySelector<HTMLElement>(".watch-availability__attribution")!;
        const viewport = body.getBoundingClientRect();
        const rect = attribution.getBoundingClientRect();
        const x = Math.max(viewport.left, Math.min(innerWidth - 1, rect.left + rect.width / 2));
        const y = Math.max(viewport.top, Math.min(innerHeight - 1, rect.top + rect.height / 2));
        return {
          fullyVisible: rect.top >= viewport.top - 1 && rect.bottom <= viewport.bottom + 1,
          unobscured: document.elementsFromPoint(x, y)
            .some((element) => element.closest(".watch-availability__attribution") === attribution),
        };
      });
      const beforeSource = await active(session.page) !== "a#details-panel-source";
      plateShownBeforeSource ||= beforeSource && plate.fullyVisible && plate.unobscured;
      if (!beforeSource) break;
      await session.page.keyboard.press("ArrowDown");
    }
    const downward = await session.page.evaluate(() => {
      const body = document.getElementById("details-watch-panel")!;
      return {
        focused: document.activeElement?.id,
        scrollTop: body.scrollTop,
        maxScroll: body.scrollHeight - body.clientHeight,
      };
    });
    const scrollPositions = [downward.scrollTop];
    for (let step = 0; step < 160; step += 1) {
      if (await active(session.page) === "button#details-tab-watch") break;
      await session.page.keyboard.press("ArrowUp");
      scrollPositions.push(await session.page.evaluate(() =>
        document.getElementById("details-watch-panel")!.scrollTop));
    }
    const upward = {
      focused: await active(session.page),
      reachedTop: scrollPositions.includes(0),
      scrollMovedUp: scrollPositions.some((position, index) =>
        index > 0 && position < scrollPositions[index - 1]!),
    };
    await session.close();

    // Assert
    expect(downward.focused).toBe("details-panel-source");
    expect(downward.scrollTop).toBeCloseTo(downward.maxScroll, 0);
    expect(plateShownBeforeSource).toBe(true);
    expect(upward.focused).toBe("button#details-tab-watch");
    expect(upward.reachedTop).toBe(true);
    expect(upward.scrollMovedUp).toBe(true);
  });

  it("Details tab, scroll, country, provider, Close, and stale-selection paths are D-pad equivalent", async () => {
    // Arrange
    movieFixtures(2);
    world.providers.set("movie-1001", {
      CO: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
        rent: [{ provider_id: 2, provider_name: "Apple TV" }],
      },
    });
    const session = await boardPage(savedSession(2));

    // Act
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.click("#details-tab-about");
    await session.page.locator("#details-tab-about").press("ArrowRight");
    const linksCount = await session.page.locator("#details-tab-links, #details-links-panel").count();
    const tabCount = await session.page.locator('[role="tab"]').count();
    const sourceState = await session.page.evaluate(() => {
      const source = document.getElementById("details-panel-source") as HTMLAnchorElement | null;
      return {
        hidden: source?.hidden,
        target: source?.target,
        rel: source?.rel,
        outsideTablist: source?.closest("[role='tablist']") === null,
      };
    });
    await session.page.locator("#details-tab-watch").press("ArrowLeft");
    const aboutVisible = await session.page.locator("#details-about-panel").isVisible();
    const geometry = await session.page.evaluate(() => {
      const panel = document.getElementById("details-panel") as HTMLElement;
      const head = document.querySelector(".details-panel__head") as HTMLElement;
      const tabs = document.querySelector(".details-panel__tabs") as HTMLElement;
      const body = document.querySelector("#details-about-panel") as HTMLElement;
      const close = document.getElementById("details-close") as HTMLElement;
      const source = document.getElementById("details-panel-source") as HTMLElement;
      const before = {
        head: head.getBoundingClientRect().top,
        tabs: tabs.getBoundingClientRect().top,
        close: close.getBoundingClientRect().top,
        source: source.getBoundingClientRect().top,
      };
      body.scrollTop = body.scrollHeight;
      return {
        before,
        after: {
          head: head.getBoundingClientRect().top,
          tabs: tabs.getBoundingClientRect().top,
          close: close.getBoundingClientRect().top,
          source: source.getBoundingClientRect().top,
        },
        scrollable: body.scrollHeight > body.clientHeight,
        overflow: getComputedStyle(body).overflowY,
        panelOverflow: getComputedStyle(panel).overflow,
      };
    });
    await session.page.click("#details-tab-watch");
    const watchGeometryBefore = await session.page.evaluate(() => {
      const panel = document.getElementById("details-panel")!;
      const body = document.getElementById("details-watch-panel")!;
      return {
        panelHeight: panel.getBoundingClientRect().height,
        bodyHeight: body.getBoundingClientRect().height,
      };
    });
    await session.page.click("#country-control");
    const popoverGeometry = await session.page.evaluate(() => {
      const panel = document.getElementById("details-panel")!.getBoundingClientRect();
      const body = document.getElementById("details-watch-panel")!.getBoundingClientRect();
      const popover = document.getElementById("country-selector")!.getBoundingClientRect();
      return {
        panel: { top: panel.top, right: panel.right, bottom: panel.bottom, left: panel.left },
        body: { top: body.top, right: body.right, bottom: body.bottom, left: body.left },
        popover: { top: popover.top, right: popover.right, bottom: popover.bottom, left: popover.left },
        panelHeight: panel.height,
        bodyHeight: body.height,
      };
    });
    await session.page.keyboard.press("Escape");
    const cancelFocus = await active(session.page);
    await session.page.click("#country-control");
    await session.page.keyboard.press("ArrowDown");
    await session.page.keyboard.press("Enter");
    await session.page.waitForFunction(() => document.activeElement?.id === "country-control");
    const applyFocus = await active(session.page);
    await session.page.locator('[data-id="tt0000002"]').click();
    await session.page.waitForFunction(() => {
      const title = document.getElementById("details-panel-title")?.textContent?.trim();
      return title !== null && title !== undefined && title !== "" && title !== "Movie 1";
    });
    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#details-panel", { state: "hidden" });
    const returned = await active(session.page);
    await session.close();

    // Assert
    expect(linksCount).toBe(0);
    expect(tabCount).toBe(2);
    expect(sourceState).toEqual({
      hidden: false,
      target: "_blank",
      rel: "noopener noreferrer",
      outsideTablist: true,
    });
    expect(aboutVisible).toBe(false);
    expect(geometry.before).toEqual(geometry.after);
    expect(geometry.overflow).toBe("auto");
    expect(geometry.panelOverflow).toBe("hidden");
    expect(popoverGeometry.popover.left).toBeGreaterThanOrEqual(popoverGeometry.panel.left);
    expect(popoverGeometry.popover.right).toBeLessThanOrEqual(popoverGeometry.panel.right);
    expect(popoverGeometry.popover.top).toBeGreaterThanOrEqual(popoverGeometry.body.top);
    expect(popoverGeometry.popover.bottom).toBeLessThanOrEqual(popoverGeometry.panel.bottom);
    expect(popoverGeometry.panelHeight).toBe(watchGeometryBefore.panelHeight);
    expect(popoverGeometry.bodyHeight).toBe(watchGeometryBefore.bodyHeight);
    expect(cancelFocus).toBe("button#country-control");
    expect(applyFocus).toBe("button#country-control");
    expect(returned).toBe("li");
  });

  it("Details body Back consumes one level and country popover Back stays higher priority", async () => {
    // Arrange
    movieFixtures(1);
    world.providers.set("movie-1001", {
      CO: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
        rent: [{ provider_id: 2, provider_name: "Apple TV" }],
      },
    });
    const session = await boardPage(savedSession(1));

    // Act
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.locator("#details-tab-watch").press("ArrowDown");
    const bodyAfterDown = await session.page.evaluate(() => document.activeElement?.id);
    await session.page.locator("#details-watch-panel").press("ArrowLeft");
    const tabAfterLeft = await session.page.evaluate(() => document.activeElement?.id);
    await session.page.locator("#details-tab-watch").press("ArrowDown");
    await session.page.locator("#details-watch-panel").press("Escape");
    const tabAfterBack = await session.page.evaluate(() => document.activeElement?.id);
    const openAfterBack = await session.page.locator("#details-panel").isVisible();
    await session.page.click("#country-control");
    await session.page.keyboard.press("Escape");
    const countryCancelled = await session.page.evaluate(() => ({
      panelHidden: (document.getElementById("details-panel") as HTMLElement).hidden,
      countryExpanded: document.getElementById("country-control")?.getAttribute("aria-expanded"),
      activeId: (document.activeElement as HTMLElement | null)?.id,
    }));

    // Assert
    expect(bodyAfterDown).toBe("details-watch-panel");
    expect(tabAfterLeft).toBe("details-tab-watch");
    expect(tabAfterBack).toBe("details-tab-watch");
    expect(openAfterBack).toBe(true);
    expect(countryCancelled).toEqual({
      panelHidden: false,
      countryExpanded: "false",
      activeId: "country-control",
    });
    await session.close();
  });

  it("Watch and About controls traverse in order and About keeps board scrolling unchanged", async () => {
    // Arrange
    movieFixtures(1);
    world.providers.set("movie-1001", {
      CO: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
        rent: [{ provider_id: 2, provider_name: "Apple TV" }],
      },
    });
    const session = await boardPage(savedSession(1));

    // Act
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.waitForSelector(".provider-chip");
    await session.page.locator("#details-tab-watch").press("ArrowDown");
    await session.page.locator("#details-watch-panel").press("ArrowDown");
    const watchControl = await active(session.page);
    await session.page.keyboard.press("ArrowDown");
    const firstProvider = await session.page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return { id: active?.id, text: active?.textContent?.trim(), className: active?.className };
    });
    await session.page.keyboard.press("ArrowDown");
    const secondProvider = await session.page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return { id: active?.id, text: active?.textContent?.trim(), className: active?.className };
    });
    await session.page.keyboard.press("Escape");
    const tabAfterControlEscape = await active(session.page);
    await session.page.keyboard.press("ArrowRight");
    await session.page.keyboard.press("ArrowDown");
    const aboutTop = await session.page.evaluate(() => {
      const body = document.getElementById("details-about-panel") as HTMLElement;
      const boardBefore = window.scrollY;
      body.scrollTop = 0;
      body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
      return { activeId: (document.activeElement as HTMLElement | null)?.id, boardAfter: window.scrollY, boardBefore };
    });
    await session.page.keyboard.press("ArrowRight");
    await session.page.keyboard.press("ArrowDown");
    await session.page.keyboard.press("ArrowDown");
    const sourceControl = await session.page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      const source = document.getElementById("details-panel-source") as HTMLAnchorElement | null;
      return {
        activeId: active?.id,
        sourceId: source?.id,
        text: source?.textContent?.trim(),
        outsideTablist: source?.closest("[role='tablist']") === null,
      };
    });
    await session.page.keyboard.press("Escape");
    const tabAfterSourceEscape = await active(session.page);
    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#details-panel", { state: "hidden" });
    const returnedCard = await active(session.page);
    await session.close();

    // Assert
    expect(watchControl).toBe("button#country-control");
    expect(firstProvider).toEqual({ id: "", text: "Netflix", className: "provider-chip" });
    expect(secondProvider).toEqual({ id: "", text: "Apple TV", className: "provider-chip" });
    expect(tabAfterControlEscape).toBe("button#details-tab-watch");
    expect(aboutTop).toEqual({ activeId: "details-tab-about", boardAfter: 0, boardBefore: 0 });
    expect(sourceControl).toEqual({
      activeId: "details-about-panel",
      sourceId: "details-panel-source",
      text: "Open on TMDB",
      outsideTablist: true,
    });
    expect(tabAfterSourceEscape).toBe("button#details-tab-about");
    expect(returnedCard).toBe("li");
  });

  it("Country list navigation: panel tabs, country selection, provider chips, and Back are keyboard operable", async () => {
    // Arrange
    movieFixtures(1);
    world.providers.set("movie-1001", {
      CO: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.jpg" }],
        rent: [{ provider_id: 2, provider_name: "Apple TV", logo_path: "/apple.jpg" }],
      },
      AR: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
        rent: [],
      },
    });
    const session = await boardPage(savedSession(1));

    // Act
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    const tabFocus = await active(session.page);
    await session.page.click("#details-tab-about");
    const aboutVisible = await session.page.locator("#details-about-panel").isVisible();
    await session.page.click("#details-tab-watch");
    await session.page.click("#country-control");
    const selectorState = await session.page.evaluate(() => {
      const root = document.getElementById("country-selector") as HTMLElement | null;
      const control = document.getElementById("country-control") as HTMLButtonElement | null;
      return { hidden: root?.hidden ?? null, expanded: control?.getAttribute("aria-expanded") };
    });
    await session.page.keyboard.press("ArrowDown");
    await session.page.keyboard.press("Enter");
    await session.page.waitForFunction(() => document.getElementById("country-control")?.textContent !== "");
    await session.page.keyboard.press("Escape");
    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#details-panel", { state: "hidden" });
    const returned = await active(session.page);
    const providerImageCount = await session.page.locator(".provider-chip img").count();
    await session.close();

    // Assert
    expect(tabFocus).toBe("button#details-tab-watch");
    expect(aboutVisible).toBe(true);
    expect(selectorState).toEqual({ hidden: false, expanded: "true" });
    expect(returned).toBe("li");
    expect(providerImageCount).toBe(0);
  });

  it("Spain and Russia country labels stay visible and D-pad confirmation returns focus", async () => {
    // Arrange
    movieFixtures(1);
    world.regions.set("regions", {
      results: [
        { iso_3166_1: "CO", english_name: "Colombia" },
        { iso_3166_1: "ES", english_name: "Spain" },
        { iso_3166_1: "RU", english_name: "Russia" },
      ],
    });
    world.providers.set("movie-1001", {
      ES: {
        flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
        rent: [],
      },
      RU: {
        flatrate: [],
        rent: [{ provider_id: 2, provider_name: "Apple TV" }],
      },
    });
    const session = await boardPage(savedSession(1));

    // Act
    await session.page.locator('[data-id="tt0000001"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.click("#country-control");
    await session.page.keyboard.press("ArrowDown");
    await session.page.keyboard.press("Enter");
    await session.page.waitForFunction(() => document.getElementById("country-control")?.textContent === "Russia (RU)");
    await session.page.waitForFunction(() => (document.activeElement as HTMLElement | null)?.id === "country-control");
    await session.page.waitForFunction(() => (document.getElementById("country-selector") as HTMLElement | null)?.hidden === true);
    await session.page.waitForFunction(() => document.getElementById("watch-status")?.textContent === "Watch availability updated.");
    const russia = await session.page.evaluate(() => ({
      control: document.getElementById("country-control")?.textContent,
      activeId: (document.activeElement as HTMLElement | null)?.id,
      hidden: (document.getElementById("country-selector") as HTMLElement | null)?.hidden,
      live: document.getElementById("watch-status")?.textContent,
    }));
    await session.page.click("#country-control");
    await session.page.keyboard.press("ArrowDown");
    await session.page.keyboard.press("Enter");
    await session.page.waitForFunction(() => document.getElementById("country-control")?.textContent === "Spain (ES)");
    await session.page.waitForFunction(() => (document.activeElement as HTMLElement | null)?.id === "country-control");
    await session.page.waitForFunction(() => (document.getElementById("country-selector") as HTMLElement | null)?.hidden === true);
    const spain = await session.page.evaluate(() => ({
      control: document.getElementById("country-control")?.textContent,
      activeId: (document.activeElement as HTMLElement | null)?.id,
      hidden: (document.getElementById("country-selector") as HTMLElement | null)?.hidden,
    }));
    await session.close();

    // Assert
    expect(russia.control).toBe("Russia (RU)");
    expect(russia.activeId).toBe("country-control");
    expect(russia.hidden).toBe(true);
    expect(russia.live).toBe("Watch availability updated.");
    expect(spain.control).toBe("Spain (ES)");
    expect(spain.activeId).toBe("country-control");
    expect(spain.hidden).toBe(true);
  });
  it("Loading state is announced; Result count is announced; Search request fails; Title search shows loading, results, no-results, and failure states", async () => {
    // Arrange
    const candidate = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
    world.search.set("Heat", [candidate]);
    const resultsSession = await boardPage();

    // Act
    await tabTo(resultsSession.page, "#add-movies");
    await resultsSession.page.keyboard.press("Enter");
    await tabTo(resultsSession.page, "#add-method-search");
    await resultsSession.page.keyboard.press("Enter");
    await resultsSession.page.fill("#title-search-input", "Heat");
    await resultsSession.page.press("#title-search-input", "Enter");
    await resultsSession.page.waitForSelector(".title-search__result");
    const resultStatus = await resultsSession.page.textContent("#title-search-status");
    await resultsSession.close();

    world.reset();
    const emptySession = await boardPage();
    await tabTo(emptySession.page, "#add-movies");
    await emptySession.page.keyboard.press("Enter");
    await tabTo(emptySession.page, "#add-method-search");
    await emptySession.page.keyboard.press("Enter");
    await emptySession.page.fill("#title-search-input", "Nobody");
    await emptySession.page.press("#title-search-input", "Enter");
    await emptySession.page.waitForSelector("#title-search-status");
    await emptySession.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "No movies found. Try another name.");
    const emptyStatus = await emptySession.page.textContent("#title-search-status");
    await emptySession.close();

    world.reset();
    world.search.set("Heat", { status: 500 });
    const failureSession = await boardPage();
    await tabTo(failureSession.page, "#add-movies");
    await failureSession.page.keyboard.press("Enter");
    await tabTo(failureSession.page, "#add-method-search");
    await failureSession.page.keyboard.press("Enter");
    await failureSession.page.fill("#title-search-input", "Heat");
    await failureSession.page.press("#title-search-input", "Enter");
    await failureSession.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "Search did not load. Try again.");
    const failureStatus = await failureSession.page.textContent("#title-search-status");
    await failureSession.close();

    const loadingSession = await openSession({ hold: ["search/multi"] });
    await loadingSession.page.goto(sites().keyed);
    await settle(loadingSession.page);
    await tabTo(loadingSession.page, "#add-movies");
    await loadingSession.page.keyboard.press("Enter");
    await tabTo(loadingSession.page, "#add-method-search");
    await loadingSession.page.keyboard.press("Enter");
    await loadingSession.page.fill("#title-search-input", "Heat");
    await loadingSession.page.press("#title-search-input", "Enter");
    await loadingSession.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "Searching…");
    const loadingStatus = await loadingSession.page.textContent("#title-search-status");
    loadingSession.release();
    await loadingSession.close();

    // Assert
    expect(resultStatus).toBe("1 result found.");
    expect(emptyStatus).toBe("No movies found. Try another name.");
    expect(failureStatus).toBe("Search did not load. Try again.");
    expect(loadingStatus).toBe("Searching…");
  });

  it("Title search rows, Back, Escape, Enter, Tab, and Add close are keyboard operable", async () => {
    // Arrange
    const first = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
    const second = { tmdbId: 1396, mediaType: "tv" as const, title: "Breaking Bad", year: 2008, rating: 9.1 };
    world.search.set("Heat", [first, second]);
    world.tmdb.set("tt0113277", first);
    const session = await boardPage();

    // Act
    await tabTo(session.page, "#add-movies");
    await session.page.keyboard.press("Enter");
    await tabTo(session.page, "#add-method-search");
    await session.page.keyboard.press("Enter");
    await session.page.fill("#title-search-input", "Heat");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector(".title-search__result");
    const results = session.page.locator(".title-search__result");
    await results.nth(0).press("ArrowDown");
    const downSecond = await session.page.evaluate(() => document.activeElement?.textContent?.trim());
    await session.page.keyboard.press("Tab");
    const tabClose = await active(session.page);
    await session.page.locator("#title-search-submit").press("ArrowUp");
    const upSecond = await session.page.evaluate(() => document.activeElement?.textContent?.trim());
    await results.nth(1).press("ArrowDown");
    const downSubmit = await active(session.page);
    await session.page.keyboard.press("Escape");
    const escapeTrigger = await active(session.page);
    const visibleFocus = await session.page.evaluate(() => document.activeElement?.matches(":focus-visible") ?? false);
    const remainingAfterEscape = await results.count();

    await tabTo(session.page, "#add-movies");
    await session.page.keyboard.press("Enter");
    await tabTo(session.page, "#add-method-search");
    await session.page.keyboard.press("Enter");
    await session.page.fill("#title-search-input", "Heat");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector(".title-search__result");
    await results.nth(1).evaluate((element) => {
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Back", bubbles: true, cancelable: true }));
    });
    const backChoice = await active(session.page);
    const remainingAfterBack = await results.count();

    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#add-modal", { state: "hidden" });
    await tabTo(session.page, "#add-movies");
    await session.page.keyboard.press("Enter");
    await tabTo(session.page, "#add-method-search");
    await session.page.keyboard.press("Enter");
    await session.page.fill("#title-search-input", "Heat");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector(".title-search__result");
    await results.nth(0).press("Enter");
    await session.page.waitForSelector("#add-modal", { state: "hidden" });
    const addedCardFocus = await active(session.page);

    await tabTo(session.page, "#add-movies");
    await session.page.keyboard.press("Enter");
    await session.page.waitForSelector("#add-modal:not([hidden])");
    await session.page.keyboard.press("Escape");
    await session.page.waitForSelector("#add-modal", { state: "hidden" });
    const addTriggerFocus = await active(session.page);
    await session.close();

    // Assert
    expect(downSecond).toContain("Breaking Bad");
    expect(tabClose).toBe("button");
    expect(upSecond).toContain("Breaking Bad");
    expect(downSubmit).toBe("button#title-search-submit");
    expect(escapeTrigger).toBe("button#add-movies");
    expect(visibleFocus).toBe(true);
    expect(remainingAfterEscape).toBe(0);
    expect(backChoice).toBe("button#add-method-search");
    expect(remainingAfterBack).toBe(0);
    expect(addedCardFocus).toBe("li");
    expect(addTriggerFocus).toBe("button#add-movies");
  });

  it("Search duplicate is reported; Build has no TMDB key; Title search avoids duplicate and keyless card adds", async () => {
    // Arrange
    const candidate = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
    world.search.set("Heat", [candidate]);
    world.tmdb.set("tt0113277", candidate);
    const duplicateSession = await boardPage({
      "shortlistBoard.v1": JSON.stringify([{ id: "tt0113277", title: "Heat", year: 1995, rating: 8.7, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 949, mediaType: "movie" }]),
    });

    // Act
    await tabTo(duplicateSession.page, "#add-movies");
    await duplicateSession.page.keyboard.press("Enter");
    await tabTo(duplicateSession.page, "#add-method-search");
    await duplicateSession.page.keyboard.press("Enter");
    await duplicateSession.page.fill("#title-search-input", "Heat");
    await duplicateSession.page.press("#title-search-input", "Enter");
    await duplicateSession.page.waitForSelector(".title-search__result");
    await duplicateSession.page.locator(".title-search__result").press("Enter");
    await duplicateSession.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "That title is already on the board.");
    const duplicateStatus = await duplicateSession.page.textContent("#title-search-status");
    const duplicateCards = await duplicateSession.page.locator("#movie-grid > .menu__card").count();
    await duplicateSession.close();

    world.reset();
    const keylessSession = await openSession();
    await keylessSession.page.goto(sites().keyless);
    await settle(keylessSession.page);
    await tabTo(keylessSession.page, "#add-movies");
    await keylessSession.page.keyboard.press("Enter");
    await tabTo(keylessSession.page, "#add-method-search");
    await keylessSession.page.keyboard.press("Enter");
    await keylessSession.page.fill("#title-search-input", "Heat");
    await keylessSession.page.press("#title-search-input", "Enter");
    await keylessSession.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent?.includes("Title search is unavailable"));
    const keylessStatus = await keylessSession.page.textContent("#title-search-status");
    const keylessCards = await keylessSession.page.locator("#movie-grid > .menu__card").count();
    await keylessSession.close();

    // Assert
    expect(duplicateStatus).toBe("That title is already on the board.");
    expect(duplicateCards).toBe(1);
    expect(keylessStatus).toBe("Title search is unavailable. Paste an IMDb link or import a gist.");
    expect(keylessCards).toBe(0);
  });

  it("Readiness announces the last vote, keeps valid vote focus, and activates winner with Enter: The last vote is allocated by keyboard; Winner becomes reachable", async () => {
    // Arrange
    movieFixtures(1);
    const { page, close } = await boardPage({
      "shortlistBoard.v1": JSON.stringify([{ id: imdbId(1), title: "A", year: 2000, rating: 7, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 1001, mediaType: "movie" }]),
      "movieVotes.v1": JSON.stringify({ budget: 2, byId: {} }),
    });
    await page.locator(`[data-id="${imdbId(1)}"]`).click();

    // Act
    await tabTo(page, "#rail-vote-inc");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    const live = await page.textContent("#readiness-live");
    const status = await page.textContent("#show-winner");
    const winnerDisabled = await page.locator("#show-winner").evaluate((node) => (node as HTMLButtonElement).disabled);
    const focus = await active(page);
    await tabTo(page, "#show-winner");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#winner-modal:not([hidden])");
    const modalOpen = await page.locator("#winner-modal").evaluate((node) => !(node as HTMLElement).hidden);
    await close();

    // Assert
    expect(live).toBe("Show winner is ready");
    expect(status).toBe("Show winner");
    expect(winnerDisabled).toBe(false);
    expect(focus).toBe("button#rail-vote-inc");
    expect(modalOpen).toBe(true);
  });

  it("Board shell D-pad reaches budget and winner, returns focus, and keeps four-edge rings visible", async () => {
    // Arrange
    movieFixtures(1);
    const { page, close } = await boardPage({
      "shortlistBoard.v1": JSON.stringify([{ id: imdbId(1), title: "A", year: 2000, rating: 7, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 1001, mediaType: "movie" }]),
      "movieVotes.v1": JSON.stringify({ budget: 2, byId: {} }),
    });
    await page.locator(`[data-id="${imdbId(1)}"]`).click();

    // Act
    await page.locator(`[data-id="${imdbId(1)}"]`).press("ArrowUp");
    const topFromCard = await active(page);
    await page.keyboard.press("ArrowRight");
    const topNext = await active(page);
    const initiallyDisabled = await page.locator("#show-winner").evaluate((node) =>
      (node as HTMLButtonElement).disabled);
    await page.keyboard.press("ArrowRight");
    const disabledWinnerSkipped = await active(page);

    await page.locator("#rail-vote-inc").press("Enter");
    await page.locator("#rail-vote-inc").press("Enter");
    const live = await page.textContent("#readiness-live");
    const status = await page.textContent("#show-winner");
    await page.keyboard.press("ArrowUp");
    const cardFromRail = await active(page);
    await page.keyboard.press("ArrowUp");
    const budgetFromCard = await active(page);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const winnerFromTop = await active(page);
    await page.keyboard.press("Enter");
    await page.waitForSelector("#winner-modal:not([hidden])");
    const modalOpen = await page.locator("#winner-modal").evaluate((node) => !(node as HTMLElement).hidden);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#winner-modal", { state: "hidden" });
    const returned = await active(page);
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const width = Number.parseFloat(style.outlineWidth);
      return {
        style: style.outlineStyle,
        width,
        top: rect.top - width >= 0,
        right: rect.right + width <= innerWidth,
        bottom: rect.bottom + width <= innerHeight,
        left: rect.left - width >= 0,
      };
    });
    await close();

    // Assert
    expect(topFromCard).toBe("button#budget-minus");
    expect(topNext).toBe("button#budget-plus");
    expect(initiallyDisabled).toBe(true);
    expect(disabledWinnerSkipped).toBe("button#budget-plus");
    expect(live).toBe("Show winner is ready");
    expect(status).toBe("Show winner");
    expect(cardFromRail).toBe("li");
    expect(budgetFromCard).toBe("button#budget-minus");
    expect(winnerFromTop).toBe("button#show-winner");
    expect(modalOpen).toBe(true);
    expect(returned).toBe("button#show-winner");
    expect(ring).toEqual({ style: "solid", width: 3, top: true, right: true, bottom: true, left: true });
  });

  it("Add opens as a dialog: Keyboard-only voting and reveal add, vote, reveal, Escape, and focus returns", async () => {
    // Arrange
    movieFixtures(2);
    const { page, close } = await boardPage({ "movieVotes.v1": JSON.stringify({ budget: 2, byId: {} }) });

    // Act
    await tabTo(page, "#add-movies");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-method-advanced");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-route-link");
    await page.keyboard.press("Enter");
    await tabTo(page, "#imdb-input");
    await page.keyboard.type(imdbLink(1));
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-movies");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-method-advanced");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-route-link");
    await page.keyboard.press("Enter");
    await tabTo(page, "#imdb-input");
    await page.keyboard.type(imdbLink(2));
    await page.keyboard.press("Enter");
    await page.waitForSelector(`[data-id="${imdbId(2)}"] .menu__title:has-text("Movie number 2")`);
    const added = await page.locator("#movie-grid > .menu__card").count();

    await tabTo(page, "#rail-vote-inc");
    await page.keyboard.press("Enter");
    await tabTo(page, `[data-id="${imdbId(2)}"]`);
    await page.keyboard.press("Enter");
    await tabTo(page, "#rail-vote-inc");
    await page.keyboard.press("Space");
    const readiness = await page.textContent("#show-winner");

    await tabTo(page, "#show-winner");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#winner-modal:not([hidden])");
    const insideModal = await page.evaluate(() => document.getElementById("winner-modal")!.contains(document.activeElement));
    await page.keyboard.press("Escape");
    await page.waitForSelector("#winner-modal", { state: "hidden" });
    const returned = await active(page);
    await close();

    // Assert
    expect(added).toBe(2);
    expect(readiness).toBe("Show winner");
    expect(insideModal).toBe(true);
    expect(returned).toBe("button#show-winner");
  });

  it("Clear all confirms before erasing and restores focus after cancel or confirm", async () => {
    // Arrange
    movieFixtures(2);
    const { page, close } = await boardPage({
      "shortlistBoard.v1": JSON.stringify([{ id: imdbId(1), title: "A", year: 2000, rating: null, posterUrl: null, status: "ready", source: "imdb" }]),
    });

    // Act
    await tabTo(page, "#clear-all");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#clear-modal:not([hidden])");
    const initialFocusOnCancel = await page.locator("#clear-modal .modal__cancel")
      .evaluate((element) => element === document.activeElement);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#clear-modal", { state: "hidden" });
    const cancelFocus = await active(page);
    await tabTo(page, "#clear-all");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#clear-modal:not([hidden])");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#movie-grid .menu__empty");
    const returned = await active(page);
    await close();

    // Assert
    expect(initialFocusOnCancel).toBe(true);
    expect(cancelFocus).toBe("button#clear-all");
    expect(returned).toBe("button#add-movies");
  });

  it("Gist URL or ID route validates and adds without pointer input", async () => {
    // Arrange
    movieFixtures(1);
    const id = "0123456789abcdef0123456789abcdef";
    world.gists.set(id, textGist(imdbLink(1), "movies.txt"));
    const { page, close } = await boardPage();

    // Act
    await tabTo(page, "#add-movies");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-method-advanced");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-route-gist");
    await page.keyboard.press("Enter");
    await tabTo(page, "#gist-input");
    await page.keyboard.press("Control+A");
    await page.keyboard.type("not valid!");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.getElementById("gist-status")?.textContent === "Paste a Gist URL or ID.");
    const invalidStatus = await page.locator("#gist-status").textContent();

    await tabTo(page, "#gist-input");
    await page.keyboard.press("Control+A");
    await page.keyboard.type(id);
    await page.keyboard.press("Enter");
    await page.waitForSelector(`[data-id="${imdbId(1)}"]`);
    const validCards = await page.locator("#movie-grid .menu__card").count();

    await page.locator("#add-movies").evaluate((element) => {
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    await page.waitForSelector("#add-modal:not([hidden])");
    await page.locator("#add-method-advanced").evaluate((element) => {
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    await page.locator("#add-route-gist").evaluate((element) => {
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    });
    await page.locator("#gist-input").focus();
    await page.keyboard.type(id);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelectorAll("#movie-grid .menu__card").length === 1);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#add-modal", { state: "hidden" });
    const addFocus = await active(page);
    await close();

    // Assert
    expect(validCards).toBe(1);
    expect(invalidStatus).toBe("Paste a Gist URL or ID.");
    expect(addFocus).toBe("button#add-movies");
  });

  it("Picklist is D-pad operable: the first gist is focused, arrows walk the list in order, and Enter imports", async () => {
    // Arrange
    movieFixtures(2);
    const id = "0123456789abcdef0123456789abcdef";
    world.users.set("octocat", [
      { id, description: "First list", files: { "a.txt": { filename: "a.txt", type: "text/plain" } } },
      { id: "fedcba9876543210fedcba9876543210", description: "Second list", files: { "b.txt": { filename: "b.txt", type: "text/plain" } } },
    ]);
    world.gists.set(id, textGist(`${imdbLink(1)}\n${imdbLink(2)}`, "a.txt"));
    const { page, close } = await boardPage();

    // Act
    await tabTo(page, "#add-movies");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-method-advanced");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-route-username");
    await page.keyboard.press("Enter");
    await tabTo(page, "#gist-username-input");
    await page.keyboard.type("octocat");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".gist-picklist__item");
    const focusedTitle = () => page.evaluate(() => document.activeElement?.querySelector(".gist-picklist__title")?.textContent ?? null);
    const order = [await focusedTitle()];
    await page.keyboard.press("ArrowDown");
    order.push(await focusedTitle());
    await page.keyboard.press("ArrowUp");
    order.push(await focusedTitle());
    await page.keyboard.press("Enter");
    await page.waitForSelector(`[data-id="${imdbId(2)}"]`);
    const cards = await page.locator("#movie-grid > .menu__card").count();
    await close();

    // Assert
    expect(order).toEqual(["First list", "Second list", "First list"]);
    expect(cards).toBe(2);
  });

  it("Escape closes the username route and restores focus to Add", async () => {
    // Arrange
    world.users.set("octocat", [{ id: "a".repeat(32), description: "List", files: { "a.txt": { filename: "a.txt", type: "text/plain" } } }]);
    const { page, close } = await boardPage();
    await tabTo(page, "#add-movies");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-method-advanced");
    await page.keyboard.press("Enter");
    await tabTo(page, "#add-route-username");
    await page.keyboard.press("Enter");
    await tabTo(page, "#gist-username-input");
    await page.keyboard.type("octocat");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".gist-picklist__item");

    // Act
    await page.keyboard.press("Escape");
    const items = await page.locator(".gist-picklist__item").count();
    const focused = await active(page);
    await close();

    // Assert
    expect([items, focused]).toEqual([0, "button#add-movies"]);
  });

  it("Adjacent controls are focused and Edge-aligned control is focused with complete, non-overlapping geometry", async () => {
    // Arrange
    movieFixtures(3);
    const { page, close } = await boardPage(savedSession(3));

    // Act
    await tabTo(page, "#budget-minus");
    await page.keyboard.press("ArrowRight");
    const adjacent = await page.evaluate(() => {
      const focused = document.activeElement as HTMLElement;
      const neighbor = document.getElementById("budget-minus")!;
      const rect = focused.getBoundingClientRect();
      const neighborRect = neighbor.getBoundingClientRect();
      const style = getComputedStyle(focused);
      const width = Number.parseFloat(style.outlineWidth);
      const offset = Number.parseFloat(style.outlineOffset);
      return {
        focused: focused.id,
        gap: rect.left - neighborRect.right,
        outward: Math.max(0, width + offset),
        insetShadow: style.boxShadow.includes("inset"),
      };
    });

    await tabTo(page, `[data-id="${imdbId(1)}"]`);
    const edge = await page.evaluate((id) => {
      const focused = document.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
      focused.focus();
      const rect = focused.getBoundingClientRect();
      const container = focused.closest<HTMLElement>(".menu")!.getBoundingClientRect();
      const style = getComputedStyle(focused);
      const width = Number.parseFloat(style.outlineWidth);
      const offset = Number.parseFloat(style.outlineOffset);
      const outward = Math.max(0, width + offset);
      return {
        topClearance: rect.top - container.top,
        rightClearance: container.right - rect.right,
        bottomClearance: container.bottom - rect.bottom,
        leftClearance: rect.left - container.left,
        outward,
        insetShadow: style.boxShadow.includes("inset"),
      };
    }, imdbId(1));
    await close();

    // Assert
    expect(adjacent.focused).toBe("budget-plus");
    expect(adjacent.outward).toBe(0);
    expect(adjacent.insetShadow).toBe(true);
    expect(adjacent.gap + 0.001).toBeGreaterThanOrEqual(adjacent.outward);
    expect(edge.outward).toBe(0);
    expect(edge.insetShadow).toBe(true);
    expect(Math.min(edge.topClearance, edge.rightClearance, edge.bottomClearance, edge.leftClearance) + 0.001)
      .toBeGreaterThanOrEqual(edge.outward);
  });

  it("Card focus is visible and Destructive action is focused: every control reachable with Tab shows a visible focus indicator", async () => {
    // Arrange
    movieFixtures(2);
    const { page, close } = await boardPage({
      "shortlistBoard.v1": JSON.stringify([{ id: imdbId(1), title: "A", year: 2000, rating: 7, posterUrl: null, status: "ready", source: "tmdb", tmdbId: 1001, mediaType: "movie" }]),
    });

    // Act
    const stops: Array<{ name: string; outline: string; width: number; inView: boolean }> = [];
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press("Tab");
      // The page scrolls smoothly to the focused control; wait until it has stopped moving.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            let last = -1;
            let still = 0;
            const tick = () => {
              still = scrollY === last ? still + 1 : 0;
              last = scrollY;
              still >= 3 ? resolve() : requestAnimationFrame(tick);
            };
            tick();
          }),
      );
      const leftPage = await page.evaluate(() => document.activeElement === document.body);
      if (leftPage) continue;
      stops.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return {
            name: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}.${el.className}`,
            outline: cs.outlineStyle,
            width: parseFloat(cs.outlineWidth),
            inView: r.bottom > 0 && r.top < innerHeight,
          };
        }),
      );
    }
    await close();

    // Assert
    expect(new Set(stops.map((s) => s.name)).size).toBeGreaterThanOrEqual(10);
    expect(stops.filter((s) => s.outline === "none" || s.width < 2).map((s) => s.name)).toEqual([]);
    expect(stops.filter((s) => !s.inView).map((s) => s.name)).toEqual([]);
  });
});
