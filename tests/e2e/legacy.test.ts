import { expect, it } from "vitest";
import { createJourneyBrowser, journeyEngine } from "./driver";

it.runIf(journeyEngine() === "chromium79")("Legacy engine is really Chromium 79", async () => {
  // Arrange
  const browser = await createJourneyBrowser();
  const page = await browser.open();

  // Act
  const userAgent = await page.userAgent();
  await page.close();
  await browser.close();

  // Assert
  expect(userAgent).toContain("Chrome/79.");
});
