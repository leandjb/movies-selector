# Tasks

## 1. Resource policy and TDD guardrails

- [ ] 1.1 Add failing Vitest unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for limit values, type-safe guard methods, and duplicate-limit detection, then verify the targeted unit command fails as expected.
- [ ] 1.2 Implement the strict-TypeScript `LimitPolicy` and typed errors, then verify the new unit tests pass with the targeted Vitest selector.
- [ ] 1.3 Add a failing repository guard for `AGENTS.md` requirements covering strict TypeScript/OOP UI controllers, bounded data, English, RFC 2119, TDD, and D-pad automation, then verify the guard fails.
- [ ] 1.4 Update `AGENTS.md` to satisfy the new guard and verify the targeted repository-guard test passes.

## 2. Bounded remote reads and cancellation

- [ ] 2.1 Add failing Arrange, Act, Assert unit tests for declared and streamed response byte ceilings, abort behavior, and partial-body rejection, then verify the targeted test fails.
- [ ] 2.2 Implement `BoundedBodyReader` and bounded JSON/text decoding, then verify oversized and accepted-boundary tests pass.
- [ ] 2.3 Add failing tests for stale-request cancellation and single in-flight search scope behavior, then verify the targeted test fails.
- [ ] 2.4 Implement the injectable cancellation scope and verify cancellation, stale-result, and timeout tests pass.
- [ ] 2.5 Migrate metadata JSON reads and affected client tests to the bounded reader, then verify the targeted metadata unit tests pass.

## 3. Bounded storage and vote migration

- [ ] 3.1 Add failing storage tests for nine-entry board caps, invalid string limits, bounded vote maps, and 17-99 to 16 migration, then verify the targeted storage tests fail.
- [ ] 3.2 Implement `StorageNormalizer` and the 1-16/default-4 vote policy, then verify all new storage, vote, and board boundary tests pass.
- [ ] 3.3 Add failing integration tests proving that an incompatible saved budget is migrated, trimmed deterministically, and announced once, then verify the test fails.
- [ ] 3.4 Implement migration notification and wiring, then verify the focused integration suite passes.

## 4. Gist, queue, and input caps

- [ ] 4.1 Add failing tests for 2,048-character direct input, 64 KiB Gist text, 100 parsed references, 20-row Gist pages, and 100-summary caches, then verify the tests fail.
- [ ] 4.2 Enforce the shared limits in Gist/list/link parsing before splitting, regex, mapping, or rendering, then verify the focused import tests pass.
- [ ] 4.3 Add failing queue tests for concurrency, timeout, retry, and stale cancellation reuse, then verify the focused queue tests fail.
- [ ] 4.4 Refactor existing queue and resolver consumers to use centralized values and verify `tests/unit/queue.test.ts` and metadata tests pass.
- [ ] 4.5 Document the resource-limit policy in `PRODUCT.md` and verify repository guard and documentation tests pass.

## 5. System-design synchronization

- [ ] 5.1 Update `DESIGN.md` to describe stateful TypeScript controllers, D-pad-safe component geometry, limits, and the security boundary, then verify design guard tests pass.
- [ ] 5.2 Update `.impeccable/design.json` with the same component/controller contracts and verify its repository consistency test passes.
- [ ] 5.3 Update `.impeccable/config.json` only where the new detector requires an entry, recording a reason, and verify `pnpm build` plus `pnpm exec impeccable detect dist` pass.

## 6. Verification

- [ ] 6.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [ ] 6.2 Run the focused unit and integration selectors for limits, storage, Gists, voting, and metadata and verify all pass.
- [ ] 6.3 Run `pnpm test:unit && pnpm test:integration` and verify the change passes with no human-verification step.
- [ ] 6.4 Run `pnpm exec openspec validate centralize-ui-foundations --strict` and verify the change validates strictly.

## Workflow follow-up

- Archive this change only after its implementation and automated proof are reviewed.
- Apply `redesign-tv-board-ui` next.
