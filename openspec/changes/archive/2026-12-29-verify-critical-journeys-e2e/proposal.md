# Proposal

## Why

The Shortlist is about to be shared with family and friends as a movie-night voting app. The unit, integration, and accessibility levels are extensive, but they prove features one at a time against network doubles, and only in Chromium. No test runs a complete movie night end to end. Nothing runs Firefox, WebKit (Safari on family phones), or the Chromium 79 engine of the owner's LG TV. Nothing confirms that the published site still works against the real TMDB, IMDb (through cors.dev), and GitHub services. A release needs one auditable answer: is every critical journey proven at every level, in every supported engine?

## What Changes

- Define a canonical list of critical journeys and a requirement-to-test matrix that maps each journey to its unit, integration, accessibility, and end-to-end proof. A repository guard fails when a journey lacks a required level or names a missing test. The journeys are:
  - first visit;
  - configuring the voter count (vote budget);
  - voting;
  - revealing the winner;
  - adding by title search;
  - adding by TMDB link;
  - adding by IMDb link;
  - batch import from a Gist URL or ID;
  - import by GitHub username;
  - board capacity;
  - remove and Clear all for the next night;
  - Details and watch availability;
  - failure recovery;
  - persistence and blocked storage;
  - a remote-only TV session;
  - a phone session in landscape.
- Add a new **hermetic end-to-end level**. It drives every journey through the built site in real browsers. Network answers are replayed from fixtures recorded once from the real services, including the owner's Gist `leandjb/f14aba6d67faf726ac12a5936ccd14a3` at revision `9dee70d`. That revision holds two IMDb links, one TMDB TV link, one TMDB movie link, and three invalid lines (`0`, `null`, `https://www.google.com`).
- Run the end-to-end level **cross-browser** in Docker only:
  - Chromium, Firefox, and WebKit from `mcr.microsoft.com/playwright:v1.66.0-noble`;
  - Chromium 79 (the LG webOS TV 6.x floor) from a derived image built `FROM` that same pinned image with a checksum-pinned Chromium 79 build.

  Nothing is installed in the host or WSL.
- Add a **live smoke level**. It runs a reduced set of journeys against the published site `https://leandjb.github.io/movies-selector/` and the real services, in the same four engines. It runs after each deployment and once a day. It only reports, never blocks, and derives its Gist expectations from the Gist's current content at run time.
- Close the gaps found while mapping the matrix, each with failing-first tests:
  - a malformed Gist reference (the 33-character typo of the owner's link) is rejected with a recovery message;
  - the real Gist's invalid lines are counted, not added;
  - blocked `localStorage` (private browsing) still allows a full session-only movie night;
  - a full family night (voter count, votes, reveal, Clear all, next night) is proven as one flow.
- Gate deployment on the hermetic end-to-end level in all four engines, and document the new Compose services, scripts, and CI jobs.

## Capabilities

### New Capabilities
- `e2e-verification`: Owns everything about proving the critical journeys end to end:
  - the critical journey list and its requirement-to-test matrix;
  - the hermetic end-to-end level and its recorded fixtures;
  - the four-engine browser matrix, including Chromium 79;
  - the non-blocking live smoke against the published site.

### Modified Capabilities
- `dev-environment`: Two requirements change.
  - "Browser suites use the pinned Playwright image" now covers Firefox, WebKit, and a derived Chromium 79 image whose base is the pinned image.
  - "Host browser installation is not required" now covers every engine, including Chromium 79.
- `static-deployment`: "Site deploys to GitHub Pages automatically" now requires the hermetic end-to-end level in all four engines before publishing, and defines the post-deploy live smoke as non-blocking.

## Impact

- **Tests:**
  - New `tests/e2e/` (journeys, driver adapter, fixture replay), `tests/e2e-live/`, and `tests/fixtures/e2e/` (recorded, key-free responses).
  - A new guard, `tests/unit/critical-journeys.test.ts`.
  - Gap tests added in `tests/unit/`, `tests/integration/`, and `tests/a11y/`.
- **Tooling:**
  - `compose.yaml`: services `e2e`, `e2e-legacy`, `e2e-live`.
  - A new Dockerfile stage `e2e-legacy` based on the pinned Playwright image.
  - `package.json` scripts: `test:e2e`, `test:e2e:legacy`, `test:e2e:live`, `fixtures:e2e`.
  - Vitest projects `e2e` and `e2e-live`, excluded from `pnpm test`.
  - `puppeteer-core@2.0.0`, the protocol-matched driver for Chromium 79, as a dev dependency. It is a JavaScript library only and downloads no browser.
- **CI:** `.github/workflows/ci.yml` adds blocking `e2e` (matrix: chromium, firefox, webkit) and `e2e-legacy` jobs before `build` and `deploy`. A new `.github/workflows/live-smoke.yml` runs after deployment and on a daily schedule.
- **Documents:** `AGENTS.md` (Commands), `README.md` (Testing, Docker Compose), `PRODUCT.md` (test levels).
- **Dependency:** The Chromium 79 engine column depends on `support-chromium-79-tv-baseline` being applied first. Until then, the legacy job is expected to fail, which is the defect that change fixes.
- **Not covered:** real-device automation on the LG TV or physical phones, load testing, and visual regression snapshots.
