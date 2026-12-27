# Proposal

## Why

On 16:9 TV layouts, especially 1800p and 4K, Details can render below the movie carousel when the layout contract is unsupported or not applied. Details MUST remain a dedicated right-side surface without covering any movie card.

## What Changes

- Require an explicit right-column layout state that does not depend on unsupported selector behavior.
- Keep the selected movie visible and recalculate the visible-card count when Details opens or closes.
- Prove non-overlapping geometry at 16:9, 1800p, and 4K viewports.
- Preserve panel focus, close behavior, and card-selection synchronization during reflow.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `movie-details`: mandatory right-side panel placement and non-overlap at supported landscape sizes.
- `accessibility`: complete Details focus and geometry at Smart-TV viewports.
- `visual-theme`: dedicated two-column workspace geometry without panel or card overlap.

## Impact

- `BoardShell.astro`, Details panel layout, and board reflow state
- Carousel visible-count calculation and selected-card scrolling
- Browser geometry tests in the pinned Playwright container
