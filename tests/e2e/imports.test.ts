import { expect, it } from "vitest";
import { importOwnerGist, journeyPage } from "./support";

it("Owner Gist import with seed movies preserves file order", async () => {
  // Arrange
  const journey = await journeyPage({ firstVisit: true });

  // Act
  await importOwnerGist(journey.page);
  const state = await journey.page.evaluate(() => {
    const summary = document.querySelector("#toast-region");
    return {
      ids: [...document.querySelectorAll<HTMLElement>("#movie-grid > .menu__card")].map((card) => card.dataset.id),
      summary: summary ? summary.textContent || "" : "",
    };
  });
  await journey.close();

  // Assert
  expect(state.ids).toEqual([
    "tt0120915",
    "tt0121765",
    "tt0121766",
    "tt42186253",
    "tt37196475",
    "tt0060196",
    "tt10166622",
  ]);
  expect(state.summary).toContain("Added 4 movies");
  expect(state.summary).toContain("3 invalid");
});

it("Malformed Gist reference is rejected", async () => {
  // Arrange
  const journey = await journeyPage();
  const before = await journey.page.count("#movie-grid > .menu__card");

  // Act
  await journey.page.click("#add-movies");
  await journey.page.click("#add-method-advanced");
  await journey.page.click("#add-route-gist");
  await journey.page.fill(
    "#gist-input",
    "https://gist.github.com/leandjb/f14aba6d67faf726ac12a5936ccd14a30",
  );
  await journey.page.click("#gist-import");
  const after = await journey.page.count("#movie-grid > .menu__card");
  const message = await journey.page.text("#toast-region");
  await journey.close();

  // Assert
  expect(after).toBe(before);
  expect(message).toContain("That doesn't look like a gist URL or ID.");
});

it("GitHub username import uses the recorded picklist", async () => {
  // Arrange
  const journey = await journeyPage();

  // Act
  await journey.page.click("#add-movies");
  await journey.page.click("#add-method-advanced");
  await journey.page.click("#add-route-username");
  await journey.page.fill("#gist-username-input", "leandjb");
  await journey.page.press("#gist-username-input", "Enter");
  const ownerItem = '.gist-picklist__item[data-gist-id="f14aba6d67faf726ac12a5936ccd14a3"]';
  await journey.page.waitFor(ownerItem);
  const picked = await journey.page.text(`${ownerItem} .gist-picklist__title`);
  await journey.page.click(ownerItem);
  await journey.page.waitFor('[data-id="tt37196475"]');
  await journey.page.click("#add-modal .modal__x");
  const count = await journey.page.count("#movie-grid > .menu__card");
  await journey.close();

  // Assert
  expect(picked).toContain("imbd-list");
  expect(count).toBe(4);
});
