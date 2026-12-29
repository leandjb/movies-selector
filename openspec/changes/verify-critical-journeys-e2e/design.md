# Design

## Context

See `proposal.md` (Why). The design starts from what already exists:

- **Test levels today:**
  - unit (`tests/unit`, Node);
  - integration (`tests/integration`, Astro Container plus JSDOM plus MSW over the shared `tests/support/world.ts` double);
  - accessibility (`tests/a11y`): Vitest drives the `playwright` library against `astro preview` builds made by `tests/a11y/setup.ts` (a keyed build using `FIXTURE_KEY` and a keyless build). Third-party hosts are answered from `world` through `context.route`, and posters are replaced by a flat SVG.
- **Container setup:**
  - `compose.yaml` `browser-test` runs `pnpm test:a11y` in `mcr.microsoft.com/playwright:v1.66.0-noble`, with `node_modules` in a named volume, so no browser touches the host.
  - The `Dockerfile` has `toolchain`, `deps`, `test`, `build`, and `runtime` stages.
  - CI (`.github/workflows/ci.yml`) gates `build` and `deploy` on `lint-workflows`, `unit-integration`, `a11y`, and `compose`.
- **Coverage today:** integration and accessibility already cover most single features. Examples include `import.test.ts` (TMDB, IMDb, Gist, username), `voting.test.ts`, `title-search.test.ts`, `seed.test.ts`, `session-compat.test.ts`, and `keyboard.test.ts`. Gaps found while mapping:
  - no 33-character Gist reference case;
  - no blocked-`localStorage` case;
  - no single full-night flow;
  - no Firefox, WebKit, or Chromium 79 runs;
  - no runs against real services.
- **Owner Gist** `f14aba6d67faf726ac12a5936ccd14a3`, current revision `9dee70d` (2026-12-29). The file `imbd-list.txt` holds:
  - `tt42186253` (IMDb, with a `ref_` query);
  - `themoviedb.org/tv/296244-frisco-king`;
  - `themoviedb.org/movie/429-il-buono-il-brutto-il-cattivo`;
  - `tt10166622` (IMDb);
  - the lines `0`, `null`, and `https://www.google.com`.

  The board counts non-link lines as invalid (`board-page.ts`, `unrecognized`) and adds TMDB titles without an IMDb id to the invalid count as well.
- **Chromium 79:**
  - Snapshot revision `706915`, `Linux_x64/706915/chrome-linux.zip`, is still published at `commondatastorage.googleapis.com/chromium-browser-snapshots`. It is the revision bundled by `puppeteer@2.0.0` and `puppeteer-core@2.0.0`.
  - Playwright 1.66 drives only its own browser builds. Its `connectOverCDP` targets the current DevTools protocol and gives no compatibility promise for Chromium 79.
- **Prerequisite:** `support-chromium-79-tv-baseline` makes the site work on Chromium 79. The legacy engine column is expected to fail until that change is applied.

## Goals / Non-Goals

**Goals:**
- One journey suite, written once, that runs unchanged in four engines and two network modes (hermetic replay and live).
- Everything browser-related runs in containers that derive from the pinned Playwright image. The host needs only Docker.
- Deterministic, secret-free fixtures that come from real service responses, so the hermetic level tests the real data shapes.
- An auditable matrix that answers "is every critical journey proven at every level?" with an automated yes or no.

**Non-Goals:**
- Replacing or moving existing unit, integration, or accessibility tests. The matrix references them; cleanup stays governed by `test-maintenance`.
- Visual snapshots, performance budgets, real devices, or a remote browser grid.
- Live-smoke paths that would require a GitHub token or write to GitHub.

## Decisions

### D1. The runner is Vitest with the `playwright` library, not `@playwright/test`
- **Decision:** Add Vitest projects `e2e` (`tests/e2e/**`) and `e2e-live` (`tests/e2e-live/**`), both excluded from `pnpm test`, as `compose` already is. The engine is chosen by `E2E_ENGINE=chromium|firefox|webkit|chromium79`. Each run reports one engine, so CI and Compose show a separate status per engine.
- **Why:**
  - It reuses `tests/support/build.ts`, `world`, and the AAA and spec-coverage guards, which parse Vitest `it(...)` names.
  - It keeps one runner and one assertion library.
