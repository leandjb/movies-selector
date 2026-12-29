import { inject } from "vitest";
import { expect, it } from "vitest";
import { createJourneyBrowser } from "./driver";

it("Unrecorded request fails loudly", async () => {
  // Arrange
  const browser = await createJourneyBrowser();
  const page = await browser.open({
    storage: { "shortlistSeed.v1": "prequel-trilogy-v1" },
    replay: [],
  });

  // Act
  await page.goto(inject("e2eSites").keyed);
  await page.evaluate(async () => {
    try {
      await fetch("https://api.github.com/missing-fixture");
    } catch {
      // Arrange the network failure; the replay assertion below proves it is reported.
    }
  });
  await new Promise((resolve) => setTimeout(resolve, 50));
  const finishJourney = () => page.assertNoUnmatchedRequests();
  await page.close();
  await browser.close();

  // Assert
  expect(finishJourney).toThrow("https://api.github.com/missing-fixture");
});
