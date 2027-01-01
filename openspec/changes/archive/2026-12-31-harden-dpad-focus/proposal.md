# Proposal

## Why

Three focus defects make D-pad and keyboard use unreliable:

- **Close controls are unreachable by D-pad.** The Details model has three levels (tab, body, control) with no route to `#details-close`, and Up from a tab does nothing. The Add dialog clamps Up at its first choice. The "Erase everything?" dialog ignores arrows. The spec already says that a D-pad visitor activates Close, but no surface proves it.
- **Focus can be hidden.** Measured at 1920x1080, 1366x768, and 844x390, the source action receives focus while the sticky rail paints over it. Pressing Down from there does nothing, so focus appears to vanish. This fails WCAG 2.2 success criterion 2.4.11 (Focus Not Obscured, Minimum), level AA.
- **Lost focus cannot be recovered.** When a focused element is removed, focus falls to `<body>` and no key handler recovers it without a pointer.

Separately, the `shortlist-import` spec says Clear all erases immediately without confirmation. The shipped dialog asks for confirmation, and the owner chose to keep it.

## What Changes

- **Close is reachable on every surface.** Up from the first navigation level moves to Close on Details, Add movies, "Erase everything?", and Show winner. In Details, Right from the About tab also reaches Close. Down or Left from Close returns to the first level. Enter or Back on Close closes the surface and returns focus to its origin.
- **Focus is never obscured.** A focused element SHALL never be covered, fully or partly, by the top bar, the rail, or another surface. A Chromium sweep proves this on every surface with `elementFromPoint` at the element's center and four corners.
- **Lost focus recovers on the next key.** When focus is on `<body>`, the next arrow or Enter only places focus, without activating anything:

  | Context | Focus moves to |
  |---|---|
  | Details open | the active tab |
  | Add movies open | the first control of the current screen |
  | Show winner open | Close |
  | "Erase everything?" open | Cancel |
  | otherwise | the selected card, or Add movies on an empty board |

- **Clear all keeps its confirmation dialog.** The dialog opens with focus on Cancel. The stale "immediate" definitions are corrected in `shortlist-import` and `DESIGN.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `accessibility`: new requirements for D-pad Close reachability, unobscured focus, and focus recovery. The two-tab navigation requirement now includes the move from About to Close.
- `shortlist-import`: Clear all requires confirmation, with Cancel as the initial focus.

## Impact

- `src/scripts/details-panel-controller.ts`, `src/scripts/board-dialog.ts`, `src/scripts/modal.ts`, `src/scripts/board-page.ts`, and a new `src/scripts/focus-recovery.ts` controller.
- `DESIGN.md`, `.impeccable/design.json`.
- Tests:
  - unit tests for each controller;
  - jsdom integration tests per surface;
  - a Chromium obscured-focus sweep in `browser-test`;
  - a Chromium 79 journey through `e2e-legacy`.
