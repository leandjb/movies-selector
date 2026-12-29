import { join } from "node:path";
import { inject } from "vitest";
import { ROOT } from "../support/files";
import { readRecordedResponses, type RecordedResponse } from "../support/e2e-fixtures";
import type { JourneyOpenOptions, JourneyPage } from "./driver";
import { createJourneyBrowser } from "./driver";

export const recordings = readRecordedResponses(join(ROOT, "tests/fixtures/e2e"));
const OWNER_GIST_ID = "f14aba6d67faf726ac12a5936ccd14a3";

export async function journeyPage(
  options: JourneyOpenOptions & { firstVisit?: boolean; replaceReplay?: boolean } = {},
) {
  const { firstVisit = false, replaceReplay = false, ...openOptions } = options;
  const browser = await createJourneyBrowser();
  const page = await browser.open({
    ...openOptions,
    replay: replaceReplay ? openOptions.replay ?? [] : [...recordings, ...(openOptions.replay ?? [])],
    storage: firstVisit
      ? undefined
      : {
          "shortlistSeed.v1": "prequel-trilogy-v1",
          "shortlistBoard.v1": "[]",
          ...(openOptions.storage ?? {}),
        },
  });
  await page.goto(inject("e2eSites").keyed);
  await page.waitFor("#add-movies", "attached");
  return {
    page,
    async close() {
      page.assertNoPageErrors();
      page.assertNoUnmatchedRequests();
      await page.close();
      await browser.close();
    },
  };
}

export function recordingFor(fragment: string): RecordedResponse {
  const recording = recordings.find(({ url }) => url.includes(fragment));
  if (!recording) throw new Error(`No recorded response for ${fragment}`);
  return recording;
}

export function recordingsReplacing(
  replacements: Array<{ original: RecordedResponse; responses: RecordedResponse[] }>,
): RecordedResponse[] {
  const replaced = new Set(replacements.map(({ original }) => original));
  return [
    ...recordings.filter((recording) => !replaced.has(recording)),
    ...replacements.flatMap(({ responses }) => responses),
  ];
}

export async function addBySearch(page: JourneyPage, query = "Heat"): Promise<void> {
  await page.click("#add-movies");
  await page.click("#add-method-search");
  await page.fill("#title-search-input", query);
  await page.press("#title-search-input", "Enter");
  await page.waitFor('.title-search__result[data-media-type="movie"][data-tmdb-id="949"]');
  await page.click('.title-search__result[data-media-type="movie"][data-tmdb-id="949"]');
  await page.waitFor('[data-id="tt0113277"]');
  await page.waitFor('[data-id="tt0113277"] .menu__poster-skeleton', "detached");
}

export async function addByLink(page: JourneyPage, link: string, id: string): Promise<void> {
  await page.click("#add-movies");
  await page.click("#add-method-advanced");
  await page.click("#add-route-link");
  await page.fill("#imdb-input", link);
  await page.press("#imdb-input", "Enter");
  await page.waitFor(`[data-id="${id}"]`);
  await page.waitFor(`[data-id="${id}"] .menu__poster-skeleton`, "detached");
}

export async function importOwnerGist(page: JourneyPage): Promise<void> {
  await page.click("#add-movies");
  await page.click("#add-method-advanced");
  await page.click("#add-route-gist");
  await page.fill("#gist-input", `https://gist.github.com/leandjb/${OWNER_GIST_ID}`);
  await page.click("#gist-import");
  await page.waitFor('[data-id="tt37196475"]');
  await page.click("#add-modal .modal__x");
  await page.waitFor("#add-modal", "hidden");
}

export async function voteFor(page: JourneyPage, id: string, count: number): Promise<void> {
  await page.click(`[data-id="${id}"]`);
  for (let index = 0; index < count; index += 1) await page.click("#rail-vote-inc");
}

export async function remove(page: JourneyPage, id: string): Promise<void> {
  await page.click(`[data-id="${id}"]`);
  await page.click("#rail-remove");
}
