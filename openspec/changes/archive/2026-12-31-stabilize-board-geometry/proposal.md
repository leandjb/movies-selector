# Proposal

## Why

Opening Details resizes the movie cards and moves the bottom command rail. Measurements of the built site in the pinned Chromium image show the effect:

| Viewport | Cards | Card width | Rail |
|---|---|---|---|
| 1920x1080 | 5 → 4 | 359px → 290px (-19%) | rises 81px |
| 2560x1440 | — | -19% | rises 122px |

Three other defects appear in the same measurements:

- **Content changes the panel height.** A long About overview grows the panel from 496px to 952px at 1920x1080 and pushes the page into scrolling.
- **The rail covers card titles on short viewports.** At 1366x768 and 1280x720 the sticky rail sits over the card titles.
- **Large screens leave the board top-heavy.** The cards stop at 425px wide, and more than half of a 2560x1440 or 3840x2160 viewport stays empty below the rail.

The root cause is that card width derives only from viewport width, and the panel width (34%) is unrelated to the card size.

## What Changes

- **Card size governs the board:**
  - card width derives from the available row height, between the header and the rail, so the whole card fits;
  - card width is capped at 780px;
  - the carousel shows as many cards as fit, from 3 to 5;
  - the shell, the top bar, and the rail take the width of those card slots, centered, up to 2400px.
- **Details occupies exactly one card slot.** Opening or closing Details changes only the visible card count, by exactly one. Card width, card height, and row height never change.
- **The panel height always equals the card row height.** Long Watch or About content scrolls inside the active body and never grows the panel or the page.
- **The rail stays anchored to the bottom.** The card row is vertically centered between the header and the rail, with equal space above and below.
- **Posters match the rendered size.** TMDB posters load as `w500` or `w780`, chosen by the browser from the rendered card width times the device pixel ratio, so 2x TV and retina screens stay sharp.
- **A geometry matrix proves all of the above** at 13 landscape viewports covering 16:9, 16:10, and 21:9 in the pinned Chromium image, plus the TV viewports in Chromium 79.
- **Stale definitions are corrected:** the 1120px shell width and the "approximately 34%" panel width are reconciled in specs and in `DESIGN.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-theme`: changed carousel layout and panel-width rules. Changed panel-height rule, which now includes content independence. New rules for card-size preservation, height-derived card sizing, rail anchoring, poster resolution, and the geometry matrix.
- `movie-details`: the panel reflow requirement now changes the visible count by exactly one and preserves card size.

## Impact

- `src/scripts/carousel.ts` (sizing model), `src/scripts/board-page.ts` (Details open and close reflow), `src/lib/poster.ts` and `src/lib/metadata/tmdb.ts` (poster size variants).
- `src/styles/layout.css` (shell, workspace, and panel geometry) and `src/components/MovieCard.astro` (`srcset` and `sizes`).
- `DESIGN.md`, `.impeccable/design.json`.
- Tests:
  - unit tests for the sizing model and poster URLs;
  - a new accessibility geometry matrix suite;
  - a Chromium 79 geometry journey in the end-to-end level, run through `docker compose run --rm e2e-legacy`.
