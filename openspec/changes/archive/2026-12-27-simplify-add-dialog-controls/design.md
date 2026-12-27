# Design

## Context

See `proposal.md`. The Add dialog currently handles standard `KeyboardEvent.key` values but has no single compatibility boundary for legacy LG WebOS numeric key representations. Modal title and choice-label backgrounds use opaque fallback fills inside a glass pane.

## Goals / Non-Goals

**Goals:**

- Normalize remote keys once before Add-dialog state routing.
- Complete query entry, Search, results, activation, cancellation, and focus return without a pointer.
- Preserve native text editing ownership.
- Remove nested opaque text plates while retaining AA contrast.

**Non-Goals:**

- This change SHALL NOT change metadata providers, search ranking, or board-add identity rules.
- This change SHALL NOT replace the current dialog state model with a framework.
- This change SHALL NOT change unrelated modal content.

## Decisions

### A pure key normalizer SHALL own LG WebOS compatibility

One deterministic helper SHALL translate standard key names and legacy numeric key values into the spatial action set. Numeric Enter 13, arrows 37-40, and Back 461 SHALL map to the same outcomes as standardized events. Controllers SHALL consume normalized actions rather than duplicate numeric-code checks.

A shared pure helper is preferred over scattered `keyCode` checks because parsing is testable without DOM behavior and one module defines compatibility.

### Dialog state SHALL continue to own cancellation

The existing multi-screen dialog controller SHALL remain the authority for screen stack, return focus, and pending-work cancellation. Search-specific listeners SHALL handle text editing and result activation but SHALL delegate Back to the dialog controller.

Reusing the stack is preferred over a separate TV state machine because it preserves pointer, keyboard, and cancellation behavior through one lifecycle.

### Text entry SHALL suppress spatial navigation

When an input owns focus, arrow actions SHALL remain available to the input or on-screen keyboard. Enter MAY submit the active search form when that is the browser's native, expected behavior. Back SHALL leave the editing level or return to the previous screen before it can activate a result.

This is preferred over globally converting arrows because it avoids breaking query editing.

### Add modal text SHALL be transparent at the subtext level

Modal headings and choice labels SHALL NOT use `pane-fallback` or another opaque pane fill. The glass parent and existing text/control colors SHALL carry the contrast contract. If a supported browser lacks backdrop filters, only the outer modal pane SHALL use the approved opaque fallback.

Removing nested text plates is preferred over restyling to a second accent or a different typography system.

## Risks / Trade-offs

- Numeric `keyCode` support MAY vary by browser -> mitigated by accepting numeric and standardized names and testing both.
- Native form submission MAY fire duplicate activation -> mitigated by one guarded submit path and stale-generation checks.
- Removing a dark text plate MAY reduce contrast on some ground pixels -> mitigated by pixel-sampled contrast tests over the parent glass pane and opaque fallback.

## Migration Plan

1. Add failing unit tests for key normalization and integration tests for the no-pointer path.
2. Add failing browser tests for Add-dialog text-surface treatment and focus containment.
3. Integrate the normalizer and remove only the nested text fills.
4. Run focused suites, detector, and containerized accessibility proof.

## Open Questions

- None.

