# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `harden-dpad-focus` is archived. Verify that `pnpm exec openspec validate fix-country-selector-full-list --strict` exits zero.

## 2. Full List Rendering

- [x] 2.1 Replace the "Country list is bounded: renders at most 10 visible rows" test in `tests/unit/details-panel-controller.test.ts` with tests that use the recorded 139-region fixture (Arrange-Act-Assert):
  - every region is rendered, with at most 250 options;
  - Argentina, Zambia, and Zimbabwe options exist;
  - moving the active option does not rebuild the list;
  - Up from Albania wraps to Zimbabwe;
  - letters `a` then `r` reach Argentina;
  - Left and Right leave the active option, focus, and open state unchanged.

  Record the replacement in `tests/maintenance/removals.json` with its superseding test names. Verify that `pnpm test:unit -- details-panel-controller` fails.
- [x] 2.2 Implement design D1 and design D3 in `src/scripts/country-selector-controller.ts`. Remove `MAX_VISIBLE_COUNTRY_ROWS` from `src/lib/limits.ts` and update `tests/unit/limits.test.ts`. Verify that `pnpm test:unit -- details-panel-controller limits` and `pnpm test:maintenance` pass.

## 3. Popover Geometry and Inputs

- [x] 3.1 Add integration tests in `tests/integration/watch-panel.test.ts` (Arrange-Act-Assert) for click and touch selection of Zambia and Argentina, persistence, focus return, and Left and Right leaving Details open. Verify that `pnpm test:integration -- watch-panel` fails.
- [x] 3.2 Implement design D2 in `src/components/WatchAvailability.astro` and `src/styles/layout.css`. Verify that `pnpm test:integration -- watch-panel` passes.
- [x] 3.3 Add accessibility tests at 1280x720, 1920x1080, and 2560x1440 (Arrange-Act-Assert). They SHALL assert that the popover rectangle equals the Watch body rectangle with the header visible, that Colombia is centered on open, that real wheel scrolling to the top and bottom exposes Argentina and Zambia for clicking, and that the active option stays fully visible with a complete focus ring while moving. Verify with `docker compose run --rm browser-test`.
- [x] 3.4 Add a Chromium 79 journey that opens the popover, presses Up until Zambia, and applies it (Arrange-Act-Assert). Verify with `docker compose run --rm e2e-legacy`.

## 4. References

- [x] 4.1 Reconcile `DESIGN.md` (Country and Provider Chips: all regions, visible height, native scroll, no native select, inert lateral keys) and `.impeccable/design.json` together. Verify that `pnpm test:unit -- design-docs interface-reference-contracts` passes.

## 5. Integration Check

- [x] 5.1 Run `pnpm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify that all exit zero.

## Workflow follow-up

- Archive the change, then start `add-portrait-mobile-feed`.
