# Tasks

## 1. Seed identity and storage tests

- [x] 1.1 Add deterministic fixtures for Episode I `tt0120915`/1893, Episode II `tt0121765`/1894, and Episode III `tt0121766`/1895, then verify automated source-shape tests accept exactly the pinned movie identities and reject mismatches.
- [x] 1.2 Add failing unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for first-visit seed detection, bounded marker parsing, existing board preservation, malformed board preservation, Clear all no-reseed, Remove no-reseed, and storage-unavailable behavior; run the focused tests and observe the intended failures.
- [x] 1.3 Add a failing storage-size test for the marker plus three loading and hydrated board records; run it and verify the new records remain below the central payload ceiling.

## 2. Seed boot behavior

- [x] 2.1 Implement bounded seed-marker storage helpers and update the storage key guard; verify storage unit tests pass.
- [x] 2.2 Implement atomic insertion of the three loading cards in episode order before any fetch starts; verify first-render integration tests pass.
- [x] 2.3 Preserve existing boards, malformed keys, and explicit empty state without reseeding; verify Clear/Remove/reload integration tests pass.

## 3. Hydration and fallback

- [x] 3.1 Add failing integration tests for independent TMDB success, IMDb fallback, mixed success/failure, keyless behavior, retry behavior, and exact request count through the global coordinator; run them and observe the failures.
- [x] 3.2 Hydrate all three cards through the normal TMDB-first resolver and coordinator; verify the peak, deduplication, timeout, and fallback tests pass.
- [x] 3.3 Keep full Details, cast, providers, and payloads session-only; verify persisted board fixtures contain only bounded card fields.

## 4. Voting, panel, and accessibility

- [x] 4.1 Add failing voting tests with the three seeded cards for zero initial allocation, mixed votes, tie behavior, Remove, Clear all, and readiness transition; run the focused tests and observe the failures.
- [x] 4.2 Add failing side-panel tests that select each seeded card, verify its own movie and provider state, and confirm stale responses do not cross card boundaries; run them and observe the failures.
- [x] 4.3 Add failing Chromium keyboard and a11y tests for loading, ready, failed seed cards, D-pad selection, Enter to Details, focus retention, and first-visit contrast; run them and observe the failures.
- [x] 4.4 Wire the seeded cards into normal render/vote/panel controllers without seed-specific UI branches; verify all focused voting, panel, and a11y tests pass.

## 5. Reference and fixture updates

- [x] 5.1 Update `PRODUCT.md`, `README.md`, and design/test-state references from `first visit empty` to `first visit seeded` while preserving intentional empty-state scenarios; verify documentation guards pass.
- [x] 5.2 Add deterministic MSW/a11y fixtures for the three movies and country-specific CO, MX, ES, RU, and AR provider responses without hardcoding real provider availability in runtime code; verify fixture and network guard tests pass.

## 6. Integration verification

- [x] 6.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 6.2 Run focused storage, board, hydration, voting, Details, country, and a11y selectors and verify they pass.
- [x] 6.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify all levels pass.
- [x] 6.4 Run `pnpm build && pnpm exec impeccable detect dist` and verify the seeded UI and design remain clean.
- [x] 6.5 Run `pnpm exec openspec validate seed-prequel-trilogy --strict` and verify strict validation passes.

## Workflow follow-up

- Apply after `polish-tv-board-shell`, `coordinate-network-requests`, and `complete-details-sidepanel`.
- Complete before `prune-obsolete-tests`.
