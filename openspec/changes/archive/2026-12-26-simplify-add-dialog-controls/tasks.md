# Tasks

## 1. Dialog and Route Red Tests

- [x] 1.1 Add failing Arrange-Act-Assert DOM tests proving that Add route screens contain no visible Back controls and that Add, winner, and clear-all surfaces contain one top-right `x` Close control; verify the intended failures.
- [x] 1.2 Replace visible Back-button assertions with failing key-driven Back tests for every Add hierarchy transition, focus return, and async cancellation path; verify the key-driven tests fail before rewiring.
- [x] 1.3 Add failing Dockerized Playwright geometry scenarios for Close inset, size, non-overlap with Search, and four-edge focus visibility at desktop and Mobile landscape; verify the scenarios fail in `mcr.microsoft.com/playwright:v1.66.0-noble`.

## 2. Back Control Removal and Cancellation

- [x] 2.1 Remove `advanced-back`, `title-search-back`, `link-back`, `username-back`, and `gist-back` markup, listeners, styles, and only their obsolete visible-button assertions; verify no Back control is rendered.
- [x] 2.2 Retain `BoardDialogController.back()` and route generations for `Back` events, ensure hidden routes cannot retain focus, and return focus to the opening choice; verify unit and integration Back scenarios pass.
- [x] 2.3 Ensure Escape and the top-right `x` cancel pending title search, Gist discovery, and imports before closing; verify stale results cannot update the board or restore hidden focus.

## 3. Shared Close and Modal Geometry

- [x] 3.1 Replace Add, winner, and clear-all Close copy with visible `x` plus explicit `Close ...` accessible names; verify axe and accessible-name tests pass.
- [x] 3.2 Apply one shared squircle-inspired Close recipe and a reserved header exclusion area across modal surfaces; verify geometry comparisons and Impeccable detection pass.
- [x] 3.3 Verify title Search, route fields, status, and result actions never overlap Close at short Mobile landscape heights; verify Dockerized Playwright geometry tests pass.

## 4. Dockerized Add E2E Matrix

- [x] 4.1 Add title-search browser E2E scenarios for loading, results, no results, failure, duplicate, keyless, Enter add, Back, Escape, and focus return; verify all run in the Playwright container.
- [x] 4.2 Add direct-link browser E2E scenarios for valid, invalid, duplicate, and full-board outcomes; verify all run without pointer input in the Playwright container.
- [x] 4.3 Add username browser E2E scenarios for list, selection, no gists, failure, and stale cancellation; verify the selected Gist adds and focus returns correctly.
- [x] 4.4 Add Gist URL/ID browser E2E scenarios for valid, invalid, failure, duplicate, and board-limit outcomes; verify the summaries and board state match the integration contract.

## 5. Integration Proof

- [x] 5.1 Run `pnpm exec openspec validate simplify-add-dialog-controls --strict`; verify the change passes.
- [x] 5.2 Run `pnpm exec astro check`, focused unit/integration tests, the full Playwright 1.66.0 Docker browser matrix, and Impeccable detection; verify every command exits successfully.
- [x] 5.3 Run the complete unit, integration, and browser accessibility suites; verify no active route or cancellation scenario loses coverage.

## Workflow follow-up

- Archive this change after the shared Close and Add route behavior is complete.
- Start `prune-obsolete-ui-and-tests` only after this change and `refine-details-panel-surface` are complete.
