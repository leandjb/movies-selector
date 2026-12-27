# Proposal

## Why

The Add hierarchy currently repeats visible Back buttons in every route, while modal Close controls use different markup and placement recipes. The existing browser tests cover selected paths but do not prove every add/import route end to end or verify that Close focus geometry is identical across Add, winner, and confirmation surfaces.

## What Changes

- **BREAKING**: Remove all visible Back buttons from Add route screens and remove their component-specific styles and click-path tests.
- Preserve `Back` and `Escape` keyboard/remote behavior: Back returns one hierarchy level when appropriate, Escape closes the active dialog, and cancellation invalidates pending work.
- Replace visible Close text with `x`, retain an accessible `Close ...` name, and place every modal/dialog Close control at the same top-right inset.
- Apply the shared squircle-inspired Close and dialog recipe to Add, winner, clear-all, and future modal surfaces.
- Add Dockerized Playwright end-to-end scenarios for title search, direct link, GitHub username, and Gist URL/ID, including success, failure, duplicate, full-board, keyboard, D-pad, cancellation, and focus return.
- Replace obsolete Back-button assertions with key-driven Back tests rather than deleting Back behavior coverage.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shortlist-import`: remove visible Back controls while preserving Add hierarchy and all import outcomes.
- `accessibility`: standardize Close placement, focus geometry, and key-driven route cancellation.
- `visual-theme`: define the shared `x` Close recipe and modal padding/inset contract.

## Impact

This change affects `AddModal.astro`, Add route listeners and state, `BoardDialogController`, modal components, modal styles, `shortlist-import` scenarios, and unit/integration/browser tests. It SHALL begin after `polish-minimal-board-shell` completes and MUST run browser coverage in the pinned Playwright 1.66.0 container.
