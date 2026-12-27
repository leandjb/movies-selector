# Proposal

## Why

The current vertically scrolling grid and hero control column do not provide a comfortable full-screen flow for PC, 16:9 TV, or 21:9 TV navigation without a pointer. A symmetric command shell, horizontal carousel, and consistent D-pad focus model are needed before title search and the Details side panel can be integrated coherently.

## What Changes

- Replace the vertical board grid with a horizontal, non-autoplaying carousel optimized for landscape PC and TV viewports.
- Show three poster-first cards by default and up to five when the available width permits, with at least two cards retained beside an open Details panel.
- Introduce a sticky top status bar and a symmetric three-zone bottom action rail.
- Move card vote controls, Details, and Remove into the selected-card action zone; move Add and Clear all into board-level zones.
- Add D-pad and keyboard spatial navigation through cards, bars, dialogs, and panels with deterministic focus return.
- Make destructive controls red while preserving the same geometry as non-destructive controls.
- Remove confirmation from `Clear all`; Remove and Clear all SHALL execute immediately, announce the result, and restore focus to a valid target.
- Replace the repeated badges and vote line on cards with poster, title, year, score, and selection state.
- Add a local, original, Octagon-inspired SVG line pattern over the orange gradient, with low opacity, thick lines, static rendering, and reduced-transparency handling.
- Use Astro components backed by strict-TypeScript class controllers for the carousel, spatial focus groups, dialogs, and command rail.
- Add Vitest integration and Playwright accessibility tests with Arrange, Act, Assert structure for keyboard and D-pad navigation.
- **BREAKING:** The existing hero tool column and vertical 3/2/1 board grid SHALL be replaced for the landscape-first experience.
- **BREAKING:** Clear all SHALL no longer open a confirmation dialog.

## Capabilities

### New Capabilities
- `spatial-navigation`: Consistent keyboard and D-pad focus movement across the carousel, bars, dialogs, and panels.

### Modified Capabilities
- `visual-theme`: The board layout, sticky bars, card geometry, destructive controls, and original SVG pattern SHALL change.
- `accessibility`: Keyboard, D-pad, focus return, no-hover operation, contrast, and TV-safe control sizing SHALL be specified.
- `shortlist-import`: Add, Gist import, Remove, and Clear all controls SHALL move into the new command shell.
- `voting`: Vote controls and counters SHALL live in the selected-card action rail rather than repeated on every card.

## Impact

This change SHALL affect `src/components/`, `src/layouts/`, `src/pages/index.astro`, `src/scripts/`, `src/styles/`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and unit, integration, and accessibility tests. It SHALL preserve the static Astro architecture, no framework runtime, TMDB/IMDb data behavior, and local persistence.
