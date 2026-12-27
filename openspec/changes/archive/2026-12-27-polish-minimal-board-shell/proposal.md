# Proposal

## Why

The board does not provide an initial spatial focus target on first visit, so keyboard and TV D-pad input can appear inactive until a pointer click. The shared externally offset focus outline can also be clipped or visually overlap neighboring controls.

## What Changes

- Establish a valid initial focus target before the visitor activates a control.
- Use one complete gold focus recipe with a contrasting separator and enough reserved gutter on all four sides.
- Make focus geometry complete for adjacent controls, carousel edges, command rails, dialogs, and panel boundaries.
- Add failing-first integration and browser automation for initial focus, directional movement, Enter activation, Escape or Back behavior, and focus return.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `spatial-navigation`: initial focus ownership and deterministic first key handling.
- `accessibility`: complete, unclipped focus geometry across TV focus surfaces.
- `visual-theme`: the shared gold focus recipe and focus-gutter treatment.

## Impact

- `src/scripts/board-page.ts` and spatial-focus initialization
- Shared focus styles, layout overflow, and scroll-gutter rules
- Unit, integration, and Chromium accessibility or geometry tests
- `DESIGN.md` and paired Impeccable recipes as references, already reconciled by the predecessor
