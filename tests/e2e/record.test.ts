import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { expect, it } from "vitest";
import {
  findFixtureSecrets,
  normalizeRequestUrl,
  readRecordedResponses,
  sanitizeRecording,
  writeFixtureName,
  type RecordedResponse,
} from "../support/e2e-fixtures";
import { ROOT, walk } from "../support/files";

const OWNER_GIST_ID = "f14aba6d67faf726ac12a5936ccd14a3";
const OWNER_GIST_REVISION = "9dee70d";
const fixtureDirectory = join(ROOT, "tests/fixtures/e2e");
const isRecording = process.env.E2E_RECORD === "1";

it.runIf(isRecording)("Owner Gist is recorded at a pinned revision", async () => {
  // Arrange
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(45_000);
  const recorded: RecordedResponse[] = [];
  const pending: Promise<void>[] = [];
  const recordedAt = new Date().toISOString();
  const sourceUrl = process.env.E2E_RECORD_SOURCE_URL ?? "https://leandjb.github.io/movies-selector/";
  page.on("response", (response) => {
    const url = response.url();
    const host = new URL(url).hostname;
    if (!["api.themoviedb.org", "proxy.cors.dev", "api.github.com", "gist.githubusercontent.com", "raw.githubusercontent.com"].includes(host)) {
      return;
    }
    pending.push((async () => {
      const body = await response.text();
      const headers = await response.allHeaders();
      recorded.push(sanitizeRecording({
        method: response.request().method(),
        url,
        status: response.status(),
        headers,
        body,
        sourceUrl,
        recordedAt,
      }));
    })());
  });

  // Act
  await page.goto(sourceUrl);
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(5_000);
  await page.locator("#add-movies").click();
  await page.locator("#add-method-search").click();
  await page.locator("#title-search-input").fill("Heat");
  await page.locator("#title-search-submit").click();
  await page.waitForSelector(".title-search__result", { timeout: 30_000 });
  await page.locator('.title-search__result[data-media-type="movie"][data-tmdb-id="949"]').click();
  await page.waitForSelector('[data-id="tt0113277"]', { timeout: 30_000 });
  await page.waitForTimeout(5_000);
  await page.locator('[data-id="tt0113277"]').click();
  await page.locator("#rail-details").click();
  await page.waitForSelector("#details-panel:not([hidden])", { timeout: 30_000 });
  await page.waitForTimeout(10_000);
  await page.locator("#details-close").click();

  await page.locator("#add-movies").click();
  await page.locator("#add-method-advanced").click();
  await page.locator("#add-route-gist").click();
  await page.locator("#gist-input").fill(`https://gist.github.com/leandjb/${OWNER_GIST_ID}`);
  await page.locator("#gist-import").click();
  await page.waitForTimeout(15_000);
  if (await page.locator("#add-modal:not([hidden])").count()) {
    await page.locator("#add-modal .modal__x").click();
  }

  await page.evaluate(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      await fetch("https://proxy.cors.dev/https://v3.sg.media-imdb.com/suggestion/x/tt0113277.json", {
        signal: controller.signal,
      });
    } catch {
      // The response is still recorded before the transport may reject its CORS response.
    } finally {
      clearTimeout(timeout);
    }
  });
  await page.waitForTimeout(2_000);
  await page.locator("#add-movies").click();
  await page.locator("#add-method-advanced").click();
  await page.locator("#add-route-username").click();
  await page.locator("#gist-username-input").fill("leandjb");
  await page.locator("#gist-username-import").click();
  await page.waitForTimeout(10_000);
  const fallbackUrl = "https://proxy.cors.dev/https://v3.sg.media-imdb.com/suggestion/x/tt0113277.json";
  const fallback = await fetch(fallbackUrl);
  const fallbackBody = await fallback.text();
  recorded.push(sanitizeRecording({
    method: "GET",
    url: fallbackUrl,
    status: fallback.status,
    headers: Object.fromEntries(fallback.headers.entries()),
    body: fallbackBody,
    sourceUrl,
    recordedAt,
  }));
  await Promise.race([
    Promise.allSettled(pending),
    new Promise((resolve) => setTimeout(resolve, 15_000)),
  ]);
  await browser.close();

  const ownerResponses = recorded.filter(({ url }) => normalizeRequestUrl(url).includes(`/gists/${OWNER_GIST_ID}`));
  const owner = ownerResponses
    .map(({ body }) => {
      try {
        return JSON.parse(body) as { history?: Array<{ version?: string }> };
      } catch {
        return null;
      }
    })
    .find((value) => value?.history?.[0]?.version);
  const revision = owner?.history?.[0]?.version ?? "";
  const unique = new Map(
    recorded.map((response) => [`${response.method} ${normalizeRequestUrl(response.url)}`, response]),
  );

  if (existsSync(fixtureDirectory)) {
    for (const path of walk(fixtureDirectory, (name) => name.endsWith(".json"))) unlinkSync(path);
  }
  mkdirSync(fixtureDirectory, { recursive: true });
  for (const response of unique.values()) {
    writeFileSync(join(fixtureDirectory, writeFixtureName(response)), `${JSON.stringify(response, null, 2)}\n`);
  }
  const fixtureFiles = walk(fixtureDirectory, (name) => name.endsWith(".json")).map((path) => ({
    path: path.slice(ROOT.length + 1),
    content: readFileSync(path, "utf8"),
  }));

  // Assert
  expect(revision.startsWith(OWNER_GIST_REVISION)).toBe(true);
  expect(unique.size).toBeGreaterThan(0);
  expect(findFixtureSecrets(fixtureFiles)).toEqual([]);
}, 180_000);

it.runIf(!isRecording)("Hermetic run needs no secret", async () => {
  // Arrange
  const fixtures = readRecordedResponses(fixtureDirectory);

  // Act
  const hasSecret = Boolean(process.env.PUBLIC_TMDB_API_KEY);

  // Assert
  expect(hasSecret).toBe(false);
  expect(fixtures.length).toBeGreaterThan(0);
  expect(findFixtureSecrets(fixtures.map((fixture) => ({ path: fixture.url, content: JSON.stringify(fixture) })))).toEqual([]);
});