- **Alternatives rejected:** `@playwright/test`, which has built-in browser projects. It would add a second runner, a second config, and test-name conventions the guards do not read, and it cannot drive Chromium 79 anyway.

### D2. A small driver adapter makes journeys engine-agnostic
- **Decision:** `tests/e2e/driver/` defines a `JourneyBrowser` interface that covers only what journeys need:
  - opening a fresh context (viewport, touch, init script, storage blocking);
  - `goto`, `reload`;
  - `click` or `tap` by selector, `fill`, `focus`;
  - standard keys, and `remote(keyCode)`;
  - reading text, attributes, and the active element;
  - `waitFor`;
  - request interception that fulfills or aborts;
  - collecting page errors;
  - reading the user agent.

  It has two implementations:
  - `PlaywrightDriver`, used for `chromium`, `firefox`, and `webkit` from the pinned image;
  - `LegacyChromiumDriver`, which uses `puppeteer-core@2.0.0` (a JavaScript-only dev dependency that downloads no browser) against the Chromium 79 executable at `CHROMIUM79_PATH`, launched headless with `--no-sandbox`.
- **Why:** `puppeteer-core@2.0.0` speaks the exact DevTools protocol of revision `706915`.
- **Alternatives rejected:**
  - Playwright `connectOverCDP` to Chromium 79: unsupported protocol drift and no stability guarantee.
  - Selenium with ChromeDriver 79: an extra server process and image, and a heavier API.
- **Check:** The first legacy test asserts a `Chrome/79.` user agent (spec scenario "Legacy engine is really Chromium 79").

### D3. Remote keys use trusted events where the engine allows them
- **Decision:** In `chromium` and `chromium79`, `remote(keyCode)` sends trusted `Input.dispatchKeyEvent` events over CDP with `windowsVirtualKeyCode` (37-40, 13, 461). This matches what webOS delivers. In Firefox and WebKit it dispatches the same synthetic `KeyboardEvent` with a defined `keyCode` that `tests/a11y/keyboard.test.ts` already uses.
- **Why:** The TV journey in Chromium 79 is the closest automated stand-in for the real remote.

### D4. Fixtures are recorded from the real services, sanitized, and replayed by one matcher
- **Decision:**
  - **Recording:** `pnpm fixtures:e2e` runs in a Compose service `e2e-record` (pinned Playwright image). `PUBLIC_TMDB_API_KEY` is passed explicitly only to that service, as `dev` does. The service builds a keyed site, runs the hermetic journeys in Chromium with pass-through networking, and captures every third-party response.
  - **Sanitizing:** It drops `api_key` and every credential-like query parameter, and every `authorization`, `cookie`, and `set-cookie` header.
  - **Storage:** Responses are stored as one JSON entry each under `tests/fixtures/e2e/`, holding method, normalized URL, status, selected headers, body, source URL, and recording date.
  - **Gist revision check:** The recorder fails unless the Gist API response reports `history[0].version` starting with `9dee70d`. A content change therefore forces a deliberate update of the pinned revision and the spec.
  - **Replay:** The same normalized matcher (host, path, and query sorted with `api_key` ignored) answers requests in both drivers. Poster and backdrop images get the existing flat SVG. Any unmatched third-party request is aborted and recorded, and the journey fails at its end listing those URLs.
- **Why:** The fixtures carry the real shapes of TMDB `find`, details, search, and TV responses, the IMDb suggestion payloads through `proxy.cors.dev`, and the GitHub Gist JSON. Hand-written `world` entries cannot prove that.
- **Alternatives rejected:**
  - Playwright HAR (`routeFromHAR`): it cannot be replayed by the legacy driver, and it stores credentials in URLs unless rewritten.
  - Reusing `world` only: it keeps hand-written shapes.
- **Check:** `tests/unit/no-secrets.test.ts` is extended to scan `tests/fixtures/e2e/`.

### D5. Builds and serving reuse the accessibility harness
- **Decision:** The `e2e` global setup calls `buildSite` for a keyed build (`FIXTURE_KEY`) and a keyless build, and `startPreview` for both, inside the container. The legacy run uses the same setup.
- **Why:** These are the production artifacts that GitHub Pages serves, under `/movies-selector/`.

