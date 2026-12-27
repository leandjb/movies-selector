# Tasks

## 1. TMDB title-search boundary

- [x] 1.1 Add failing Vitest unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for TMDB search URL construction, query bounds, movie/TV normalization, malformed rows, and the eight-result cap, then verify the targeted tests fail.
- [x] 1.2 Implement `TmdbTitleSearchService` with the shared limit policy and bounded response reader, then verify the unit tests pass.
- [x] 1.3 Add failing tests for timeout, oversized response, rate-limit retry, keyless behavior, and no duplicate active request, then verify the focused tests fail.
- [x] 1.4 Reuse the common resolver transport and cancellation policy, then verify all title-search service failure tests pass.
- [x] 1.5 Document the title-search request and result model in the relevant README/project documentation, then verify documentation guard tests pass.

## 2. Result identity and board bridge

- [x] 2.1 Add failing unit tests for TMDB-to-IMDb identity resolution, missing IMDb id, duplicate identity, and full-board rejection, then verify the focused tests fail.
- [x] 2.2 Implement `BoardSearchBridge` through the existing external-id and board add pipeline, then verify the bridge tests pass.
- [x] 2.3 Add failing integration tests proving that selection hydrates once, preserves insertion order, and leaves the board unchanged on resolution failure, then verify the tests fail.
- [x] 2.4 Wire resolved results into the board controller and verify focused integration tests pass.

## 3. Search controller and Add dialog

- [x] 3.1 Add failing unit tests for `idle`, `loading`, `results`, `empty`, `error`, `resolving-result`, stale-response, and cancel states, then verify the controller tests fail.
- [x] 3.2 Implement `TitleSearchController` with injected service and cancellation scope, then verify state-transition tests pass.
- [x] 3.3 Add failing Astro integration tests for the Add dialog's Search, Import, and Paste choices, with Search first, then verify the tests fail.
- [x] 3.4 Add the Search screen and result list to the Add dialog, keeping the board unchanged until explicit selection, then verify integration tests pass.
- [x] 3.5 Update Add-flow copy and component recipes in `DESIGN.md` and `.impeccable/design.json`, then verify design guard tests pass.

## 4. Keyboard, D-pad, and accessibility

- [x] 4.1 Add failing integration/a11y tests for arrow ownership in the input, Up/Down result navigation, Enter add, Back return, live status, and focus return, then verify the tests fail.
- [x] 4.2 Implement spatial navigation integration and accessible result rows, then verify the focused keyboard/D-pad suite passes.
- [x] 4.3 Add Playwright states for loading, results, no results, failure, duplicate, and keyless build, then verify `pnpm test:a11y` reports zero WCAG violations.
- [x] 4.4 Add a11y evidence to `DESIGN.md` and the machine-readable recipes without duplicating tokens, then verify detector guards pass.

## 5. Verification

- [x] 5.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 5.2 Run the focused title-search unit and integration selectors and verify all pass.
- [x] 5.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify the new capability passes with no manual step.
- [x] 5.4 Run `pnpm build && pnpm exec impeccable detect dist` and verify the built site is clean.
- [x] 5.5 Run `pnpm exec openspec validate add-title-search --strict` and verify the change validates strictly.

## Workflow follow-up

- Apply this change only after `centralize-ui-foundations` and `redesign-tv-board-ui`.
- Apply `remove-obsolete-tests` only after this and `add-details-watch-panel` are green.
