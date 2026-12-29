# Tasks

## 1. Prerequisite and Reference Contracts

- [x] 1.1 Confirm that `support-chromium-79-tv-baseline` is applied. Verify that `pnpm exec openspec status --change support-chromium-79-tv-baseline` reports all tasks complete, or that the change is archived. Otherwise stop, and record the Chromium 79 column as expected-red in the PR description.
- [x] 1.2 Add AAA guard assertions to `tests/unit/agents-guide.test.ts` and `tests/unit/interface-reference-contracts.test.ts`:
  - `AGENTS.md` Commands and `README.md` list `docker compose run --rm e2e`, `e2e-legacy`, `e2e-live`, and `e2e-record`;
  - `PRODUCT.md` names the end-to-end and live smoke levels.

  Run `pnpm test:unit -- agents-guide.test.ts interface-reference-contracts.test.ts` and observe the failure.
- [x] 1.3 Update `AGENTS.md` (Commands), `README.md` (Testing, Docker Compose, Test map), and `PRODUCT.md` (Stack test levels). Verify that `pnpm test:unit -- agents-guide.test.ts interface-reference-contracts.test.ts design-docs.test.ts` passes.

## 2. Critical-Journey Matrix and Guard

- [x] 2.1 Write `tests/unit/critical-journeys.test.ts` with AAA tests "Matrix lists every critical journey", "A named test is missing", and "A level is skipped without a reason", backed by fixture matrices under `tests/fixtures/critical-journeys/`. Run `pnpm test:unit -- critical-journeys.test.ts` and observe the failure.
- [x] 2.2 Create `tests/critical-journeys.json` with the 16 journeys, their spec requirements, and the existing unit, integration, and accessibility test names from the design table. Leave `e2e` lists empty for now. Verify that the guard passes every check except "End-to-end coverage is complete" (the end-to-end lists are still empty).

## 3. Gap Tests at Existing Levels

- [x] 3.1 Add a unit test in `tests/unit/gist.test.ts` showing that `parseGistRef` rejects the 33-hex URL `https://gist.github.com/leandjb/f14aba6d67faf726ac12a5936ccd14a30`. Add the integration test "Malformed Gist reference is rejected" in `tests/integration/import.test.ts`: no GitHub request, board unchanged, message "That doesn't look like a gist URL or ID.". Verify that `pnpm test:unit -- gist.test.ts` and `pnpm test:integration -- import.test.ts` pass, and fix the source first if either fails.
- [x] 3.2 Add an integration test in `tests/integration/import.test.ts` for the owner Gist content at revision `9dee70d`, using `world`: two IMDb links, one TMDB TV link, one TMDB movie link, `0`, `null`, and `https://www.google.com`. It imports onto the three-seed board and asserts file-order cards and the invalid count. Verify that `pnpm test:integration -- import.test.ts` passes.
- [x] 3.3 Add the integration test "Private browsing session" in a new `tests/integration/storage-blocked.test.ts`. A JSDOM window's `localStorage` getter throws, and the test adds movies, sets the budget, votes, and reveals with no uncaught error. Run it, observe any failure, fix `src/` until it passes, and verify that `pnpm test:integration` passes.
- [x] 3.4 Add accessibility tests for adding by TMDB link and by IMDb link with keyboard only, including focus return and visible focus, in `tests/a11y/keyboard.test.ts`. Verify with `docker compose run --rm browser-test`.
- [x] 3.5 Fill the new unit, integration, and accessibility test names into `tests/critical-journeys.json`. Verify that `pnpm test:unit -- critical-journeys.test.ts` reports only the empty end-to-end lists.

## 4. Container Images and Services

- [x] 4.1 Add a repository guard in `tests/unit/ci-workflow.test.ts` for the scenarios "Legacy engine image derives from the pinned image" and "Cross-browser engines come from the image". It checks that the `Dockerfile` stage `e2e-legacy` is `FROM mcr.microsoft.com/playwright:v1.66.0-noble`, pins revision `706915` with a SHA-256 check, and that no Compose service runs `playwright install`. Observe the failure.
- [x] 4.2 Add the `e2e-legacy` Dockerfile stage with the Chromium 79 archive download, `sha256sum -c`, unzip to `/opt/chromium79`, the missing libraries found with `ldd`, and `CHROMIUM79_PATH`. Verify that `docker compose build e2e-legacy` succeeds and `docker compose run --rm e2e-legacy /opt/chromium79/chrome --headless --no-sandbox --version` prints a `79.0.3945` version.
- [x] 4.3 Add the Compose services `e2e`, `e2e-legacy`, `e2e-live`, and `e2e-record`, following the `browser-test` volume and bootstrap pattern. Only `e2e-record` receives `PUBLIC_TMDB_API_KEY`. Extend `tests/unit/compose-credentials.test.ts` so that no other service receives the key. Verify that `pnpm test:unit -- ci-workflow.test.ts compose-credentials.test.ts` passes.
- [x] 4.4 Add the Vitest projects `e2e` and `e2e-live` (excluded from `pnpm test`) and the `package.json` scripts `test:e2e`, `test:e2e:legacy`, `test:e2e:live`, and `fixtures:e2e`. Add `puppeteer-core@2.0.0` as a pinned dev dependency with `pnpm add -D`. Verify that `pnpm install --frozen-lockfile` and `pnpm exec astro check` pass, and that `pnpm test` still runs only unit, integration, and accessibility.

## 5. Driver Adapter

