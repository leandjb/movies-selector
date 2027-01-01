# Proposal

## Why

The movie card has three problems:

- **Metadata moves with the title.** The year and score badges sit directly under the title, so a three-line title pushes them lower than on neighboring cards, and cards in the same row end at different heights.
- **Missing scores are invisible.** When a title has no score, the score badge disappears instead of saying so.
- **No position marker.** The card has no visible position in the carousel, and the "SELECTED" marker sits alone in the top-right corner of the poster.

## What Changes

- **Badges move to a fixed bottom-right row.** The year and score render as `[TMDB 8.0][1995]` and never move, however long the title is.
- **The title gets two reserved lines.** Longer titles end in an ellipsis. Every card in the carousel has the same height.
- **Missing values get plain words.** A title without a score shows `[No score]`. A title without a year shows `[No year]`.
- **A slot number sits in the top-left corner.**
  - Unselected cards show it as an informational light badge, using the `polish-board-controls` recipe.
  - The selected card shows a single gold badge, "[3 SELECTED]". It replaces the separate top-right "SELECTED" marker, so the board shows one gold marker at a time.
- **The card's accessible name gains the slot and the full metadata,** for example "Slot 3 of 6, Harry Potter and the Philosopher's Stone, 2001, TMDB score 7.9". The visual badges are hidden from assistive technology to avoid a duplicate announcement, and `aria-selected` keeps conveying selection.
- **`DESIGN.md` and `.impeccable/design.json` describe the new card recipe.**

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-theme`: new requirements for fixed card metadata, the reserved title lines, and the slot badge with the selected merge.
- `accessibility`: new requirement for a card accessible name that includes the slot, the full title, and the metadata.

## Impact

- `src/components/MovieCard.astro`, `src/scripts/cards.ts`, `src/scripts/carousel.ts` (slot and selection updates).
- `src/styles/components.css`.
- `DESIGN.md`, `.impeccable/design.json`.
- Tests: unit tests in `tests/unit/` for the card fill logic, integration tests in `tests/integration/dom-contract.test.ts`, and accessibility geometry and axe checks in `browser-test`.
