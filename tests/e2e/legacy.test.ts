import { expect, it } from "vitest";
import { createJourneyBrowser, journeyEngine } from "./driver";
import { addBySearch, journeyPage } from "./support";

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

it.runIf(journeyEngine() === "chromium79")(
  "Details Close and lost-focus recovery remain remote operable in Chromium 79",
  async () => {
    // Arrange
    const journey = await journeyPage();
    await addBySearch(journey.page);

    // Act
    await journey.page.remote(13);
    await journey.page.waitFor("#details-panel");
    await journey.page.remote(38);
    const closeFocus = await journey.page.active();
    await journey.page.remote(13);
    await journey.page.waitFor("#details-panel", "hidden");
    const returnedFocus = await journey.page.active();
    await journey.page.remote(13);
    await journey.page.waitFor("#details-panel");
    await journey.page.evaluate(() => {
      const transient = document.createElement("button");
      transient.id = "legacy-focus-transient";
      document.getElementById("details-watch-panel")!.append(transient);
      transient.focus();
      transient.remove();
    });
    await journey.page.remote(40);
    const recoveredFocus = await journey.page.active();
    await journey.close();

    // Assert
    expect(closeFocus).toBe("button#details-close");
    expect(returnedFocus).toBe('li[data-id="tt0113277"]');
    expect(recoveredFocus).toBe("button#details-tab-watch");
  },
);

it.runIf(journeyEngine() === "chromium79")(
  "Zambia is reachable and applied by repeated Up in the country popover",
  async () => {
    // Arrange
    const journey = await journeyPage();
    await addBySearch(journey.page);
    await journey.page.remote(13);
    await journey.page.waitFor("#details-panel");
    await journey.page.waitFor(
      '#watch-streaming a[aria-label="Amazon Prime Video watch provider"]',
    );
    await journey.page.focus("#country-control");
    await journey.page.click("#country-control");
    await journey.page.waitFor("#country-selector");
    const openedOptions = await journey.page.count("#country-list [role='option']");

    // Act
    let upPresses = 0;
    let activeCode = await journey.page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return active ? active.dataset.code || null : null;
    });
    while (activeCode !== "ZM" && upPresses < 139) {
      await journey.page.remote(38);
      upPresses += 1;
      activeCode = await journey.page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        return active ? active.dataset.code || null : null;
      });
    }
    await journey.page.remote(13);
    await journey.page.waitFor("#country-selector", "hidden");
    const state = await journey.page.evaluate(() => {
      const control = document.getElementById("country-control");
      const selector = document.getElementById("country-selector") as HTMLElement | null;
      const active = document.activeElement as HTMLElement | null;
      return {
        control: control ? control.textContent : null,
        stored: localStorage.getItem("watchRegion.v1"),
        hidden: selector ? selector.hidden : null,
        focus: active ? active.id : null,
      };
    });
    await journey.close();

    // Assert
    expect(upPresses).toBeGreaterThan(0);
    expect(upPresses).toBeLessThan(139);
    expect(openedOptions).toBe(139);
    expect(activeCode).toBe("ZM");
    expect(state).toEqual({
      control: "Zambia (ZM)",
      stored: "ZM",
      hidden: true,
      focus: "country-control",
    });
  },
);
