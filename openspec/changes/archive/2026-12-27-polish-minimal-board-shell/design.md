# Design

## Context

See `proposal.md`. Spatial zones are synchronized during rendering, but initial focus is not assigned. Focus currently uses a 3px external outline with positive offset, which can be clipped by overflow boundaries or visually collide with adjacent controls.

## Goals / Non-Goals

**Goals:**

- Establish initial focus after the board boot state is known.
- Keep the first D-pad key inside the spatial graph.
- Use one internal gold focus line with a contrasting separator.
- Reserve enough space for first, last, and edge-aligned controls.

**Non-Goals:**

- This change SHALL NOT redesign board colors, typography, or card content.
- This change SHALL NOT alter vote, Add, Details, or winner behavior beyond focus ownership.
- This change SHALL NOT normalize modal-specific LG WebOS events; that behavior belongs to `simplify-add-dialog-controls`.

## Decisions

### Focus SHALL initialize once after boot state is resolved

The board controller SHALL assign focus after rendering and any legacy Details transition. If a modal, panel, or deep-link surface already owns focus, initialization SHALL leave that focus unchanged. Otherwise, the selected card SHALL receive focus when available; Add movies SHALL receive focus when the board is empty.

An initial focus assignment is preferred over waiting for the first key because TV browsers may dispatch D-pad events to the document only when a spatial target is active.

### The focus recipe SHALL stay inside element geometry

Interactive elements SHALL use a shared inset gold indicator with a dark separation layer. The recipe SHALL compose with existing component shadows instead of replacing the glass pane shadow. Inputs MAY use the same recipe without relying on browser-default focus styling.

An inset indicator is preferred over positive outline offset because it cannot overlap a neighboring hit target and remains visible inside clipping containers.

### Containers SHALL reserve a focus gutter

Carousels, modal bodies, lists, and side-panel regions SHALL preserve padding or scroll padding for the complete indicator. The browser SHALL not be expected to reveal a clipped ring through document scrolling after it has already been cut off.

Reflowing the container is preferred over allowing focus overflow because the latter depends on browser-specific painting behavior.

### TDD SHALL prove behavior before styling

The first tasks SHALL add failing jsdom or integration tests for no-click first focus and key traversal, followed by Chromium geometry tests for adjacent and edge controls. Every Vitest body SHALL contain `// Arrange`, `// Act`, and `// Assert`.

## Risks / Trade-offs

- Automatic initial focus MAY be surprising to pointer users -> mitigated by assigning only a meaningful spatial target and preserving explicit modal or deep-link focus.
- Inset indicators MAY reduce visible fill space -> mitigated by a 2px-equivalent line and existing symmetric control radii.
- Component shadows MAY conflict with focus shadows -> mitigated by composing the focus layer with the approved pane or control shadow.

## Migration Plan

1. Add failing initialization and focus-geometry tests.
2. Centralize the first-target selection and shared visual recipe.
3. Refactor the smallest set of overflow and scroll-padding rules.
4. Run focused integration tests, then containerized accessibility and geometry proof.

## Open Questions

- None.

