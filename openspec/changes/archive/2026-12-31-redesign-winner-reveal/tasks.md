# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `add-portrait-mobile-feed` is archived and green. Verify that `pnpm exec openspec list --json` no longer lists it and that `pnpm exec openspec validate redesign-winner-reveal --strict` exits zero.
- [x] 1.2 Record the result surface's current integration and accessibility selectors in the test-maintenance data before replacement. Verify that `pnpm test:maintenance` resolves the existing winner scenarios and the new change is the only owner of winner presentation changes.

## 2. Result Controller (red, then green)

- [x] 2.1 Add `tests/unit/winner-results-controller.test.ts` with explicit Arrange-Act-Assert comments. It SHALL prove bounded row rendering, unchanged winner ranking, fresh data on every open, reveal-state cleanup, and Up/Down scrolling through injected document/window/modal dependencies. Verify that `pnpm test:unit -- winner-results-controller` fails.
- [x] 2.2 Implement `WinnerResultsController` and connect it to the existing `tallyResults()` output without changing the tally module. Verify that `pnpm test:unit -- winner-results-controller winner` passes.
- [x] 2.3 Refactor the controller and existing winner rendering for one document-operation path, then rerun the focused unit tests and `pnpm test:unit -- aaa-structure` to verify behavior and AAA structure remain green.

## 3. Dialog Structure and Behavior (red, then green)

- [x] 3.1 Add or rewrite integration cases in `tests/integration/modals.test.ts` and `tests/integration/dom-contract.test.ts`, each with Arrange-Act-Assert comments. They SHALL assert the winner label, full poster and identity, vote share and count, complete ranked rows, no pictographic celebration, Close, Enter, Escape, Back, backdrop cancellation, and focus return to Show winner. Verify that `pnpm test:integration -- modals dom-contract` fails on the redesigned structure.
- [x] 3.2 Replace the current compact winner markup in `src/components/WinnerModal.astro` and wire `WinnerResultsController` in `src/scripts/board-page.ts`. Keep tally errors and tie-breaking unchanged. Verify that the focused integration suite passes.
- [x] 3.3 Add a jsdom regression journey in `tests/integration/storage-blocked.test.ts` for a winner reveal without `localStorage`, with Arrange-Act-Assert comments. Verify that the browser-independent session flow passes before responsive styling begins.

## 4. Responsive Surface and Motion (red, then green)

- [x] 4.1 Add accessibility geometry tests in `tests/a11y/` with Arrange-Act-Assert comments for 1280x720, 1920x1080, 2560x1440, 390x844, and 820x1180. They SHALL assert side-by-side wide layout, stacked narrow layout, complete 2:3 poster, every ranked row reachable, fixed header, single scroll body, no horizontal overflow, WCAG AA contrast, and a complete four-edge Close focus ring. Verify that `docker compose run --rm browser-test` fails.
- [x] 4.2 Add accessibility keyboard and motion cases, with Arrange-Act-Assert comments, for Enter, Escape, Back, Up/Down reading, focus return, and `prefers-reduced-motion: reduce`. Verify that the focused browser cases fail before styling and controller movement are complete.
- [x] 4.3 Implement the responsive glass layout in `src/styles/components.css` and remove the old compact celebration and radial artwork. Verify with `docker compose run --rm browser-test` that axe, contrast, geometry, keyboard, D-pad, and reduced-motion cases pass.

## 5. End-to-End Reveal

- [x] 5.1 Extend the family-night end-to-end journey with Arrange-Act-Assert comments to assert the winner poster, title, vote count, percentage, ranked summary, Close cancellation, and returned focus. Verify that the focused journey fails in `docker compose run --rm e2e` before the implementation is complete.
- [x] 5.2 Implement any remaining browser integration, then run `docker compose run --rm e2e` and `docker compose run --rm e2e-legacy`. Verify Chromium, Firefox, WebKit, and Chromium 79 all pass the redesigned reveal journey.
- [x] 5.3 Add a portrait-touch end-to-end assertion with Arrange-Act-Assert comments after `add-portrait-mobile-feed`; verify it through `docker compose run --rm e2e` rather than a host browser command.

## 6. References

- [x] 6.1 Reconcile `PRODUCT.md` and the winner dialog sections of `DESIGN.md` and `.impeccable/design.json` together. Record no detector exception unless a scoped reason is necessary. Verify that `pnpm test:unit -- design-docs interface-reference-contracts impeccable-detect` and `pnpm exec impeccable detect dist` pass.
- [x] 6.2 Update `README.md` only if the supported commands or result-level verification changed. Verify every documented Docker command through the command guard.

## 7. Integration Check

- [x] 7.1 Run `pnpm test:unit -- aaa-structure`, `pnpm test`, `pnpm exec astro check`, `pnpm build`, and `pnpm test:maintenance`. Verify every command exits zero and no active scenario loses coverage.
- [x] 7.2 Run `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify every retained browser engine exits zero.
- [x] 7.3 Run `pnpm exec openspec validate redesign-winner-reveal --strict`. Verify strict validation exits zero.

## Workflow follow-up

- Archive the change, then start `prune-obsolete-tests-and-docker-artifacts`.
