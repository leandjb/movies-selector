# Tasks

## 1. Readiness and shell tests

- [x] 1.1 Add failing unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for passive remaining-votes state, complete winner state, return from complete to incomplete, fixed-width layout data, and English pluralization; run the focused topbar tests and observe the intended failures.
- [x] 1.2 Add failing integration tests for one sticky status bar, no competing glass footer, text-only brand/score/fallback artwork, and the compact footer copy; run the focused render tests and observe the failures.
- [x] 1.3 Add failing keyboard and geometry tests for D-pad reachability, Enter activation only when ready, focus stability on the last vote, large TV controls, and 16:9/ultrawide layout; run them and observe the failures.

## 2. Readiness state

- [x] 2.1 Refactor the topbar state model to expose passive `X votes left` and actionable `Show winner` states; verify all readiness unit tests pass.
- [x] 2.2 Implement the fixed-width slider-like readiness component without switch semantics, emoji, or click behavior in the incomplete state; verify focused integration tests pass.
- [x] 2.3 Wire vote, budget, card-failure, removal, and clear updates to the readiness component; verify focused voting integration tests pass.

## 3. Shell and typography

- [x] 3.1 Recompose the Astro board shell around one sticky status bar and retain the command rail as the selected-movie action surface; verify DOM-contract and render-smoke tests pass.
- [x] 3.2 Remove app-authored emoji from brand, winner action, score, and fallback poster; verify the reference no-emoji guard and render tests pass.
- [x] 3.3 Apply the larger primary, secondary, tab, compact, and Close scale while preserving shared radii and visible focus; verify layout and keyboard geometry tests pass.
- [x] 3.4 Replace the large glass footer with compact English disclaimer and credit text; verify render, contrast, and detector tests pass.

## 4. Accessibility and design verification

- [x] 4.1 Add Chromium coverage for readiness contrast, focus order, last-vote live announcement, complete-state Enter activation, and reduced motion; run `pnpm test:a11y` and observe the intended failures before implementation is complete.
- [x] 4.2 Update `DESIGN.md` and `.impeccable/design.json` with the readiness component, larger controls, one-bar layout, text-only rule, and compact footer; verify design-doc and immaculate detector guards pass.
- [x] 4.3 Run `pnpm exec impeccable detect dist` after a build and verify no unexplained findings.

## 5. Integration verification

- [x] 5.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 5.2 Run focused topbar, voting, shell, keyboard, contrast, and no-emoji selectors and verify they pass.
- [x] 5.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify all levels pass.
- [x] 5.4 Run `pnpm build` and verify the static output renders under the configured base path.
- [x] 5.5 Run `pnpm exec openspec validate polish-tv-board-shell --strict` and verify strict validation passes.

## Workflow follow-up

- Apply after `update-reference-contracts`.
- Apply before or in parallel with the independent `coordinate-network-requests` work.
- Complete before `complete-details-sidepanel`.
