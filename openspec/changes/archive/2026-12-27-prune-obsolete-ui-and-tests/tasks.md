# Tasks

## 1. Verify Cleanup Prerequisites

- [x] 1.1 Verify `update-interface-reference-contracts`, `polish-minimal-board-shell`, `simplify-add-dialog-controls`, and `refine-details-panel-surface` are complete and strict-valid; run all four `pnpm exec openspec validate <name> --strict` commands and stop if any predecessor fails.
- [x] 1.2 Run `pnpm test:unit`, `pnpm test:integration`, and `docker compose run --rm browser-test` before cleanup; record count and duration evidence for all three levels.

## 2. Build the Coverage Inventory

- [x] 2.1 Add or update AAA-formatted inventory tests that map every active scenario to retained unit, integration, or accessibility locations; run `pnpm test:unit -- spec-coverage.test.ts` and observe failures for any missing or stale alias.
- [x] 2.2 Reconcile valid aliases and explicit replacement links until `pnpm test:unit -- spec-coverage.test.ts` passes without dropping any active scenario.
- [x] 2.3 Produce a removal candidate list in which every candidate names its active replacement or the approved removed requirement; verify the inventory reports no candidate lacking evidence.

## 3. Remove Obsolete Coverage and UI

- [x] 3.1 Remove or consolidate only the tests named by the completed inventory; verify every retained or rewritten Vitest test still has Arrange-Act-Assert comments.
- [x] 3.2 Remove obsolete styles, selectors, or component branches only when their active output has replacement proof; verify `pnpm test:integration` passes after each focused removal.
- [x] 3.3 Separate any newly exposed runtime defect into its own or an earlier behavior change instead of fixing it inside cleanup; verify cleanup tasks contain no behavior change not covered by a predecessor.

## 4. Verify Final Cleanup

- [x] 4.1 Run the requirement-to-test inventory and verify it reports no missing scenario, stale alias, or uncovered removal.
- [x] 4.2 Run `pnpm exec astro check`, `pnpm build`, and `pnpm exec impeccable detect dist`; verify all commands pass.
- [x] 4.3 Run `pnpm test:unit`, `pnpm test:integration`, and `docker compose run --rm browser-test`; verify every level remains green and active coverage is unchanged or increased.
- [x] 4.4 Compare pre-cleanup and post-cleanup counts and durations and verify no suite gains unrelated duplicate fixture work.
- [x] 4.5 Run `pnpm exec openspec validate prune-obsolete-ui-and-tests --strict` and verify strict validation passes.
