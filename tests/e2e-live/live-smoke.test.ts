import { expect, it } from "vitest";
import { parseTitleRefs } from "../../src/lib/links";
import { createJourneyBrowser, journeyEngine, type JourneyPage } from "../e2e/driver";
import { FETCH_RECORDER_SOURCE, LiveJourney } from "./attribution";

const OWNER_GIST_ID = "f14aba6d67faf726ac12a5936ccd14a3";
const BASE_URL = process.env.E2E_BASE_URL ?? "https://leandjb.github.io/movies-selector/";
const MAX_GITHUB_REQUESTS_PER_ENGINE = 5;

interface LiveGist {
  content: string;
  invalidLines: number;
  references: number;
}

let githubRequests = 0;
let gistPromise: Promise<LiveGist> | null = null;

async function readBounded(response: Response, limit = 1_000_000): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("GitHub returned an empty response body.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    size += value.byteLength;
    if (size > limit) throw new Error("GitHub response exceeded the live smoke limit.");
    chunks.push(value);
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(joined);
}

async function liveGist(): Promise<LiveGist> {
  if (gistPromise) return gistPromise;
  gistPromise = (async () => {
    githubRequests += 1;
    const response = await fetch(`https://api.github.com/gists/${OWNER_GIST_ID}`, {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "movies-selector-live-smoke",
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`GitHub Gist request failed with ${response.status}.`);
    const body = JSON.parse(await readBounded(response)) as {
      files?: Record<string, { content?: string }>;
    };
    const file = Object.values(body.files ?? {}).find(({ content }) => typeof content === "string");
    if (!file?.content) throw new Error("The owner Gist has no readable file.");
    const lines = file.content.split(/\r?\n/).filter((line) => line.trim().length > 0);
    return {
      content: file.content,
      invalidLines: lines.filter((line) => parseTitleRefs(line).length === 0).length,
      references: lines.reduce((total, line) => total + parseTitleRefs(line).length, 0),
    };
  })();
  return gistPromise;
}

async function waitForText(
  page: JourneyPage,
  selector: string,
  fragment: string,
  timeout = 90_000,
): Promise<string> {
  const started = Date.now();
  for (;;) {
    const text = await page.text(selector);
    if (text.includes(fragment)) return text;
    if (Date.now() - started > timeout) {
      throw new Error(`Timed out waiting for ${selector} to include ${JSON.stringify(fragment)}.`);
    }
    await page.evaluate(
      () => new Promise<void>((resolve) => window.setTimeout(resolve, 250)),
    );
  }
}

async function addBySearch(page: JourneyPage): Promise<void> {
  await page.click("#add-movies");
  await page.click("#add-method-search");
  await page.fill("#title-search-input", "Heat");
  await page.press("#title-search-input", "Enter");
  await page.waitFor('.title-search__result[data-media-type="movie"][data-tmdb-id="949"]');
  await page.click('.title-search__result[data-media-type="movie"][data-tmdb-id="949"]');
  await page.waitFor('[data-id="tt0113277"]');
  await page.waitFor('[data-id="tt0113277"] .menu__poster-skeleton', "detached");
}

async function addByLink(page: JourneyPage, link: string, id: string): Promise<void> {
  await page.click("#add-movies");
  await page.click("#add-method-advanced");
  await page.click("#add-route-link");
  await page.fill("#imdb-input", link);
  await page.press("#imdb-input", "Enter");
  await page.waitFor(`[data-id="${id}"]`);
  await page.waitFor(`[data-id="${id}"] .menu__poster-skeleton`, "detached");
}

function summaryCount(summary: string, expression: RegExp): number {
  const match = expression.exec(summary);
  return match ? Number(match[1]) : 0;
}

it("Live Gist expectations follow current content", async () => {
  // Arrange
  const journey = new LiveJourney("Live Gist expectations", journeyEngine());
  const gist = await journey.run(liveGist);

  // Act
  const parsed = parseTitleRefs(gist.content);
  const invalidLines = gist.content
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .filter((line) => parseTitleRefs(line).length === 0)
    .length;

  // Assert
  expect(parsed.length).toBe(gist.references);
  expect(invalidLines).toBe(gist.invalidLines);
});

it("Core journeys pass live", async () => {
  // Arrange
  const journey = new LiveJourney("Core journeys", journeyEngine());
  const gist = await journey.run(liveGist);
  const browser = await createJourneyBrowser();
  const page = await browser.open();
  await page.addInitScript(FETCH_RECORDER_SOURCE);
  journey.watch(() =>
    page.evaluate(
      () => (window as unknown as { __liveSmokeRequests?: string[] }).__liveSmokeRequests ?? [],
    ),
  );

  // Act
  const { firstVisitTitles, gistSummary, winner } = await journey.run(async () => {
    await page.goto(BASE_URL);
    await page.waitFor("#add-movies");
    await page.evaluate(
      () => new Promise<void>((resolve) => window.setTimeout(resolve, 1_000)),
    );
    page.assertNoPageErrors();
    for (const id of ["tt0120915", "tt0121765", "tt0121766"]) {
      await page.waitFor(`[data-id="${id}"]`);
      await page.waitFor(`[data-id="${id}"] .menu__poster-skeleton`, "detached");
    }
    const firstVisitTitles = await page.text("#movie-grid");
    await addBySearch(page);
    await addByLink(
      page,
      "https://www.themoviedb.org/movie/429-il-buono-il-brutto-il-cattivo",
      "tt0060196",
    );
    await addByLink(
      page,
      "https://www.imdb.com/title/tt42186253/?ref_=live-smoke",
      "tt42186253",
    );
    await page.click("#add-movies");
    await page.click("#add-method-advanced");
    await page.click("#add-route-gist");
    await page.fill("#gist-input", `https://gist.github.com/leandjb/${OWNER_GIST_ID}`);
    await page.click("#gist-import");
    const gistSummary = await waitForText(
      page,
      "#toast-region .toast:last-child .toast__text",
      "Imported",
    );
    await page.click("#add-modal .modal__x");
    await page.waitFor("#add-modal", "hidden");
    await page.click('[data-id="tt0113277"]');
    for (let index = 0; index < 4; index += 1) await page.click("#rail-vote-inc");
    await page.click("#show-winner");
    await page.waitFor("#winner-modal");
    const winner = {
      title: await page.text("#winner-title"),
      votes: await page.text("#winner-votes"),
    };
    const browserGithubRequests = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((entry) => new URL(entry.name).hostname === "api.github.com")
        .length,
    );
    githubRequests += browserGithubRequests;
    page.assertNoPageErrors();
    await page.close();
    await browser.close();
    return { firstVisitTitles, gistSummary, winner };
  });

  // Assert
  await journey.run(() => {
    expect(firstVisitTitles).toContain("Star Wars");
    const added = summaryCount(gistSummary, /Added (\d+)/);
    const duplicates = summaryCount(gistSummary, /(\d+) duplicates?/);
    const invalid = summaryCount(gistSummary, /(\d+) invalid/);
    const skipped = summaryCount(gistSummary, /(\d+) skipped/);
    expect(invalid).toBeGreaterThanOrEqual(gist.invalidLines);
    expect(added + duplicates + invalid + skipped).toBe(gist.references + gist.invalidLines);
    expect(winner).toEqual({ title: "Heat", votes: "4 votes" });
  });
});

it("Request volume stays bounded", async () => {
  // Arrange
  await new LiveJourney("Request volume", journeyEngine()).run(liveGist);
  const enginesInMatrix = 4;

  // Act
  const projectedTotal = githubRequests * enginesInMatrix;

  // Assert
  expect(githubRequests).toBeGreaterThan(0);
  expect(githubRequests).toBeLessThanOrEqual(MAX_GITHUB_REQUESTS_PER_ENGINE);
  expect(projectedTotal).toBeLessThanOrEqual(20);
});
