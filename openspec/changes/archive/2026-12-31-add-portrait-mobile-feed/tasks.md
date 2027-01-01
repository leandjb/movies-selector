# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `fix-country-selector-full-list` is archived. Verify that `pnpm exec openspec validate add-portrait-mobile-feed --strict` exits zero.

## 2. Layout Mode

- [x] 2.1 Add unit tests in a new `tests/unit/layout-mode.test.ts` (Arrange-Act-Assert). They SHALL check the design D1 mapping at 390x844, 820x1180, 1080x1920, 844x390, 932x430, 1280x720, and 1920x1080, and the state preservation of design D4. Verify that it fails.
- [x] 2.2 Implement `LayoutModeController` and `data-layout`. Delete every `max-width: 900px` and `max-width: 640px` board rule and the 16:7 crop. Rename the rotate copy to "Turn your phone upright to use the board." with a geometric upright shape. Verify that `pnpm test:unit -- layout-mode` passes and that `pnpm test:integration -- render-smoke` shows the notice in `upright-notice` mode.

## 3. Portrait Feed and Bars

- [x] 3.1 Add accessibility tests at 360x560, 360x640, 390x700, 390x844, 430x932, 768x1024, 820x1180, and 1024x1366 (Arrange-Act-Assert). They SHALL assert:
  - the centered card is fully visible between the bars with a complete 2:3 poster;
  - the column is at most 520px and centered;
  - both bars keep one row with controls of at least 48px;
  - Clear all is at the top-left and Remove is absent from both bars;
  - there is no horizontal overflow.

  Verify that they fail in `docker compose run --rm browser-test`.
- [x] 3.2 Implement design D2 and design D5 in `src/scripts/carousel.ts`, `src/components/BoardShell.astro`, `src/components/Navbar.astro`, `src/components/CommandRail.astro`, and the feed CSS. Verify with `docker compose run --rm browser-test`.
- [x] 3.3 Add jsdom integration tests (Arrange-Act-Assert): snapping selects the centered card; Up and Down snap the previous and next card; the boundaries move to the bars. Verify with `pnpm test:integration -- spatial-navigation`.

## 4. Card Flip and Remove

- [x] 4.1 Add unit tests in a new `tests/unit/card-flip-controller.test.ts` (Arrange-Act-Assert). They SHALL cover:
  - a tap on the centered card flips, and a tap on a peeking card centers it;
  - Close, Back, Escape, and scrolling away flip back;
  - focus moves to the active tab and back to the card;
  - the front is `inert` while flipped;
  - reduced motion uses a cross-fade.

  Verify that it fails.
- [x] 4.2 Implement `CardFlipController` per design D3 and wire it in `src/scripts/board-page.ts`. Verify that `pnpm test:unit -- card-flip-controller` passes.
- [x] 4.3 Add integration tests for `Remove from board`: rendered only in feed mode, separated, no dialog, next-card selection and focus. Implement it in `src/components/DetailsPanel.astro`. Verify with `pnpm test:integration -- dom-contract spatial-navigation`.
- [x] 4.4 Add accessibility tests: the card back equals the card rectangle; the Details header, page reading, popover, and Close routes work on the back; the obscured-focus sweep passes on the back. Verify with `docker compose run --rm browser-test`.

## 5. End-to-End Journeys and Matrix

- [x] 5.1 Replace the phone landscape journey in `tests/e2e/` with the portrait touch journey (add, flip, vote, reveal) and a landscape upright-instruction journey, both Arrange-Act-Assert. Update `tests/critical-journeys.json` to the phone portrait session. Verify that `pnpm test:unit -- critical-journeys` passes and that `docker compose run --rm e2e` passes in Chromium and WebKit.

## 6. References

- [x] 6.1 Reconcile `PRODUCT.md` (portrait phones and tablets, short-landscape notice), `DESIGN.md` (Layout, Cards, mobile sections, portrait bars, flip), and `.impeccable/design.json` together. Verify that `pnpm test:unit -- design-docs interface-reference-contracts impeccable-detect` passes.

## 7. Integration Check

- [x] 7.1 Run `pnpm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify that all exit zero.

## Workflow follow-up

- Archive the change, then start `redesign-winner-reveal`.
