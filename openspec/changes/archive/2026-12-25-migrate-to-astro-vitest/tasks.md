# Tasks

Every task that changes behavior MUST start by writing the failing test named in the task, running it, and observing the failure (red) before implementing (green). Every test MUST follow Arrange-Act-Assert with phase comments. Every test title for a spec scenario MUST contain the scenario's exact name.

## 1. Toolchain beside Jest

- [x] 1.1 Add pinned dev dependencies (`astro`, `typescript`, `@astrojs/check`, `vitest`, `@vitest/coverage-v8`, `jsdom`, `msw`, `playwright`, `@axe-core/playwright`, `@fontsource/sora`, `@fontsource/archivo`) and verify `pnpm install --frozen-lockfile` succeeds after the lockfile update
- [x] 1.2 Add `tsconfig.json` (extends Astro strict), `astro.config.mjs` per design D1, and `src/env.d.ts` typing `PUBLIC_TMDB_API_KEY`; verify `pnpm exec astro check` exits 0
- [x] 1.3 Add `vitest.config.ts` with the `unit`, `integration`, `a11y`, and opt-in `compose` projects per design D7, plus the scripts `test:unit`, `test:integration`, `test:a11y`, and `test:vitest` (Jest still owns `test` until group 8); verify `pnpm test:unit --passWithNoTests` exits 0 and `pnpm test` (Jest) still passes
- [x] 1.4 Write `tests/unit/aaa-structure.test.ts` (fails when any `*.test.ts` test body lacks ordered `// Act` and `// Assert` comments, with `// Arrange` optional only when empty) together with a deliberately malformed fixture under `tests/fixtures/aaa/`; verify it passes on well-formed files and fails on the fixture
- [x] 1.5 Write `tests/unit/spec-coverage.test.ts`: collect every `#### Scenario:` name from `openspec/specs/**/spec.md` and from active change deltas (using delta text for MODIFIED requirements and excluding REMOVED ones), and fail listing each scenario with no Vitest test title containing its name; verify it fails now and lists the uncovered scenarios

## 2. Pure domain modules (unit level)

- [x] 2.1 Write `tests/unit/links.test.ts` (canonical, locale-prefixed, `?ref_` links, 7-10 digit ids, bare ids rejected, non-IMDb domains rejected) and verify red; implement `src/lib/links.ts` and verify green
- [x] 2.2 Commit verbatim legacy payloads under `tests/fixtures/legacy-storage/` (board with ready/loading/error entries, votes `{ budget, byId }`, gist user, malformed variants); write `tests/unit/storage.test.ts` covering tolerant parsing, malformed-entry drop, invalid-budget default, and unknown-field tolerance; verify red, then implement `src/lib/storage.ts` per design D5 and verify green
- [x] 2.3 Write `tests/unit/board.test.ts` (add from text, duplicates across locale variants, 9-card cap with skipped count, remove, clear, insertion order, hydrate/fail transitions, enrichment merge keeps status) and verify red; implement `src/lib/board.ts` and verify green
- [x] 2.4 Write `tests/unit/votes.test.ts` (budget clamp 1-99, allocation cap, trim on budget decrease, prune orphans, strip votes of failed movies, enrichment failure keeps votes) and verify red; implement `src/lib/votes.ts` and verify green
- [x] 2.5 Write `tests/unit/winner.test.ts` (tally over ready movies only, tie broken by insertion order, missing-votes and no-loaded-movie outcomes, percentages over tallied movies) and verify red; implement `src/lib/winner.ts` and verify green
- [x] 2.6 Write `tests/unit/queue.test.ts` with fake timers (concurrency bound, pacing gap and jitter, in-flight dedup, session cache, failures not cached, cancel) and verify red; implement `src/lib/queue.ts` and verify green
- [x] 2.7 Write `tests/unit/metadata-tmdb.test.ts` (find movie hit, TV hit, empty result is a failure, score rounding to one decimal, zero-vote score absent, poster/backdrop URL building, `api_key` query param, details mapping of genres/runtime/cast top 10/YouTube trailer) and verify red; implement `src/lib/metadata/tmdb.ts` and verify green
- [x] 2.8 Write `tests/unit/metadata-imdb.test.ts` (suggestion normalization, no usable fields is a failure, no score emitted) and verify red; implement `src/lib/metadata/imdb.ts` and verify green
- [x] 2.9 Write `tests/unit/metadata-resolve.test.ts` with an injected fetch and fake timers (TMDB first, IMDb only after TMDB failure, keyless config skips TMDB, 429 honors `Retry-After` capped at 15s, backoff without the header, non-429 errors do not retry, 10s timeout, never more than 4 requests per movie, no proxy host ever requested) and verify red; implement `src/lib/metadata/resolve.ts` and `src/lib/config.ts` and verify green
- [x] 2.10 Write `tests/unit/gist.test.ts` and `tests/unit/gists-list.test.ts` (ref parsing, truncated-file raw fallback, error codes, username listing filtered to text files) and verify red; port `src/lib/gist.ts` and `src/lib/gists-list.ts` and verify green
- [x] 2.11 Write `tests/unit/topbar.test.ts` and `tests/unit/toast.test.ts` (count chip, missing-votes and ready states, toast queue limit of three, auto-dismiss) and verify red; port the models to `src/lib/` and verify green
- [x] 2.12 Run `pnpm test:unit --coverage` and verify `src/lib/**` meets the 90% line and branch thresholds

