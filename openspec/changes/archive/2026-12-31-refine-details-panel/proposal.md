# Proposal

## Why

The Details panel has five defects:

- **The header moves.** A long title wraps to two or three lines and pushes the tabs, the country control, and the body down. Every title change visibly moves the controls.
- **Watch repeats itself.** The visible `#watch-status` line repeats the category text. For example, "No streaming services are listed for United Arab Emirates (AE)." appears twice, and three times when both categories are empty. On success, "Watch availability updated." stays on screen without adding anything.
- **The country control changes width.** `#country-control` resizes with the country name, from "Cuba (CU)" to "Democratic Republic of the Congo (Kinshasa) (CD)".
- **Attribution is incomplete.** The required TMDB notice is invisible: it exists only in `<head>` metadata. The watch-provider source, JustWatch, is not credited.
- **The D-pad skips content.** Down jumps from the body straight to the first control, so long About or Watch text is skipped and the attribution can be passed without ever being shown.

## What Changes

- **New header layout.** The header shows `[Watch][About] (x)` on one row and the title below it in two reserved lines, ending in an ellipsis. The full title is the first line of About and is part of the panel's accessible name.
- **Watch body states:**
  - `#watch-status` becomes visually hidden but still announces every state to assistive technology;
  - each category shows its own state ("Loading…", provider chips, or "None listed in this country.");
  - both categories always render, even when both are empty;
  - a request error replaces both categories with one message and Retry;
  - a separator divides STREAMING from RENT.
- **New country control.** The visible "Country" label is removed. `#country-control` spans the full row width. The name truncates with an ellipsis, while the ISO code and a decorative geometric chevron never truncate. Its accessible name is "Country: <name> (<ISO>)".
- **New Watch attribution.** The body ends with one informational plate: "Data from TMDB and JustWatch. This product uses the TMDB API but is not endorsed or certified by TMDB." A small official logo precedes the first mention of each brand. The logos are local, decorative, and not focusable. The plate is hidden in keyless builds. About no longer carries any notice. This is the only exception to the "no logos" rule: provider logos stay forbidden.
- **Page reading in Watch and About.** Down focuses the next control only when it is already visible. Otherwise the body advances about 75% of its visible height. Up does the same upward and returns to the active tab at the top. Left and Right from the body or a control return to the active tab.
- **Regression proof** for the duplicated-text bug, using the reported United Arab Emirates and United Kingdom cases.
- **Stale definitions are corrected** in `movie-details`, `watch-availability`, `static-deployment`, `accessibility`, `DESIGN.md`, and `.impeccable/design.json`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `movie-details`: new header layout requirement.
- `watch-availability`: changed country control presentation, empty-category text, and provider chip navigation. New requirement against duplicated visible Watch text.
- `static-deployment`: provider attribution moves to the Watch plate with brand marks; provider logos remain excluded.
- `accessibility`: new page-reading navigation replaces the obsolete Watch and Links traversal requirement.

## Impact

- `src/components/DetailsPanel.astro`, `src/components/WatchAvailability.astro`.
- `src/scripts/details-panel-controller.ts`, `src/scripts/watch-panel-controller.ts`, `src/scripts/board-page.ts`.
- `src/styles/layout.css`, `src/styles/components.css`.
- New assets under `public/attribution/` (TMDB and JustWatch SVGs plus `SOURCES.md`).
- `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json` (logo exception reason).
- Tests: unit tests for the controllers, integration tests in `tests/integration/watch-panel.test.ts`, and accessibility keyboard and geometry suites in `browser-test`.
