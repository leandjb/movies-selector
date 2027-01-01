# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `polish-board-controls` is archived. Verify that `pnpm exec openspec validate stabilize-board-geometry --strict` exits zero.

## 2. Sizing Model

- [x] 2.1 Write unit tests in `tests/unit/carousel-spatial.test.ts` (Arrange-Act-Assert) for a pure sizing function. Inputs: viewport, header and rail heights, gap, padding, card chrome, `detailsOpen`. Outputs: N, card width, shell width, panel width. They SHALL cover:
  - the design D1 table rows;
  - the 780px cap;
  - the 2400px shell cap;
  - the clamp to 3 through 5;
  - N minus one with unchanged width when Details is open.

  Verify that `pnpm test:unit -- carousel-spatial` fails.
- [x] 2.2 Implement the sizing function in `src/scripts/carousel.ts`. `CarouselController` writes `--card-width`, `--visible-count`, and `--shell-width` from measured header and rail heights, with debounced resize. Remove the 34% workspace rule and the fixed shell widths from `src/styles/layout.css`. Verify that `pnpm test:unit -- carousel-spatial` passes.

## 3. Panel Height and Rail Anchoring

- [x] 3.1 Add accessibility tests in `tests/a11y/geometry-matrix.test.ts` (Arrange-Act-Assert) for the 13 viewports in the spec. For each viewport they SHALL assert:
  - card, row, and rail rectangles are identical across Details closed, Watch open, and About open with 30 paragraphs;
  - the panel height equals the row height;
  - the panel width equals the card width;
  - space above and below the row is equal;
  - titles sit above the rail;
  - there is no horizontal or vertical document overflow.

  Verify that they fail in `docker compose run --rm browser-test`.
- [x] 3.2 Implement design D2 (panel height from the row) and design D3 (column grid shell, centered row, anchored rail) in `src/styles/layout.css` and the Details open and close paths in `src/scripts/board-page.ts`. Verify that `docker compose run --rm browser-test` passes the matrix.
- [x] 3.3 Add a Chromium 79 geometry journey to `tests/e2e/` for 1280x720 and 1920x1080 (Arrange-Act-Assert). Verify with `docker compose run --rm e2e-legacy`.

## 4. Poster Variants

- [x] 4.1 Write unit tests in `tests/unit/metadata-tmdb.test.ts` for the `w500` and `w780` URL builders. Write integration tests in `tests/integration/dom-contract.test.ts` that assert a TMDB card poster declares `srcset` with both widths and a pixel `sizes` value, while an IMDb poster keeps a single `src`. Verify that `pnpm test:unit -- metadata-tmdb` and `pnpm test:integration -- dom-contract` fail.
- [x] 4.2 Implement the variants in `src/lib/metadata/tmdb.ts` and `src/lib/poster.ts`, the card markup, and the `sizes` update after reflow. Add an accessibility case at device scale factor 2 asserting that the loaded variant is `w780`. Verify with `pnpm test` and `docker compose run --rm browser-test`.

## 5. References

- [x] 5.1 Reconcile `DESIGN.md` and `.impeccable/design.json` together. Replace the 1120px shell and the 34% panel statements with the slot model, the 780px and 2400px caps, the anchored rail, and the centered row. Verify that `pnpm test:unit -- design-docs interface-reference-contracts impeccable-detect` passes.

## 6. Integration Check

- [x] 6.1 Run `pnpm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify that all exit zero.

## Workflow follow-up

- Archive the change, then start `redesign-movie-card`.
