# Proposal

## Why

The board shell currently uses separate width rules, a vote-budget dialog, wrapping control groups, a fixed-height Details panel, and an overly verbose footer. These decisions make the top and bottom rails diverge across PC, TV ultrawide, and Mobile landscape viewports and make the primary voting state harder to understand.

## What Changes

- The board SHALL align the top sticky bar and bottom command rail to one shared width and one centered three-region grid (`1fr / 2fr / 1fr`), with no wrapped controls.
- PC, TV, and ultrawide actions SHALL show an icon and English label; Mobile landscape actions SHALL keep their accessible names while showing only the icon when space is constrained.
- The vote-budget controls SHALL move into the top bar, and the `VoteBudgetModal` SHALL be removed.
- The readiness region SHALL keep fixed dimensions and SHALL show a passive remaining-votes chip until the budget is complete, then SHALL show a primary `Show winner` button.
- `Add movies` SHALL use the same yellow primary treatment as `Show winner` and SHALL be disabled at 9 of 9 cards.
- Vote stepper controls SHALL use a 64x56px desktop/TV target and at least a 48x48px Mobile landscape target.
- Movie cards SHALL keep the full `2 / 3` poster on PC and TV, while Mobile landscape SHALL use a `16 / 7` crop so title, year, and score remain visible.
- The Details panel outer height SHALL stretch to the rendered movie-card height at every supported landscape viewport while only its active body scrolls.
- Dialogs SHALL share responsive sizing rules: 40rem on PC, up to 45rem on ultrawide, and near-viewport width with bounded internal scroll on Mobile landscape.
- The footer SHALL remain one non-glass row below the bottom bar with `Add movies. Cast votes. Reveal the winner.` on the left, TMDB/IMDb marks in the center, and `Developed by @leandjb · © 2026 · All rights reserved.` on the right.
- Full TMDB attribution and fallback transport disclosure SHALL remain available through a discreet `Data credits` control instead of competing with the main board UI.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `visual-theme`: Define the shared sticky-rail grid, responsive card crop, equal card/Details height, dialog geometry, button hierarchy, footer layout, and icon-only compact mode.
- `voting`: Move vote-budget ownership into the top bar and define the fixed remaining-votes-to-winner transition.
- `shortlist-import`: Disable the board Add action at the nine-card capacity while preserving the current import pipeline and full-board recovery.
- `accessibility`: Require one-row geometry, icon-only accessible names, keyboard/D-pad parity, visible focus, and contrast for PC, TV ultrawide, and Mobile landscape.

## Impact

- `src/components/Navbar.astro`, `BoardShell.astro`, `CommandRail.astro`, `VoteBudgetModal.astro`, `BaseLayout.astro`, `Attribution.astro`, `MovieCard.astro`, and Details panel markup.
- `src/scripts/board-page.ts`, command rail, carousel, and modal focus coordination.
- `src/styles/layout.css`, `components.css`, tokens or design metadata only where the approved recipes require paired documentation updates.
- Unit, integration, and Chromium accessibility suites for geometry, state transitions, keyboard/D-pad use, contrast, mobile landscape cropping, footer copy, and detector coverage.
