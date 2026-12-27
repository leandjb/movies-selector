# Design

## Context

Search results have stable list navigation only within the rows. The selected result is disabled during resolution, failure paths can leave the body focused, and ArrowDown clamps at the last row instead of reaching the visible Back action. The search state already has bounded query and result limits and will use the global coordinator from `coordinate-network-requests`.

## Goals / Non-Goals

**Goals:**

- Preserve useful focus after every search state.
- Connect the result list to Back in both directions.
- Keep plain-English, bounded result behavior.
- Deduplicate repeated activation and reject stale query/identity responses.
- Prove keyboard and D-pad equivalence with automated tests.

**Non-Goals:**

- Add pagination or unbounded results.
- Add a local catalog or fuzzy offline search.
- Add a new card identity model.
- Use a toast as the only failure message.

## Decisions

### One focus matrix

The controller SHALL use the same explicit matrix for all terminal outcomes:

| Outcome | Focus |
| --- | --- |
| results render | first result |
| no results | input |
| search request error | Search or Retry |
| non-addable result | selected result |
| duplicate | selected result |
| full board | selected result |
| keyless | selected result or unavailable Search state |
| added | newly selected card after dialog close |

The selected button SHALL retain a focus fallback record before the resolving controls are disabled. When controls are re-enabled, the controller SHALL restore that fallback synchronously after updating the live status.

### Boundary navigation

Down from the last result SHALL focus Back. Up from Back SHALL focus the last result. Up from the first result SHALL remain within the result list unless a future explicit decision adds Search as a boundary. Tab SHALL follow the same DOM order: input, Search, results, Back, dialog controls.

The alternative of removing Back was rejected because the visible action provides a deterministic route to Add methods and is useful to keyboard and pointer users.

### Error copy

Application copy SHALL be short English:

- `No movies found. Try another name.`
- `Search did not load. Try again.`
- `This title cannot be added. Choose another result.`

IMDb/TMDB identifiers, source error codes, and endpoint names SHALL remain internal.

### Single resolution scope

The global coordinator SHALL cancel an obsolete query or invalidated identity request. The board bridge SHALL keep in-flight deduplication for a selected candidate so repeated Enter cannot add the title twice. The UI SHALL disable repeated activation only while focus is preserved on a valid fallback target.

## Risks / Trade-offs

- **[Disabling a focused button drops focus]** -> Capture the selected row and restore it immediately after every non-add outcome.
- **[Back owns ArrowUp in conflict with dialog trap]** -> Give the result-screen controller explicit boundary handling and leave document Tab trapping unchanged.
- **[Status updates move focus unexpectedly]** -> Keep live announcements independent from focus transitions.
- **[Plain-language copy hides diagnostic detail]** -> Preserve full errors in typed internal state or logs, not in visitor copy.
- **[Repeated Enter races]** -> Use in-flight deduplication and transient disabled state.

## Migration Plan

1. Add failing integration tests for 1, 2, 6, and 8 results, every non-add outcome, empty/error focus, and Add-trigger return.
2. Add failing Chromium keyboard tests for ArrowDown to Back, ArrowUp from Back, Escape, physical Back, Enter, Tab, and visible focus.
3. Implement the focus fallback matrix and boundary handlers.
4. Route identity resolution and search through the global coordinator.
5. Replace technical visitor copy with the approved English messages.
6. Run focused tests, `pnpm test:integration`, `pnpm test:a11y`, full suites, and strict OpenSpec validation.

Rollback SHALL restore the previous result-list handlers while retaining the bounded search service and board pipeline.

## Open Questions

None.