## 3. Design tokens and theme

- [x] 3.1 Write `tests/unit/tokens-contrast.test.ts` that parses `src/styles/tokens.css` custom properties and asserts every text token ≥ 4.5:1 and accent/ink ≥ 4.5:1 when composited through the minimum pane tint over the top and bottom gradient stops, plus the opaque fallback; verify red
- [x] 3.2 Create `src/styles/tokens.css`, `glass.css`, `layout.css`, and `components.css` per design D6 (fixed gradient layer, liquid-glass pane, symmetric borders and radii, equal-column grid 3/2/1 at 1020px/640px, equal-column hero, flex control rows, `@supports not (backdrop-filter)` and `prefers-reduced-transparency` opaque fallback, `prefers-reduced-motion` animation removal, self-hosted fonts); verify 3.1 is green
- [x] 3.3 Regenerate `DESIGN.md` (new north star, colors, radii, components, rules) and `.impeccable/design.json` from the shipped tokens; verify a unit test `tests/unit/design-docs.test.ts` asserting that every color token in `tokens.css` appears with the same value in `DESIGN.md` frontmatter and `design.json` passes

## 4. Board page (integration level)

- [x] 4.1 Create `tests/support/render.ts` (Astro Container API → jsdom document, controller mount, localStorage seeding) and `tests/support/msw.ts` (TMDB find/details, IMDb suggestion, GitHub gists handlers with per-test overrides); verify a smoke test rendering `BaseLayout` passes
- [x] 4.2 Write `tests/integration/dom-contract.test.ts` asserting every required id from design D2 and the attribution notice on the board page; verify red, then build `BaseLayout`, `Navbar`, `Hero`, `BudgetControl`, `AddLinkForm`, `GistImport`, `Board`, `ToastRegion`, `Attribution`, and `src/pages/index.astro`, and verify green
- [x] 4.3 Write `tests/integration/hydration.test.ts` covering the `metadata-fetch` and card-hydration scenarios (TMDB card with score and TMDB link, TV card, IMDb fallback without score, both fail with placeholders, keyless build, loading placeholder, poster fallback, badge row links and `rel`, details link same tab); verify red, then implement `MovieCard` and the hydration wiring in `src/scripts/board-page.ts`, and verify green
- [x] 4.4 Write `tests/integration/import.test.ts` covering paste add/invalid/duplicate/locale/full-board, gist URL/ID import, username picklist with keyboard selection, remembered username, import summary toasts, and error toasts; verify red, then wire the forms and picklist, and verify green
- [x] 4.5 Write `tests/integration/voting.test.ts` covering budget stepper and progress, allocation cap, trim on decrease, disabled controls while loading or failed, failure frees votes, missing-votes pill, stable order, remove frees votes, and last removal empty state; verify red, then wire the voting UI, and verify green
- [x] 4.6 Write `tests/integration/modals.test.ts` covering winner reveal (blocked while missing, no-loaded message, tie-break, results rows, close via button/Escape/backdrop, focus return, recalculation) and clear-all (confirm, cancel, Escape, backdrop, focus trap, disabled when empty); verify red, then build `WinnerModal` and `ClearModal`, and verify green
- [x] 4.7 Write `tests/integration/session-compat.test.ts` seeding the legacy fixtures from 2.2 (board restored in order with status, votes and budget restored with the pill correct on first paint, legacy movie enriched in the background without reordering, failed enrichment keeps votes, votes on failed movies discarded before first paint, gist username prefilled); verify red, then implement restore and enrichment in `board-page.ts`, and verify green

## 5. Details page

- [x] 5.1 Write `tests/integration/details-page.test.ts` covering valid id, malformed/missing id with no request, TMDB section fields and omissions, trailer link `rel`, TMDB unavailable message, IMDb section and failure with a working link, on-board state, add to board, full-board disabled state, back link, and both sources failing without fabrication; verify red
- [x] 5.2 Build `DetailsTmdb`, `DetailsImdb`, `src/pages/movie/index.astro`, and `src/scripts/details-page.ts` per design D11, reusing `board.ts` and `resolve.ts`; verify 5.1 is green

## 6. Accessibility and visual verification (a11y level)

