# Proposal

## Why

The current board shell still carries a visible footer, a progress-bar budget treatment, a slider-like readiness surface, an unnecessary visual board H1, and an incomplete D-pad path to the winner action. These elements add density, duplicate status, and clip focus around edge-aligned controls.

## What Changes

- **BREAKING**: Remove the entire visible footer, IMDb footer link, Data credits control, and attribution panel; preserve required source, author, and copyright information in `<head>` metadata.
- Remove the visual `Your movie board` H1 and give the board an accessible non-visual name.
- Replace the budget progress bar with one integrated squircle-inspired vote-budget capsule.
- Replace readiness slider styling with two layout-stable states: passive missing-vote text and a focused `Show winner` action.
- Add deterministic D-pad navigation from the board surfaces to the top status bar and winner action.
- Apply complete, unclipped focus geometry to cards, budget, readiness, carousel, command rail, and winner surfaces.
- Preserve vote limits, persistence, readiness timing, winner tally, and all existing domain behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-theme`: remove the footer, redefine budget/readiness composition, and apply the shared Impeccable control recipes.
- `accessibility`: add the board-shell focus graph and complete focus-ring geometry for clipped surfaces.
- `voting`: preserve vote behavior while removing progress-bar presentation and exposing winner readiness through D-pad.

## Impact

This change affects `BaseLayout.astro`, `Navbar.astro`, `BudgetControl.astro`, board shell markup, board page rendering and key handling, topbar view-model consumers, CSS recipes, Impeccable detector fixtures, metadata tests, and unit/integration/a11y coverage. It SHALL begin only after `update-interface-reference-contracts` is complete.
