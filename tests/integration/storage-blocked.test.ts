import { describe, expect, it } from "vitest";
import { openBoard } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, prequelFixtures, world } from "../support/msw";

installNetwork();

describe("blocked storage", () => {
  it("Private browsing session", async () => {
    // Arrange
    prequelFixtures();
    world.tmdb.set(imdbId(4), { tmdbId: 1004, mediaType: "movie", title: "Session movie", year: 2026 });
    const errors: Error[] = [];
    const page = await openBoard({
      storageUnavailable: true,
      onJsdomError: (error) => errors.push(error),
    });
    page.paste(imdbLink(4));
    await page.idle();

    // Act
    page.click("budget-minus");
    page.click("budget-minus");
    page.click("budget-minus");
    page.click(page.card(imdbId(4)));
    page.click("rail-vote-inc");
    page.click("show-winner");
    const winner = page.$("winner-hero").textContent;
    const second = await openBoard({
      storageUnavailable: true,
      onJsdomError: (error) => errors.push(error),
    });
    await second.idle();

    // Assert
    expect(winner).toContain("Session movie");
    expect(errors).toEqual([]);
    expect(second.cards()).toHaveLength(0);
    expect(second.$("budget-value").textContent).toBe("4");
    expect(second.$("winner-modal").hidden).toBe(true);
  });
});
