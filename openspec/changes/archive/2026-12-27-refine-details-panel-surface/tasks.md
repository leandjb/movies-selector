# Tasks

## 1. Encode Failing Details Geometry

- [x] 1.1 Add an AAA integration scenario proving the explicit workspace open state and selected-card retention; run `pnpm test:integration -- spatial-navigation.test.ts watch-panel.test.ts` and observe the intended failure.
- [x] 1.2 Add Chromium scenarios for **Details opens at 16:9 Full HD**, **Details opens at 1800p or 4K**, and **Details closes**; run `docker compose run --rm browser-test` and observe the placement or overlap failure.
- [x] 1.3 Add browser geometry coverage for the last selected card and the panel boundary; verify the pre-implementation run proves a missing non-overlap contract.

## 2. Establish Selector-Independent Layout

- [x] 2.1 Add and remove an explicit workspace Details state at the existing panel lifecycle boundaries; verify the state integration tests pass.
- [x] 2.2 Replace relational-selector dependence with direct workspace-state CSS; verify `pnpm test:integration -- spatial-navigation.test.ts` and focused unit geometry guards pass.

## 3. Reflow and Restore Selection

- [x] 3.1 Calculate visible cards from the allocated post-layout carousel width without double-reserving panel space; verify unit carousel tests pass at Full HD, 1800p, and 4K input widths.
- [x] 3.2 Restore the selected card's horizontal visibility after reflow without changing insertion order; verify integration tests and the browser rectangle tests pass.
- [x] 3.3 Preserve Enter, Escape, Back, tab, body, and source focus behavior during open, close, and reflow; verify `docker compose run --rm browser-test` passes.

## 4. Verify the Details Change

- [x] 4.1 Run `pnpm exec astro check` and `pnpm build`; verify both commands pass.
- [x] 4.2 Run `pnpm test:unit`, `pnpm test:integration`, and `docker compose run --rm browser-test`; verify all levels pass.
- [x] 4.3 Run `pnpm exec openspec validate refine-details-panel-surface --strict` and verify the change passes strict validation.

