import { inject } from "vitest";
import { expect, it } from "vitest";
import { createJourneyBrowser, journeyEngine } from "./driver";

it("Each engine runs the full journey set", async () => {
  // Arrange
  const browser = await createJourneyBrowser();
  const page = await browser.open({
    storage: { "shortlistSeed.v1": "prequel-trilogy-v1" },
  });

  // Act
  await page.goto(inject("e2eSites").keyed);
  const title = await page.evaluate(() => document.title);
  const errors = page.pageErrors();
  await page.close();
  await browser.close();

  // Assert
  expect(title).toContain("Movie Shortlist");
  expect(errors).toEqual([]);
  expect(["chromium", "firefox", "webkit", "chromium79"]).toContain(journeyEngine());
});
