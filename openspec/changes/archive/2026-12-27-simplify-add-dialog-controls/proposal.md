# Proposal

## Why

The Add-movies title flow can leave LG WebOS remote users unable to advance, and opaque text plates inside the modal weaken the liquid-glass appearance and create nested surfaces. The modal needs one deterministic remote-key path and text that remains readable without secondary opaque panels.

## What Changes

- Normalize supported LG WebOS D-pad, Enter, and Back key representations before dialog routing.
- Keep text fields in editing mode while making Search, results, Back, and dialog return deterministic.
- Remove opaque backgrounds around Add-dialog headings and choice labels while preserving contrast.
- Add failing-first AAA tests for the full no-pointer Add search path and glass-surface assertions.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `title-search`: WebOS key compatibility and deterministic Search-to-result-to-add focus progression.
- `accessibility`: Add-dialog keyboard and D-pad lifecycle, cancellation, and focus return.
- `visual-theme`: modal text SHALL not create nested opaque text plates.

## Impact

- `src/scripts/board-dialog.ts`, `board-page.ts`, and spatial key handling
- `AddModal.astro` and Add-dialog styles
- Title-search integration and Chromium keyboard or geometry tests
