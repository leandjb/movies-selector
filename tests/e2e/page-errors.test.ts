import { inject } from "vitest";
import { expect, it } from "vitest";
import { createJourneyBrowser } from "./driver";

it("A page error fails a journey", async () => {
  // Arrange
  const browser = await createJourneyBrowser();
  const page = await browser.open({
    storage: { "shortlistSeed.v1": "prequel-trilogy-v1" },
    initScript: "setTimeout(() => { throw new Error('injected journey failure'); }, 0);",
  });

  // Act
  await page.goto(inject("e2eSites").keyed);
  await new Promise((resolve) => setTimeout(resolve, 50));
  const errors = page.pageErrors();
  const finishJourney = () => page.assertNoPageErrors();
  await page.close();
  await browser.close();

  // Assert
  expect(errors.join("\n")).toContain("injected journey failure");
  expect(finishJourney).toThrow("injected journey failure");
});
