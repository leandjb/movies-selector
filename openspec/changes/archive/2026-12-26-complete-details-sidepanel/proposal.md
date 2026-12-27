# Proposal

## Why

The current Details side panel contains only a placeholder for full information, can keep stale data when a new card is selected, exposes an empty country strip after failures, and still sends visitors to a separate `/movie/` page. The panel SHALL become the single, complete, keyboard-safe details experience.

## What Changes

- Load complete movie or TV details into About, Watch, and Links inside the side panel.
- Update the panel immediately when another card is selected and cancel stale title, region, provider, and detail work.
- Add bounded internal scroll while keeping tabs and the Close action fixed.
- Make `About` contain poster, title, year, score, runtime, genres, overview, and up to ten cast members.
- Make `Links` contain trailer, TMDB, and IMDb actions without linking to another Details page.
- Use one country-controller owner, render up to ten visible ISO rows, hide empty selectors, and retry region loading correctly.
- Default a fresh country state to `CO`; a valid explicitly saved region MAY override it, while browser-language suggestions are removed.
- Replace the panel's top-right `Back` control with the same text-first `Close` control used by dialogs.
- **BREAKING**: Remove the interactive `/movie/` page and retain only a minimal legacy redirect into the board, which opens the side panel for valid IMDb or TMDB references.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `movie-details`: Full Details, selected-card synchronization, country behavior, and the redirect-only legacy route replace the independent page contract.
- `accessibility`: Internal scroll, tab transitions, country fallback, Close placement, focus entry/return, and stale-result behavior SHALL be keyboard/D-pad operable.
- `visual-theme`: The Details panel SHALL have bounded geometry, fixed header actions, scrollable body, and shared close/control recipes.
- `static-deployment`: Legacy `/movie/` URLs SHALL remain compatibility entry points through a static redirect to the board.

## Impact

- `src/components/DetailsPanel.astro`, `WatchAvailability.astro`, `src/pages/movie/index.astro`, and `BaseLayout.astro`.
- Details, watch, country, board-selection, resolver, and request-coordinator controllers/services.
- Unit, integration, and a11y suites for full content, no stale paints, country states, redirect behavior, scroll, focus, and layout.
- Existing direct-Details tests SHALL be superseded through the final cleanup change after equivalent panel tests exist.
