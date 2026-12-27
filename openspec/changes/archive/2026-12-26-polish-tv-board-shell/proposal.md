# Proposal

## Why

The page currently has two competing sticky status surfaces, undersized text controls, emoji decoration, and a winner action that appears before it is usable. The approved TV direction needs one clear status hierarchy, larger text-first actions, and a stateful readiness control.

## What Changes

- Replace the separate glass header and board status pane with one sticky status bar.
- Move the board count, voter control, and vote-readiness control into that bar.
- Replace `Show winner` with an automatic slider-like readiness state: `X votes left` while incomplete and a gold `Show winner` action when complete.
- Keep the readiness state non-interactive until the full budget is allocated; it SHALL NOT be exposed as a user-toggle switch.
- Enlarge primary, secondary, tab, compact, and Close controls for TV readability while preserving focus geometry.
- Replace app-authored emoji and decorative glyphs with English text and typography.
- Reduce the footer to compact text in the lower corner without a large glass pane.
- Keep all action copy in English and use short, plain language.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-theme`: The visual contract SHALL define one sticky status bar, larger text-first TV controls, a compact footer, consistent Close placement, and no application-authored emoji.
- `voting`: The vote-readiness control SHALL move from a passive remaining-votes state to an actionable winner state only after the full budget is allocated.
- `accessibility`: The readiness state SHALL keep a deterministic keyboard/D-pad path, live announcement, focus return, contrast, and reduced-motion behavior.

## Impact

- `src/components/Navbar.astro`, `BoardShell.astro`, `CommandRail.astro`, `BaseLayout.astro`, `Attribution.astro`, and related styles.
- `src/lib/topbar.ts` and board-page rendering/focus coordination.
- Design recipes and detector expectations.
- Integration, unit, and Chromium accessibility suites for state transition, copy, layout, focus, contrast, and motion.