- [x] 6.1 Create `tests/a11y/setup.ts` (globalSetup: `astro build` with no key and a fixture key, `astro preview` on a free port, teardown) and `tests/a11y/support.ts` (Playwright Chromium, `page.route` fixtures for TMDB/IMDb/image hosts, legacy-storage seeding, a state matrix helper); verify a smoke test loading `/movies-selector/` passes
- [x] 6.2 Write `tests/a11y/axe.test.ts`: the full state matrix from the `accessibility` spec at 1280×800 and 390×844 asserts zero violations for tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`; verify red until the matrix states exist, then fix every violation and verify green
- [x] 6.3 Write `tests/a11y/contrast.test.ts` implementing pixel-sampled contrast for every axe `incomplete` color-contrast node (design D7) and the 3:1 check for focus indicators and control boundaries; include a negative-control page with a deliberately low-contrast pane and assert the check fails it; verify green on the real pages
- [x] 6.4 Write `tests/a11y/theme.test.ts` covering the `visual-theme` scenarios (gradient luminance and hue sampled top vs bottom at both viewports, gradient after scrolling to the end, blur ≥ 16px, no nested glass, equal border widths and radii across all cards, 3/2/1 columns at 1280/800/400px with equal widths and gaps, opaque fallback with backdrop-filter disabled, reduced transparency, reduced motion without running animations); verify red where unmet, then fix the styles and verify green
- [x] 6.5 Write `tests/a11y/keyboard.test.ts` (keyboard-only add, vote, reveal, Escape, focus return, picklist D-pad order, visible focus); verify green
- [x] 6.6 Run `pnpm exec impeccable detect dist` against the built site, fix real findings, register only documented false positives in `.impeccable/config.json`, and verify a unit test `tests/unit/impeccable-detect.test.ts` that runs the detector on `dist` and expects zero unexplained findings passes

## 7. Deployment guards

- [x] 7.1 Write `tests/unit/base-path.test.ts` (build once, scan `dist/**/*.html` for root-absolute internal `href`/`src`, assert `dist/movie/index.html` exists) and verify red, then fix any offending links and verify green
- [x] 7.2 Add `.env.example` with `PUBLIC_TMDB_API_KEY=`; write `tests/unit/no-secrets.test.ts` scanning `git ls-files` content for assignments of `PUBLIC_TMDB_API_KEY`/`TMDB_API_KEY` with non-empty values and for tracked `.env` files; verify it passes and fails on a temporary fixture

## 8. Remove the legacy app and Jest

- [x] 8.1 Port `tests/unit/agents-guide.test.js` to `tests/unit/agents-guide.test.ts` and `tests/compose/compose.smoke.test.js` to `tests/compose/compose.smoke.test.ts` under Vitest with unchanged assertions (smoke updates per design D9); verify `pnpm test:unit` and `pnpm test:compose` pass
- [x] 8.2 Delete `index.html`, `styles.css`, `favicon.svg` (moved to `public/`), `src/*.js`, every `tests/**/*.test.js`, and `tests/helpers/`; remove Jest, `jest-environment-jsdom`, and the `jest` block from `package.json`; point `test` at `vitest run --project unit --project integration --project a11y`; verify `git ls-files '*.test.js'` is empty and `pnpm test` passes
- [x] 8.3 Verify `tests/unit/spec-coverage.test.ts` from 1.5 is now green (every non-removed scenario is covered by a test title) and `tests/unit/aaa-structure.test.ts` is green across the whole suite

## 9. Compose, CI, and deployment

- [x] 9.1 Retarget `Dockerfile` and `compose.yaml` per design D9 (Astro dev server on 4321, Chromium in the test stage, keyless `pnpm build` site stage, `dist` served under `/movies-selector/`); verify `pnpm test:compose` passes
- [x] 9.2 Replace `.github/workflows/tests.yml` with `.github/workflows/ci.yml` per design D10 (unit+integration, a11y in the Playwright container, compose, then build and deploy to Pages on `main` only, `needs` gating deploy on every test job, `TMDB_API_KEY` secret mapped to `PUBLIC_TMDB_API_KEY`); verify actionlint reports no errors and a unit test `tests/unit/ci-workflow.test.ts` asserts that the deploy job needs every test job and runs only on `main`

## 10. Documentation

- [x] 10.1 Update `PRODUCT.md` (stack, data sources TMDB→IMDb, details page, hosting) and `README.md` (quick start, `.env` setup, scripts per level, Compose, deployment, test map, architecture diagrams with TMDB/IMDb flow); verify every command in the README quick start exits 0 when run from a clean checkout in the `test` service
- [x] 10.2 Update `AGENTS.md` (Project stack, Reference Files for `src/lib`, `src/components`, `tests/{unit,integration,a11y}`, Commands); verify `pnpm test:unit` (including the agents-guide guard) passes

## 11. Integration

- [x] 11.1 Run `pnpm exec astro check`, `pnpm test`, `pnpm test:compose`, and `pnpm build` with and without `PUBLIC_TMDB_API_KEY`, and verify every command exits 0
- [x] 11.2 Run `pnpm exec openspec validate migrate-to-astro-vitest --strict` and verify the change is valid

## Workflow follow-up

- Archive `add-agents-guide` and `add-docker-compose-environment` before archiving this change, so the `dev-environment` and `agent-guidelines` main specs exist.
- The owner prerequisites in design.md (public repository, Pages source "GitHub Actions", `TMDB_API_KEY` secret) are one-time settings required before the first deployment.