### D6. Container layout
- **Dockerfile:** A new stage `e2e-legacy` is built `FROM mcr.microsoft.com/playwright:v1.66.0-noble`. It downloads `Linux_x64/706915/chrome-linux.zip` with `ARG CHROMIUM79_SHA256` verified by `sha256sum -c`, unzips it to `/opt/chromium79`, and sets `CHROMIUM79_PATH`.
- **Compose services:** All of them use the `browser-test` pattern: named `node_modules` volume, pnpm bootstrap, `pnpm install --frozen-lockfile`.
  - `e2e` (pinned image): runs `pnpm test:e2e` once per engine for `chromium`, `firefox`, and `webkit`.
  - `e2e-legacy` (derived image): runs `pnpm test:e2e:legacy`.
  - `e2e-live` (pinned image, plus the derived image for its legacy run): runs `pnpm test:e2e:live` against `E2E_BASE_URL`, which defaults to the published URL.
  - `e2e-record` (pinned image): runs `pnpm fixtures:e2e` with the TMDB key from the host environment or the untracked `.env`.
- **Why:** The WSL host never installs Playwright browsers or Chromium. `node_modules` lives in container volumes, as with `browser-test`.

### D7. CI gates on the hermetic level, and live smoke runs in its own workflow
- **`ci.yml`:**
  - `e2e` is a matrix over `chromium`, `firefox`, and `webkit`, with `container: mcr.microsoft.com/playwright:v1.66.0-noble`.
  - `e2e-legacy` runs on a bare runner with `docker compose run --rm e2e-legacy`, with layer caching.
  - Both join the `needs` of `build` and `deploy`.
- **`live-smoke.yml`:**
  - Triggered by `workflow_run` of `CI` (completed, `main`, conclusion success), plus `schedule` (daily) and `workflow_dispatch`.
  - A matrix over the four engines against `https://leandjb.github.io/movies-selector/`.
  - It shares no `needs` with deploy, so a failure only marks this workflow red.
- **Why:** This matches decision C from exploration: a hermetic gate plus a live smoke that only reports.

### D8. Live expectations are derived, not pinned
- **Decision:** The live Gist journey downloads the current Gist file and computes the expected counts with `parseTitleRefs` from `src/lib/links.ts`. Every non-empty line without a reference counts as invalid. Titles that resolve without an IMDb id are read from the summary toast rather than predicted.
- **Request volume:** It counts `api.github.com` requests across the run and asserts at most 20 (the unauthenticated limit is 60 per hour per IP).
- **Fresh state:** Each live journey uses a fresh browser context and never writes to GitHub.

### D9. The critical-journey matrix is data plus a guard
- **Decision:** `tests/critical-journeys.json` lists, for each journey:
  - an id and title;
  - the exercised spec requirements as `capability/Requirement name`;
  - test names per level (`unit`, `integration`, `a11y`, `e2e`);
  - an optional `notApplicable` reason per level.

  `tests/unit/critical-journeys.test.ts` checks that:
  - every journey from the spec is present;
  - every named test exists, by parsing `it("…")` titles under `tests/`;
  - every named requirement exists in `openspec/specs` or in an active change delta;
  - every `e2e` list is non-empty.
- **Initial mapping:** Existing tests are referenced by their current names; new tests are added by tasks.

