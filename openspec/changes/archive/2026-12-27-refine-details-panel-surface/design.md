# Design

## Context

See `proposal.md`. The workspace currently depends on a relational `:has()` selector to become two columns. Some Smart-TV browsers may not apply that selector, which can leave Details in the next grid row. Reflow logic also SHALL use the actual available carousel width without double-reserving panel space.

## Goals / Non-Goals

**Goals:**

- Keep Details right-aligned on every supported browser.
- Keep the selected card visible beside the panel.
- Prevent all card and panel overlap at 16:9, 1800p, and 4K sizes.
- Preserve the current panel focus lifecycle.

**Non-Goals:**

- This change SHALL NOT redesign panel content, tabs, providers, or copy.
- This change SHALL NOT alter the legacy Details route.
- This change SHALL NOT implement the shared global focus recipe; it SHALL consume the predecessor's approved recipe.

## Decisions

### A direct workspace state SHALL drive two-column layout

The board controller SHALL set an explicit class or data attribute on the workspace whenever Details is open. CSS SHALL select that direct state instead of relying on relational-selector support. Closing Details SHALL remove the state only after focus return and reflow logic are safe.

An explicit state is preferred over `:has()` because it is supported by older Smart-TV browser engines and is deterministic in jsdom and Chromium.

### Reflow SHALL use the allocated carousel width

The carousel SHALL calculate its visible count from its rendered post-layout width. The panel width SHALL be allocated by the workspace and SHALL NOT be subtracted a second time by the carousel calculation.

This is preferred over a second hard-coded reserved width because it remains correct across Full HD, 1800p, 4K, and narrow supported landscape widths.

### Selected-card visibility SHALL be restored after layout

After the workspace changes columns, the controller SHALL reflow and then bring the selected card into the available carousel area. Card insertion order and selected identity SHALL remain unchanged.

Waiting until after the column state is applied is preferred over scrolling before reflow because the browser's usable bounds are then final.

### Geometry proof SHALL test rectangles, not only CSS text

Chromium tests SHALL compare panel and card rectangles and verify a non-negative gap at supported TV sizes. jsdom tests MAY still cover state transitions and event flow, but they SHALL NOT replace browser geometry proof.

## Risks / Trade-offs

- Removing `:has()` MAY leave stale open state after an error -> mitigated by setting and clearing the state at the same lifecycle boundaries that own panel visibility.
- Additional selected-card scrolling MAY move focus -> mitigated by retaining the selected element and moving only horizontal carousel scroll.
- Very narrow supported landscapes MAY not fit the preferred two-card target -> mitigated by the existing minimum card-width and rotate-landscape boundary contracts.

## Migration Plan

1. Add failing state and rectangle tests at Full HD, 1800p, and 4K.
2. Introduce the explicit workspace state and remove relational selector dependence.
3. Update carousel reflow and selected-card scrolling after layout.
4. Run integration, containerized geometry, accessibility, and type checks.

## Open Questions

- None.

