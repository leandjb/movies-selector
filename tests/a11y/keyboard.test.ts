import type { Page } from "playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { imdbId, imdbLink, textGist, world } from "../support/world";
import { closeBrowser, movieFixtures, openSession, settle, sites, type Session } from "./support";

beforeEach(() => world.reset());
afterAll(closeBrowser);

const active = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el && el !== document.body ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}` : null;
  });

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

describe("keyboard operation", () => {
  it("Keyboard-only voting and reveal: add, vote, reveal, Escape, and focus returns to the reveal control", async () => {
    // Arrange
    movieFixtures(2);
    const { page, close } = await boardPage({ "movieVotes.v1": JSON.stringify({ budget: 2, byId: {} }) });

    // Act
    await tabTo(page, "#imdb-input");
    await page.keyboard.type(imdbLink(1));
    await page.keyboard.press("Enter");
    await page.keyboard.type(imdbLink(2));
    await page.keyboard.press("Enter");
    await page.waitForSelector(`[data-id="${imdbId(2)}"] .menu__title:has-text("Movie number 2")`);
    const added = await page.locator("#movie-grid > .menu__card").count();

    await tabTo(page, `[data-id="${imdbId(1)}"] .vote__btn--inc`);
    await page.keyboard.press("Enter");
    await tabTo(page, `[data-id="${imdbId(2)}"] .vote__btn--inc`);
    await page.keyboard.press("Space");
    const pill = await page.textContent("#votes-pill-label");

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
    expect(pill).toBe("All votes cast");
    expect(insideModal).toBe(true);
    expect(returned).toBe("button#show-winner");
  });

  it("keeps Tab inside an open modal and restores focus to the trigger on Escape", async () => {
    // Arrange
    movieFixtures(2);
    const { page, close } = await boardPage({
      "shortlistBoard.v1": JSON.stringify([{ id: imdbId(1), title: "A", year: 2000, rating: null, posterUrl: null, status: "ready", source: "imdb" }]),
    });

    // Act
    await tabTo(page, "#clear-all");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#clear-modal:not([hidden])");
    const visited = new Set<string | null>();
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press("Tab");
      visited.add(await active(page));
    }
    const stayedInside = await page.evaluate(() => document.getElementById("clear-modal")!.contains(document.activeElement));
    await page.keyboard.press("Escape");
    const returned = await active(page);
    await close();

    // Assert
    expect(stayedInside).toBe(true);
    expect([...visited].sort()).toEqual(["button#clear-confirm", expect.stringContaining("button")].sort());
    expect(returned).toBe("button#clear-all");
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
    await tabTo(page, "#gist-input");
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

  it("Escape clears the picklist and returns focus to the gist field", async () => {
    // Arrange
    world.users.set("octocat", [{ id: "a".repeat(32), description: "List", files: { "a.txt": { filename: "a.txt", type: "text/plain" } } }]);
    const { page, close } = await boardPage();
    await tabTo(page, "#gist-input");
    await page.keyboard.type("octocat");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".gist-picklist__item");

    // Act
    await page.keyboard.press("Escape");
    const items = await page.locator(".gist-picklist__item").count();
    const focused = await active(page);
    await close();

    // Assert
    expect([items, focused]).toEqual([0, "input#gist-input"]);
  });

  it("every control reachable with Tab shows a visible focus indicator", async () => {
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
      if (leftPage) break;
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
    expect(new Set(stops.map((s) => s.name)).size).toBeGreaterThan(15);
    expect(stops.filter((s) => s.outline === "none" || s.width < 2).map((s) => s.name)).toEqual([]);
    expect(stops.filter((s) => !s.inView).map((s) => s.name)).toEqual([]);
  });
});