| Journey | Unit | Integration | Accessibility | E2E (new) |
|---|---|---|---|---|
| First visit | `seed.test.ts` | `seed.test.ts` "Fresh visitor sees three cards…" | `keyboard.test.ts` "The first visit renders…" | first visit |
| Voter count | `votes.test.ts` | `voting.test.ts` "Set the vote budget with the stepper…" | `keyboard.test.ts` "Board shell D-pad reaches budget…" | voter count |
| Voting | `votes.test.ts` | `voting.test.ts` "Allocation is capped by the budget…" | `keyboard.test.ts` "Readiness announces the last vote…" | voting |
| Winner reveal | `winner.test.ts` "Tie is broken by order added" | `modals.test.ts` "Revealing the winner…" | `keyboard.test.ts` "Add opens as a dialog: Keyboard-only voting and reveal…" | family night |
| Title search | `title-search*.test.ts` | `title-search.test.ts` "Search result resolves…" | `keyboard.test.ts` "WebOS remote adds a search result" | title search |
| TMDB link | `links.test.ts` | `import.test.ts` "Valid TMDB link creates a card once resolved…" | new: TMDB link by keyboard | TMDB link |
| IMDb link | `links.test.ts` | `import.test.ts` "Valid link creates a card immediately…" | new: IMDb link by keyboard | IMDb link |
| Gist import | `gist.test.ts` + new 33-hex case | `import.test.ts` "Gist URL imports its links…" + new owner-Gist fixture test | `keyboard.test.ts` "Gist URL or ID route validates…" | owner Gist, malformed Gist |
| Username import | `gists-list.test.ts` | `import.test.ts` "Chosen gist imports through the same pipeline" | `keyboard.test.ts` "Picklist is D-pad operable…" | username import |
| Board capacity | `board.test.ts` | `voting.test.ts` "disables Add movies at nine cards…" | not applicable (covered by integration) | board capacity |
| Remove / Clear all | `board.test.ts` | `seed.test.ts` "Clear all survives reload…" | `keyboard.test.ts` "Clear all confirms before erasing…" | family night |
| Details and watch | `watch-*.test.ts` | `watch-panel.test.ts` | `keyboard.test.ts` "Details tab, scroll, country…" | details |
| Failure recovery | `metadata-resolve.test.ts` | `voting.test.ts` "Failure frees the votes immediately…" | `smoke.test.ts` "Keyless transport failure…" | failure recovery |
| Persistence and blocked storage | `storage.test.ts` | `voting.test.ts` "Votes survive a reload" + new blocked-storage test | not applicable (no visual contract) | private browsing |
| TV remote session | `remote-key.test.ts` | `title-search.test.ts` "WebOS Enter advances" | `keyboard.test.ts` "WebOS remote adds a search result" | TV remote session |
| Phone landscape | `landscape-geometry.test.ts` | not applicable (needs real layout) | `theme.test.ts` mobile states | phone landscape and portrait |

  Exact test names are fixed in the JSON during implementation.

## Risks / Trade-offs

- **[Risk]** `puppeteer-core@2.0.0` fails on Node 24 (old dependencies). → It is isolated behind `LegacyChromiumDriver`, and the first legacy task proves the launch before any journey is written. If that launch fails, compatible transitive versions (for example `ws`) are pinned through pnpm `overrides`. If it still fails, `LegacyChromiumDriver` switches to ChromeDriver 79 in the same derived image; the journeys do not change.
- **[Risk]** The Chromium 79 snapshot needs system libraries missing from the noble image. → The `e2e-legacy` stage installs exactly the missing libraries reported by `ldd /opt/chromium79/chrome`. The stage build fails if `ldd` reports `not found`.
- **[Risk]** The snapshot URL disappears. → The stage pins the SHA-256. The archive can be mirrored as a GitHub release asset of this repository without changing the checksum.
- **[Risk]** The owner edits the Gist again. → Hermetic runs are unaffected because they replay recorded data. The recorder refuses a revision other than the pinned one, and live smoke derives expectations at run time.
- **[Risk]** Firefox or WebKit expose real cross-engine defects (for example `backdrop-filter`, focus handling, or `scroll-snap`). → That is the purpose. Each defect is fixed in its own follow-up OpenSpec change. Until then the engine's job stays red, which blocks deployment by design.
- **[Trade-off]** Four engines plus builds add several minutes to CI. → Engines run as parallel matrix jobs, and builds are cached per job.
- **[Trade-off]** Live smoke can be red because of third-party outages. → It only reports, and each failure names the journey and engine.

## Migration Plan

1. Apply `support-chromium-79-tv-baseline` first, or accept a red `e2e-legacy` job until it lands.
2. Land the matrix and guard, the driver adapter, the containers, and the recorded fixtures, then the journeys, engine by engine.
3. Add the CI gates after the four engines are green locally through Compose, then add `live-smoke.yml`.
4. Rollback: remove the `needs` entries for `e2e` and `e2e-legacy` from `build` and `deploy`. No runtime code, storage key, or URL changes in this change except the gap fixes, which each have their own tests.

## Open Questions

- The exact Chromium 79 archive SHA-256 is computed when the `e2e-legacy` stage is first written. Recording it does not change the approach.
