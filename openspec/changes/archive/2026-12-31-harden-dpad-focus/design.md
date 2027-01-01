# Design

## Context

See `proposal.md`. In the current implementation:

- In `DetailsPanelController.handleTabKey`, Left and Right switch tabs with wraparound, Down enters the body, and Up is unhandled.
- `BoardDialog` (Add movies) clamps Up and Down inside choice groups.
- `createModal` (Show winner and Erase everything) handles only Escape and Tab.
- The board-level handlers ignore events whose target is inside `.details-panel` or `[role=dialog]`, and they do nothing when the active element is `<body>`.
- `openClearDialog()` focuses the Erase button first.

After `refine-details-panel`, the Details header row is `[Watch][About] (x)`.

## Goals / Non-Goals

**Goals:**
- One consistent rule for reaching Close.
- A provable "never obscured" invariant.
- A global safety net for lost focus that never performs an action.

**Non-Goals:**
- New keyboard shortcuts.
- Changes to tab, body, or control semantics already specified.
- The mobile flip surface. `add-portrait-mobile-feed` adopts these rules for the card back.

## Decisions

### D1. Close routes

```
  DETAILS                                  DIALOGS (Add, Erase, Winner)
        Up (from any tab)                        Up (from the first control)
   [Watch] <-> [About] --Right--> (x)        [first control] -------> (x)
      ^            ^                  |             ^                  |
      +------------+---- Down / Left -+             +------ Down ------+
```

Tab wraparound with Left and Right between Watch and About is replaced by these linear moves:
- Left from Watch: stays on Watch;
- Right from Watch: About;
- Right from About: Close;
- Left from About: Watch.

This change modifies the `accessibility` requirement "Two-tab Details navigation is spatially explicit" to match, so the spec and the controller agree.

### D2. Obscured-focus sweep

`tests/a11y/focus-obscured.test.ts` drives each surface with D-pad keys. After every key it evaluates `document.elementFromPoint` at the center and at four corners inset 2px. Every result must equal the active element or be contained by it.

Fixing a failure means making the owning scroll container reveal the element with `scrollIntoView({ block: "nearest" })` plus `scroll-padding` equal to any fixed overlap. It never means shrinking focus rings.

### D3. Focus recovery controller

`FocusRecoveryController` (strict TypeScript class, injected `document`) listens for `keydown` in the capture phase. It acts only when `document.activeElement` is `<body>` or `null`. It resolves the target in a fixed priority order:

1. open Erase dialog → Cancel;
2. open Show winner → Close;
3. open Add → first focusable element of the visible screen;
4. open Details → active tab;
5. selected card;
6. Add movies.

It calls `preventDefault()` so the key never activates anything, then focuses the target.

### D4. Erase dialog initial focus (recorded assumption)

The owner decided during exploration that recovery inside the Erase dialog lands on Cancel, never on Erase. Initial focus follows the same reasoning and moves from Erase to Cancel. Only the starting focus changes; the destructive action keeps its confirmation.

## Risks / Trade-offs

- **[Risk] Capture-phase recovery could intercept keys meant for text inputs.** → It acts only when no element holds focus, and inputs always hold focus while editing.
- **[Risk] Changing tab wraparound may break existing keyboard tests.** → The affected tests are updated in the same task as the controller change, with the old expectation removed explicitly.
- **[Trade-off] The obscured sweep lengthens the accessibility suite.** → It reuses the geometry matrix sessions.
