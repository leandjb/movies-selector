# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `stabilize-board-geometry` is archived. Verify that `pnpm exec openspec validate redesign-movie-card --strict` exits zero.

## 2. Card Content and Accessible Name

- [x] 2.1 Write tests (Arrange-Act-Assert) for `fillCard()`. Put them in a new unit file `tests/unit/cards.test.ts` and in `tests/integration/dom-contract.test.ts`. They SHALL cover:
  - the badge text for TMDB scores, `No score`, a year, and `No year`;
  - the slot text and the `SELECTED` merge;
  - the accessible name format from the spec;
  - `aria-hidden` on the badges and the slot.

  Verify that `pnpm test:unit -- cards` and `pnpm test:integration -- dom-contract` fail.
- [x] 2.2 Implement design D2 through D4 in `src/components/MovieCard.astro`, `src/scripts/cards.ts`, and the selection pass in `src/scripts/carousel.ts`. Remove the `::after` marker. Verify that `pnpm test:unit -- cards` and `pnpm test:integration -- dom-contract` pass.

## 3. Card Geometry

- [x] 3.1 Add accessibility geometry cases at 1366x768, 1920x1080, and 2560x1440 (Arrange-Act-Assert). They SHALL assert:
  - cards with one-line and four-line titles have equal heights;
  - their badge rows share the same top coordinate within 1px;
  - badges are right-aligned;
  - the title shows at most two lines;
  - exactly one gold slot badge exists.

  Verify that they fail in `docker compose run --rm browser-test`.
- [x] 3.2 Implement the design D1 layout in `src/styles/components.css`, with the light informational recipe for unselected slots and the badges. Verify with `docker compose run --rm browser-test`, including the axe audit.
- [x] 3.3 Add the Chromium 79 equal-height assertion to the geometry journey. Verify with `docker compose run --rm e2e-legacy`.

## 4. References

- [x] 4.1 Reconcile `DESIGN.md` (Cards section and One Light Rule wording) and `.impeccable/design.json` (card recipe) together. Verify that `pnpm test:unit -- design-docs interface-reference-contracts impeccable-detect` passes.

## 5. Integration Check

- [x] 5.1 Run `pnpm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify that all exit zero.

## Workflow follow-up

- Archive the change, then start `refine-details-panel`.
