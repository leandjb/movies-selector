import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Page } from "playwright";
import { imdbId, world } from "../support/world";
import {
  closeBrowser,
  GEOMETRY_VIEWPORTS,
  movieFixtures,
  openSession,
  savedSession,
  settle,
  sites,
} from "./support";

afterAll(closeBrowser);
beforeEach(() => world.reset());

interface FocusSample {
  identity: string;
  uncovered: boolean;
  obscuredBy: string[];
}

async function sampleFocus(page: Page): Promise<FocusSample> {
  return page.evaluate(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || active === document.body) {
      return { identity: "document.body", uncovered: false, obscuredBy: [] };
    }
    const rect = active.getBoundingClientRect();
    const points = [
      [rect.left + 2, rect.top + 2],
      [rect.right - 2, rect.top + 2],
      [rect.left + 2, rect.bottom - 2],
      [rect.right - 2, rect.bottom - 2],
      [rect.left + rect.width / 2, rect.top + rect.height / 2],
    ];
    const obscuredBy = points.flatMap(([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === active || active.contains(hit) || hit.contains(active)) return [];
      return [`${hit.tagName.toLowerCase()}${hit.id ? `#${hit.id}` : ""}${hit.className ? `.${String(hit.className).split(" ").join(".")}` : ""}`];
    });
    return {
      identity: `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ""}${active.className ? `.${String(active.className).split(" ").join(".")}` : ""}`,
      uncovered: obscuredBy.length === 0,
      obscuredBy,
    };
  });
}

async function checkAfterKey(page: Page, key: string): Promise<FocusSample> {
  await page.keyboard.press(key);
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  return sampleFocus(page);
}

describe("focus is never obscured", () => {
  it("keeps every reachable card-back control unobscured in portrait", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1) });
    await session.page.setViewportSize({ width: 390, height: 844 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.waitForTimeout(320);
    const samples: FocusSample[] = [];
    const identities = new Set<string>();
    for (let step = 0; step < 12; step += 1) {
      const inside = await session.page.evaluate(() =>
        document.getElementById("details-panel")?.contains(document.activeElement));
      if (!inside) break;
      const sample = await sampleFocus(session.page);
      if (!identities.has(sample.identity)) {
        identities.add(sample.identity);
        samples.push(sample);
      }
      if (sample.identity.includes("#details-remove")) break;
      await session.page.keyboard.press("Tab");
    }
    await session.close();

    // Assert
    expect(samples.some((sample) => sample.identity.includes("#details-remove"))).toBe(true);
    expect(samples.filter((sample) => !sample.uncovered)).toEqual([]);
  });

  for (const viewport of GEOMETRY_VIEWPORTS) {
    it(`keeps board, Details, Add, Erase, and Winner focus unobscured at ${viewport.width}x${viewport.height}`, async () => {
      // Arrange
      movieFixtures(4);
      const votes = { [imdbId(1)]: 2, [imdbId(2)]: 2 };
      const session = await openSession({
        storage: savedSession(4, { budget: 4, votes }),
      });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      const samples: FocusSample[] = [];
      const firstCard = session.page.locator(`[data-id="${imdbId(1)}"]`);
      await firstCard.focus();
      samples.push(await sampleFocus(session.page));
      samples.push(await checkAfterKey(session.page, "ArrowRight"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      samples.push(await checkAfterKey(session.page, "ArrowRight"));
      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "Enter"));

      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      for (let step = 0; step < 30; step += 1) {
        samples.push(await checkAfterKey(session.page, "ArrowDown"));
        if (await session.page.locator("#details-panel-source").evaluate((node) =>
          node === document.activeElement)) break;
      }
      samples.push(await checkAfterKey(session.page, "Escape"));
      samples.push(await checkAfterKey(session.page, "ArrowRight"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      for (let step = 0; step < 30; step += 1) {
        samples.push(await checkAfterKey(session.page, "ArrowDown"));
        if (await session.page.locator("#details-panel-source").evaluate((node) =>
          node === document.activeElement)) break;
      }
      samples.push(await checkAfterKey(session.page, "Escape"));
      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "Enter"));

      await session.page.locator("#add-movies").focus();
      samples.push(await checkAfterKey(session.page, "Enter"));
      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "Enter"));

      await session.page.locator("#clear-all").focus();
      samples.push(await checkAfterKey(session.page, "Enter"));
      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      samples.push(await checkAfterKey(session.page, "ArrowUp"));
      samples.push(await checkAfterKey(session.page, "Enter"));

      await session.page.locator("#show-winner").focus();
      samples.push(await checkAfterKey(session.page, "Enter"));
      samples.push(await checkAfterKey(session.page, "ArrowDown"));
      samples.push(await checkAfterKey(session.page, "Enter"));
      await session.close();

      // Assert
      expect(samples.filter((sample) => !sample.uncovered)).toEqual([]);
    });
  }
});
