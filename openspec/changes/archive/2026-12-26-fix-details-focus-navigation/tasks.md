# Tasks

## 1. Focus Hierarchy Red Tests

- [x] 1.1 Add failing Arrange/Act/Assert unit tests for Tab to body entry, body exit by Up-at-top/Left/Right, one-level Back/Escape, and second-level panel close; run the focused tests and observe failure.
- [x] 1.2 Add failing integration and browser tests for Watch and Links control traversal, About scroll, active-control visibility, country-popover Back priority, and focus return to the latest card; run them and observe failure.
- [x] 1.3 Add a failing test that proves a consumed internal Back/Escape event SHALL NOT reach the document-level close listener; the test SHALL demonstrate the current race.

## 2. Focus Level State

- [x] 2.1 Implement explicit tab/body/control focus-level state in the Details controller; unit tests SHALL prove entry and upward transitions.
- [x] 2.2 Implement Up-at-top, Left/Right, and Back/Escape body exits; integration tests SHALL prove the panel stays open and focus returns to the active tab.
- [x] 2.3 Preserve the selected tab and optional body scroll position when focus returns; keyboard/browser tests SHALL prove no selected-tab or selected-card regression.

## 3. Actionable Body Navigation

- [x] 3.1 Derive visible enabled controls from the active Watch or Links body at navigation time; unit tests SHALL prove hidden and disabled controls are excluded.
- [x] 3.2 Implement Up/Down control traversal and `scrollIntoView` behavior; browser tests SHALL prove country, Retry, providers, Trailer, TMDB, and IMDb remain visible and reachable.
- [x] 3.3 Keep static About Up/Down as internal scroll and prove board scrolling is unchanged; integration and browser tests SHALL pass.

## 4. Event Ownership and Recovery

- [x] 4.1 Narrow or remove the conflicting document-level panel-close handling and consume internal Back/Escape events; the event-isolation tests SHALL pass.
- [x] 4.2 Integrate country-popover cancellation ahead of Details body navigation; focus tests SHALL prove Back closes only the popover first.
- [x] 4.3 Add hidden D-pad guidance and focus-return copy where needed; axe, contrast, and keyboard tests SHALL pass.
- [x] 4.4 Update `DESIGN.md` and panel interaction documentation; the related design and DOM-contract tests SHALL pass.

## 5. Integration Verification

- [x] 5.1 Run focused unit tests, `pnpm test:integration`, `pnpm test:a11y`, `pnpm exec astro check`, `pnpm build`, and `pnpm exec impeccable detect dist`; every command SHALL pass.
- [x] 5.2 Run `pnpm exec openspec validate fix-details-focus-navigation --strict`; the change SHALL validate with no strict errors.

## Workflow follow-up

- Apply this change with the country-selector change reviewed for compatible Back/Escape ownership.
- Archive and sync the completed interaction changes after implementation verification.
