# Tasks

## 1. Carousel and spatial focus model

- [ ] 1.1 Add failing Vitest unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for stable selection, carousel boundaries, visible-count calculation, and D-pad zone transitions, then verify the targeted tests fail.
- [ ] 1.2 Implement `CarouselController` and `SpatialFocusController` with injected dependencies, then verify the new unit tests pass.
- [ ] 1.3 Add failing integration tests for Left/Right card selection, Up/Down zone movement, Enter, Back/Escape, and focus return, then verify the focused integration suite fails.
- [ ] 1.4 Wire the controllers into the board page and verify the focused keyboard/D-pad integration tests pass.

## 2. Astro shell, sticky rails, and poster-first cards

- [ ] 2.1 Add failing rendering tests for the top status bar, three-zone bottom rail, poster-first card, and absent repeated vote counter/link badges, then verify the tests fail.
- [ ] 2.2 Replace the hero control column and vertical grid with Astro `BoardShell`, `MovieCard`, and `CommandRail` component shells, then verify the rendering tests pass.
- [ ] 2.3 Add failing geometry tests for equal card height, equal gaps, 3-card default, up-to-5-card ultrawide behavior, and sticky rail alignment, then verify the a11y geometry tests fail.
- [ ] 2.4 Implement horizontal sizing/reflow styles and controller binding, then verify the geometry tests and `pnpm build` pass.
- [ ] 2.5 Update `DESIGN.md` and `.impeccable/design.json` with the new shell, rail, and card recipes, then verify their consistency tests pass.

## 3. Selected-card action rail

- [ ] 3.1 Add failing tests for selected-card binding of Details, decrement, increment, count, and Remove, then verify the focused unit/integration tests fail.
- [ ] 3.2 Implement `CommandRailController` and selected-card state updates, then verify the action rail targets only the selected movie.
- [ ] 3.3 Add failing tests for immediate Remove, vote release, next-card focus, last-card focus, and persistence, then verify the tests fail.
- [ ] 3.4 Implement immediate Remove and valid focus recovery, then verify the focused persistence and keyboard tests pass.
- [ ] 3.5 Add failing tests for immediate red Clear all, empty-board state, focus to Add, and storage clearing, then verify the tests fail.
- [ ] 3.6 Remove the Clear all confirmation flow, implement immediate Clear all, and verify the clear/reset tests pass.

## 4. Dialog framework and D-pad behavior

- [ ] 4.1 Add failing class-controller tests for dialog screens, focus trap, Back-to-previous-screen, and focus return, then verify the tests fail.
- [ ] 4.2 Refactor the existing modal helper into `BoardDialogController` and reusable Astro dialog shells, then verify unit and integration focus tests pass.
- [ ] 4.3 Add failing integration tests for Add, Vote Budget, Clear, and Winner surfaces that use one vertical list or one horizontal action row, then verify the tests fail.
- [ ] 4.4 Implement the D-pad-compatible dialog layouts and verify the focused integration tests and axe matrix pass.
- [ ] 4.5 Update dialog recipes in `DESIGN.md` and `.impeccable/design.json`, then verify detector and design-token guard tests pass.

## 5. Original Octagon-inspired SVG pattern

- [ ] 5.1 Add failing unit/a11y tests for a local decorative SVG pattern, no user-controlled markup, static rendering, and reduced-transparency behavior, then verify the tests fail.
- [ ] 5.2 Add the original local SVG pattern and orange-gradient treatment with one reusable symbol, then verify the tests pass.
- [ ] 5.3 Add pixel-sampled contrast tests for the brightest pattern/ground combination under every text-bearing pane, then verify they pass.
- [ ] 5.4 Document the pattern provenance and original adaptation in `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json`, then verify repository and detector guards pass.

## 6. Landscape and accessibility verification

- [ ] 6.1 Add failing Playwright tests for 16:9 two-card Details reflow, 21:9 three-to-five-card capacity, and portrait rotate state, then verify the tests fail.
- [ ] 6.2 Implement responsive carousel capacity and Details reflow hooks, then verify the Playwright geometry tests pass.
- [ ] 6.3 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [ ] 6.4 Run `pnpm test:integration && pnpm test:a11y` and verify all affected interaction, contrast, focus, and theme tests pass.
- [ ] 6.5 Run `pnpm build && pnpm exec impeccable detect dist` and verify the built design detector is clean.
- [ ] 6.6 Run `pnpm exec openspec validate redesign-tv-board-ui --strict` and verify the change validates strictly.

## Workflow follow-up

- Apply this change after `centralize-ui-foundations`.
- Apply `add-title-search` and `add-details-watch-panel` after this shell is verified.