- [x] 5.1 Implement `JourneyBrowser` and `PlaywrightDriver` in `tests/e2e/driver/`, with the e2e global setup that builds and serves keyed and keyless sites. Add AAA test "Each engine runs the full journey set" with a smoke journey (open board, page title). Verify that `docker compose run --rm e2e` passes in `chromium`, `firefox`, and `webkit`.
- [x] 5.2 Implement `LegacyChromiumDriver` with `puppeteer-core@2.0.0` and `CHROMIUM79_PATH`. Add the AAA test "Legacy engine is really Chromium 79", which asserts a `Chrome/79.` user agent. Verify with `docker compose run --rm e2e-legacy`. If the launch fails on Node 24, apply the overrides or ChromeDriver fallback from design D2 before continuing.
- [x] 5.3 Implement `remote(keyCode)` (trusted CDP events in Chromium engines, synthetic `keyCode` events in Firefox and WebKit) and page-error collection. Add "A page error fails a journey" using an injected throwing script. Verify in all four engines through Compose.

## 6. Recorded Fixtures and Replay

- [x] 6.1 Extend `tests/unit/no-secrets.test.ts` with "Fixtures are key-free" over `tests/fixtures/e2e/`, plus sanitizer unit tests with known-bad samples (`api_key`, `authorization`, `cookie`). Observe the failure for the missing sanitizer.
- [x] 6.2 Implement the sanitizer, the normalized URL matcher, and the replay layer in both drivers. Unmatched third-party URLs are aborted and reported. Add "Unrecorded request fails loudly". Verify in all four engines through Compose.
- [x] 6.3 Implement `pnpm fixtures:e2e` (recording through `e2e-record`, with the Gist revision check against `9dee70d`), record the fixtures, and commit them. Verify that `pnpm test:unit -- no-secrets.test.ts` passes, and that "Owner Gist is recorded at a pinned revision" and "Hermetic run needs no secret" pass in `docker compose run --rm e2e`.

## 7. Hermetic Journeys

- [x] 7.1 Write end-to-end journeys for first visit, voter count, voting, and winner reveal, including "A complete night ends with a winner". Verify in all four engines through `docker compose run --rm e2e` and `docker compose run --rm e2e-legacy`.
- [x] 7.2 Write end-to-end journeys for title search, TMDB link (movie and TV), and IMDb link (with `ref_` query and locale). Verify in all four engines through Compose.
- [x] 7.3 Write end-to-end journeys for "Owner Gist import with seed movies", "Malformed Gist reference is rejected", and GitHub username import from the recorded `leandjb` Gist list. Verify in all four engines through Compose.
- [x] 7.4 Write end-to-end journeys for board capacity, remove, "The next night starts clean", Details and watch availability, and failure recovery (TMDB failure falling back to IMDb, total failure freeing votes, retry). Verify in all four engines through Compose.
- [x] 7.5 Write end-to-end journeys for "Private browsing session", "Phone in landscape", and "Phone in portrait" (WebKit and Chromium touch contexts), and for "Remote-only TV session in Chromium 79" (run in every engine, required in `chromium79`). Verify in all four engines through Compose.
- [x] 7.6 Fill every end-to-end test name into `tests/critical-journeys.json`. Verify that `pnpm test:unit -- critical-journeys.test.ts` passes, including "End-to-end coverage is complete".

## 8. Live Smoke

- [ ] 8.1 Write `tests/e2e-live/` journeys for "Core journeys pass live":
  - first visit with real seed metadata;
  - one title search;
  - one TMDB link;
  - one IMDb link;
  - the owner Gist, using "Live Gist expectations follow current content";
  - vote and reveal.

  Include a GitHub request counter for "Request volume stays bounded". Verify that `docker compose run --rm e2e-live` passes against the published URL in all four engines.
- [x] 8.2 Add `.github/workflows/live-smoke.yml`:
  - triggers: `workflow_run` on CI success for `main`, a daily `schedule`, and `workflow_dispatch`;
  - a matrix over the four engines;
  - no link to deploy jobs.

  Add `ci-workflow.test.ts` assertions for "Post-deploy smoke runs" and "Live smoke failure only reports" (no `needs` or deploy dependency). Verify that `pnpm test:unit -- ci-workflow.test.ts` passes and that `actionlint` passes through the `lint-workflows` image command.

## 9. CI Gate and Final Proof

- [x] 9.1 Add `ci-workflow.test.ts` assertions for "An engine failure blocks deployment":
  - the `e2e` matrix covers `chromium`, `firefox`, and `webkit` in the pinned image;
  - `e2e-legacy` uses the derived stage;
  - both are in the `needs` of `build` and `deploy`.

  Observe the failure, update `.github/workflows/ci.yml`, and verify that `pnpm test:unit -- ci-workflow.test.ts` passes.
- [x] 9.2 Run the full proof and verify that all of it passes:
  - `pnpm exec astro check`;
  - `pnpm test:unit` (including AAA structure, spec coverage, critical journeys, and no-secrets);
  - `pnpm test:integration`;
  - `docker compose run --rm browser-test`;
  - `docker compose run --rm e2e` for each of `chromium`, `firefox`, and `webkit`;
  - `docker compose run --rm e2e-legacy`;
  - `pnpm exec impeccable detect dist`.
- [x] 9.3 Run `pnpm exec openspec validate verify-critical-journeys-e2e --strict` and verify that it passes.

## Workflow follow-up

- Archive the change after review, so that `e2e-verification` becomes a main spec and the `dev-environment` and `static-deployment` deltas merge.
- After the first deployment with the new gates, check the first `live-smoke.yml` run in GitHub Actions. This is informational and not a completion criterion.
- Any cross-engine defect found by the Firefox, WebKit, or Chromium 79 journeys gets its own follow-up OpenSpec change. The engine's job stays red until that change is applied.
