# Proposal

## Why

The current Details panel repeats title, year, source, score, and poster data already represented by the card and header, while the third Links tab adds navigation depth without useful in-panel content. The About image and cast make the body taller, and the country selector changes document flow instead of behaving like a contained popover.

## What Changes

- **BREAKING**: Remove the Links tab and tabpanel; keep only responsive Watch and About tabs.
- Remove `details-panel-meta`, panel poster, repeated About title, year, TMDB score, and cast.
- Redesign About as a DETAILS block with a `Duration` chip, genre chips, and a STORY overview block; optionally retain an external trailer action.
- Redesign Watch with one country control, a popover listbox, STREAMING chips, RENT chips, honest loading/empty/error states, and safe wrapping.
- Add a fixed external `Open on TMDB` or `Open on IMDb` source action outside the tab set.
- Replace the panel Close text with the shared top-right `x` Close recipe.
- Keep header, tabs, and source action fixed while only the active body scrolls.
- Preserve D-pad focus levels, stale cancellation, current-title provider refresh, and card-selection synchronization.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `movie-details`: remove Links, duplicate identity metadata, poster, score, year, and cast from the side-panel About/Details presentation.
- `accessibility`: define two-tab, source-action, popover, scroll, and focus-level behavior.
- `visual-theme`: define responsive About/Watch chips, fixed panel regions, and the shared side-panel Close recipe.

## Impact

This change affects `DetailsPanel.astro`, `WatchAvailability.astro`, board-page Details rendering, Details and country controllers, provider rendering, Details styles, Impeccable recipes, and unit/integration/browser tests. It SHALL begin after `polish-minimal-board-shell` and SHALL reconcile the existing completed Details and country changes rather than duplicate them.
