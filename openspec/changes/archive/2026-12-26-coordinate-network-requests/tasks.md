# Tasks

## 1. Coordinator behavior

- [x] 1.1 Add failing unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for the global concurrency ceiling, priority ordering, bounded aging, deduplication, session cache, invalidation, cancellation, timeout, retry, and stale-result rejection, then run the focused tests and observe the intended failures.
- [x] 1.2 Implement the injected strict-TypeScript coordinator and central request contracts; verify the coordinator unit tests pass without changing numeric limits outside `LimitPolicy`.
- [x] 1.3 Add a focused test that inventories application network call sites and fails when a runtime fetch bypasses the coordinator; run it and verify the expected bypasses before migration.

## 2. Board and metadata migration

- [x] 2.1 Add failing integration coverage for mixed board hydration jobs reaching exactly the global ceiling, then run it and observe the failure.
- [x] 2.2 Migrate hydration, enrichment, direct title resolution, and fallback transport work to the coordinator; verify focused queue and metadata integration tests pass.
- [x] 2.3 Preserve request pacing, in-flight deduplication, cache behavior, 10-second timeouts, one retry, 512 KiB bodies, and the four-request movie budget; verify the corresponding unit and network guard tests pass.

## 3. Search, Details, and watch migration

- [x] 3.1 Add failing tests that overlap title search with board hydration and verify the combined peak never exceeds the global ceiling.
- [x] 3.2 Migrate title search and result identity resolution through the coordinator; verify stale query, duplicate selection, timeout, and retry tests pass.
- [x] 3.3 Add failing tests that switch Details movies and countries while requests are active; verify the old responses cannot paint storage or UI.
- [x] 3.4 Migrate full Details, region, and provider work through the coordinator; verify focused side-panel and watch tests pass.

## 4. Documentation and guards

- [x] 4.1 Update reference architecture text to show the single global coordinator and its priority/cancellation boundaries; verify documentation guards pass.
- [x] 4.2 Add repository test coverage for every network consumer without duplicating module or endpoint limits; verify `pnpm test:unit` passes.

## 5. Integration verification

- [x] 5.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 5.2 Run the focused coordinator, metadata, search, Details, and watch selectors and verify they pass.
- [x] 5.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify all levels pass.
- [x] 5.4 Run `pnpm exec openspec validate coordinate-network-requests --strict` and verify strict validation passes.

## Workflow follow-up

- Apply after `update-reference-contracts` and before `complete-details-sidepanel`, `stabilize-title-search`, and `seed-prequel-trilogy`.
- Apply `polish-tv-board-shell` independently after `update-reference-contracts`.
