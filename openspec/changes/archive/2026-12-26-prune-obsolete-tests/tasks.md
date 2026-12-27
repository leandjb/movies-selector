# Tasks

## 1. Cleanup prerequisites and baseline

- [x] 1.1 Verify every predecessor change is complete and validated before any removal; run `pnpm exec openspec list --json` and the predecessor strict validation commands and fail the cleanup if any artifact or apply task is incomplete.
- [x] 1.2 Run the complete `pnpm test` suite as the pre-cleanup baseline and record unit, integration, and a11y pass status from automated output.
- [x] 1.3 Record pre-cleanup test counts and command durations per level through the automated test-maintenance helper; verify the report is generated without manual input.

## 2. Inventory guard

- [x] 2.1 Add failing tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for active scenario mapping, missing replacement detection, redundant-level detection, obsolete candidate classification, and per-level count/duration comparison; run them and observe the intended failures.
- [x] 2.2 Implement the requirement-to-test inventory from active main and delta spec scenarios to test titles and files; verify every active scenario has at least one automated test.
- [x] 2.3 Produce the obsolete-candidate report with a linked replacement for each independent Details route, old shell, old empty-first-visit, old country-locale, row-only search, and emoji-dependent assertion; verify the inventory contains no unlinked removal.

## 3. Obsolete route and shell cleanup

- [x] 3.1 Remove or consolidate independent `/movie/` UI tests only after equivalent side-panel and redirect tests are linked; run focused unit/integration/build-output selectors and verify they pass.
- [x] 3.2 Remove obsolete two-header, two-footer, old `Back` top-corner, emoji, and compact-control assertions only after the new shell replacements are linked; run focused render, contrast, detector, and a11y selectors and verify they pass.
- [x] 3.3 Update or remove legacy test harnesses and fixtures only when the inventory proves no active consumer remains; verify no test-maintenance or import errors occur.

## 4. State and interaction cleanup

- [x] 4.1 Replace old empty-first-visit assertions with explicit Clear/Remove empty-state tests and retain the seeded first-visit scenarios; verify storage, voting, and render tests pass.
- [x] 4.2 Remove browser-locale country expectations and row-clamped search expectations only after saved-region-or-CO and result-to-Back tests exist; verify integration and keyboard tests pass.
- [x] 4.3 Consolidate duplicate country, provider, seed, and Details fixtures by reuse or parameterization; verify AAA structure, scenario-title coverage, and test counts remain valid.
- [x] 4.4 Move any deterministic pure assertions from a browser level to an appropriate unit or integration level only when equivalent browser-specific behavior remains; verify `pnpm test:a11y` does not lose a UI state.

## 5. Post-cleanup verification

- [x] 5.1 Run the inventory again and verify there are zero `missing` active scenarios and every removal has a linked replacement.
- [x] 5.2 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify all levels pass after removal.
- [x] 5.3 Generate post-cleanup counts and durations and verify no test level grows without new active scenarios; fail the task if unrelated duplication or per-level overload remains.
- [x] 5.4 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 5.5 Run `pnpm build && pnpm exec impeccable detect dist` and verify build output and design detection pass.
- [x] 5.6 Run `pnpm exec openspec validate prune-obsolete-tests --strict` and verify strict validation passes.

## Workflow follow-up

- This MUST be the last behavior-line change applied before archive.
- Archive only after the post-removal full suite and replacement inventory are green.
- No runtime component, service, route, storage format, token, or user-facing copy SHALL be changed by this cleanup.
