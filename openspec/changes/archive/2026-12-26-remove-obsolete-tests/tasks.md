# Tasks

## 1. Prerequisite and inventory

- [x] 1.1 Verify the four predecessor changes are complete and their focused suites pass, then record each change name and proving command before cleanup starts.
- [x] 1.2 Build a requirement-to-test inventory for unit, integration, accessibility, and repository guards, and verify every active scenario still has at least one automated test.
- [x] 1.3 Mark candidate tests as duplicate, obsolete, retained, replace, or unresolved, and verify no candidate is removed without evidence.

## 2. AAA and cleanup guardrails

- [x] 2.1 Add a failing repository-guard test that requires explicit `// Arrange`, `// Act`, and `// Assert` comments in every touched Vitest test body, then verify the guard fails.
- [x] 2.2 Add the AAA guard and verify current touched tests fail or pass deterministically without a manual review step.
- [x] 2.3 Update `AGENTS.md` with final obsolete-test cleanup rules and verify the repository guard passes.

## 3. Unit-test cleanup

- [x] 3.1 Remove or consolidate duplicate unit tests only after linking each removal to a retained requirement proof, then verify `pnpm test:unit` passes.
- [x] 3.2 Rewrite obsolete 99-budget, old storage-size, and duplicated validation assertions to the new 16/limit contracts, then verify the focused unit selectors pass.
- [x] 3.3 Consolidate safe helper/fixture duplication without changing test scenarios, then verify the full unit project passes.

## 4. Integration-test cleanup

- [x] 4.1 Remove old vertical-grid, hero-control, repeated card-vote, per-card link badge, and confirmation-modal assertions, then verify `pnpm test:integration` passes.
- [x] 4.2 Retain or replace Gist, title-search, Details panel, country, provider, Remove, Clear all, and migration coverage, then verify every corresponding focused selector passes.
- [x] 4.3 Consolidate shared page/network fixtures only when each scenario remains distinct, then verify the full integration project passes.

## 5. Accessibility-test cleanup

- [x] 5.1 Remove obsolete 3/2/1 grid geometry assertions and replace them with carousel, side-panel reflow, pattern contrast, and D-pad focus proof, then verify `pnpm test:a11y` passes.
- [x] 5.2 Remove obsolete click-only flows while retaining one automated keyboard/D-pad proof for every modal, panel, rail, and destructive action, then verify the focused accessibility suite passes.
- [x] 5.3 Verify reduced motion, reduced transparency, glass blur, focus contrast, and no-hover states still have retained automated coverage.

## 6. Final verification

- [x] 6.1 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify the complete Vitest suite passes.
- [x] 6.2 Run `pnpm exec astro check && pnpm build` and verify strict TypeScript and production build pass.
- [x] 6.3 Run `pnpm exec impeccable detect dist` and verify the detector is clean.
- [x] 6.4 Verify the source diff contains no runtime behavior changes unless they were explicitly moved to a predecessor or new change.
- [x] 6.5 Run `pnpm exec openspec validate remove-obsolete-tests --strict` and verify the change validates strictly.

## Workflow follow-up

- Apply this change last, after `centralize-ui-foundations`, `redesign-tv-board-ui`, `add-title-search`, and `add-details-watch-panel`.
- Archive the predecessor changes and this cleanup only after review and all automated gates pass.
