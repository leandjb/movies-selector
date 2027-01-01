# Proposal

## Why

The country popover in Watch renders only the 10 regions around the current selection (`MAX_VISIBLE_COUNTRY_ROWS = 10`) inside a 12rem scroll box. With the real TMDB region list (139 entries) and Colombia selected, only Cameroon through Cyprus exist in the DOM. Pointer and touch visitors therefore cannot reach Argentina (position 5) or Zambia (position 137).

The bug comes from a misread definition. `DESIGN.md` says "a bounded listbox with at most 10 visible rows", which was implemented as 10 DOM rows instead of 10 rows of visible height, and a unit test ("renders at most 10 visible rows") enforces the bug.

The popover also shows only about four rows. That is too few on a TV, and the spec does not say what Left and Right do while the popover is open.

## What Changes

- **Every supported region is rendered.** The popover renders every TMDB-supported region, up to the existing 250-entry limit, as a custom listbox with native scrolling. A native `<select>` MUST NOT be used. The region source stays TMDB; ISO countries without TMDB support are not added.
- **The popover fills the Watch body.** It opens below the fixed Details header with a "Choose country" heading and the current country centered. The active row is always fully visible with a complete focus ring.
- **Keys stay as they are, plus explicit inert Left and Right.**
  - Up and Down move one row, wrapping at the ends.
  - Enter applies the country.
  - Escape and Back cancel.
  - Letter keys jump to the first matching country on physical keyboards.
  - Left and Right do nothing while the popover is open: they do not move focus, change the country, or close Details.
- **Tests prove the reported cases.** Argentina, Zambia, and Zimbabwe can be reached and selected by pointer, touch, keyboard, and D-pad. These tests replace the test that required at most 10 DOM rows.
- **Stale definitions are corrected** in `accessibility`, `watch-availability`, `DESIGN.md`, `.impeccable/design.json`, and the limit policy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `watch-availability`: new requirements for full region rendering and inert Left and Right keys.
- `accessibility`: the selector requirement excludes a native select; the popover requirement covers filling the Watch body and keeping the active row visible.

## Impact

- `src/scripts/country-selector-controller.ts`, `src/components/WatchAvailability.astro`.
- `src/lib/limits.ts`: `MAX_VISIBLE_COUNTRY_ROWS` is removed, and `MAX_COUNTRY_ROWS` stays the DOM bound.
- `src/styles/layout.css` (popover geometry).
- `DESIGN.md`, `.impeccable/design.json`.
- Tests:
  - unit tests in `tests/unit/details-panel-controller.test.ts` and `tests/unit/limits.test.ts`;
  - integration tests in `tests/integration/watch-panel.test.ts`;
  - accessibility scrolling and keyboard tests in `browser-test`.

  All use the recorded 139-region fixture.
