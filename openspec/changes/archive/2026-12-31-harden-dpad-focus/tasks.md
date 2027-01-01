# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `refine-details-panel` is archived. Verify that `pnpm exec openspec validate harden-dpad-focus --strict` exits zero.

## 2. Close Routes

- [x] 2.1 Add unit tests (Arrange-Act-Assert):
  - in `tests/unit/details-panel-controller.test.ts`: Up from either tab goes to Close; Right from About goes to Close; Left from Watch stays; Down and Left from Close go to the active tab; Enter and Back on Close close the panel and return focus to the origin card;
  - in `tests/unit/command-dialog.test.ts`: the Add and modal routes from design D1.

  Verify that `pnpm test:unit -- details-panel-controller command-dialog` fails.
- [x] 2.2 Implement design D1 in `src/scripts/details-panel-controller.ts`, `src/scripts/board-dialog.ts`, and `src/scripts/modal.ts`. Update the tests that asserted tab wraparound in the same task. Verify that `pnpm test:unit -- details-panel-controller command-dialog` passes.
- [x] 2.3 Add jsdom integration journeys in `tests/integration/spatial-navigation.test.ts` for each surface's Close route and focus return. Verify with `pnpm test:integration -- spatial-navigation`.

## 3. Unobscured Focus

- [x] 3.1 Add `tests/a11y/focus-obscured.test.ts` (Arrange-Act-Assert) implementing the design D2 sweep on the board, Details Watch and About, Add movies, Erase everything, and Show winner at every geometry matrix viewport. Verify that any obscured step fails in `docker compose run --rm browser-test`.
- [x] 3.2 Fix each reported obscured step with container reveal and `scroll-padding` per design D2. Verify that `docker compose run --rm browser-test` passes the sweep.

## 4. Focus Recovery

- [x] 4.1 Add unit tests in a new `tests/unit/focus-recovery.test.ts` (Arrange-Act-Assert) for the design D3 priority order. They SHALL also cover the no-activation guarantee (no click, vote, or erase occurs) and inactivity whenever an element already holds focus. Verify that it fails.
- [x] 4.2 Implement `src/scripts/focus-recovery.ts` and wire it in `src/scripts/board-page.ts`. Add jsdom journeys that remove the focused element on each surface and press an arrow key or Enter. Verify with `pnpm test:unit -- focus-recovery` and `pnpm test:integration -- spatial-navigation`.

## 5. Clear All Confirmation

- [x] 5.1 Add integration tests in `tests/integration/modals.test.ts` (Arrange-Act-Assert) asserting that the dialog opens with initial focus on Cancel, that Cancel, Close, Escape, and Back preserve the board and return focus to Clear all, and that confirming erases and focuses Add movies. Verify that `pnpm test:integration -- modals` fails on the initial-focus case.
- [x] 5.2 Change the initial focus in `openClearDialog()` to Cancel. Verify that `pnpm test:integration -- modals` passes.

## 6. Chromium 79 and References

- [x] 6.1 Add a Chromium 79 journey covering Up to Details Close, Enter to close, and recovery after removal (Arrange-Act-Assert). Verify with `docker compose run --rm e2e-legacy`.
- [x] 6.2 Reconcile `DESIGN.md` (Details focus navigation, the dialog focus rules, and "Remove is immediate; Clear all asks for confirmation") and `.impeccable/design.json` navigation notes together. Verify that `pnpm test:unit -- design-docs interface-reference-contracts` passes.

## 7. Integration Check

- [x] 7.1 Run `pnpm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify that all exit zero.

## Workflow follow-up

- Archive the change, then start `fix-country-selector-full-list`.
