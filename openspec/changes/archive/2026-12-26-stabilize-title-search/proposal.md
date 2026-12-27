# Proposal

## Why

Title search can lose focus after a result resolution error, and the last result clamps ArrowDown instead of exposing the visible Back action. The success and failure paths also use technical copy that does not clearly tell a young visitor what to do next.

## What Changes

- Preserve useful focus after no-IMDb, duplicate, board-full, keyless, network, and timeout outcomes.
- Move focus from the last result to Back with ArrowDown, and back to the last result with ArrowUp.
- Restore focus to Search/Retry or the input after empty and request-error states.
- Keep at most eight valid results and a 60-character query.
- Use short English copy without exposing internal identity terminology.
- Prevent disabled resolving controls from dropping focus to the page body.
- Add deterministic keyboard, D-pad, and live-status tests for one, two, six, and eight results.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shortlist-import`: Search-result outcomes SHALL preserve a predictable result-to-Back focus path and plain-English failure recovery.
- `accessibility`: Loading, result, empty, failure, retry, selection, and Back states SHALL remain keyboard and D-pad operable with stable focus.
- `metadata-fetch`: Stale title-search and identity-resolution requests SHALL remain bounded by the global coordinator and SHALL not update obsolete UI.

## Impact

- `src/components/AddModal.astro`, title-search controller, board-page search wiring, and BoardSearchBridge.
- Integration and Chromium keyboard suites for boundary navigation, focus restoration, and cancellation.
- Search-status and result-copy fixtures.
