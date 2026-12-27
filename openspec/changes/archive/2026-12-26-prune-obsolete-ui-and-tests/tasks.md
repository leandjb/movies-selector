# Tasks

## 1. Baseline and Requirement Inventory

- [x] 1.1 Run and record the pre-cleanup baseline for unit, integration, a11y/browser E2E, Compose smoke, build, type-check, strict OpenSpec, and Impeccable; verify every command is green.
- [x] 1.2 Create a requirement-to-test inventory across unit, integration, browser E2E, a11y, smoke, Compose, repository guards, fixtures, and support files; verify every active requirement maps to at least one automated scenario.
- [x] 1.3 List each obsolete UI or test candidate with its superseding requirement, replacement test, and cleanup command; verify no candidate without replacement coverage is approved for removal.

## 2. Obsolete UI Cleanup

- [x] 2.1 Remove dead footer, Attribution, Data credits, budget progress, visible Back, Links tab, panel metadata, poster, cast, and legacy renderer code only after their replacement scenarios pass; verify focused suites remain green after each removal group.
- [x] 2.2 Remove obsolete styles, selectors, controller branches, component imports, and unreachable event listeners; verify a build-output/search inventory finds no production reference to removed selectors or ids.
- [x] 2.3 Remove or update obsolete Impeccable recipes and ignores with recorded reasons; verify `pnpm exec impeccable detect dist` has zero unexplained findings.

## 3. Obsolete Test and Harness Cleanup

- [x] 3.1 Rewrite superseded tests before deletion so each old footer, progress, Back-button, Links-tab, poster, cast, and duplicate-field requirement is represented by the new expected absence or replacement behavior; verify the rewritten tests pass.
- [x] 3.2 Remove only obsolete unit, integration, a11y, browser E2E, smoke, Compose, fixture, and support assertions after the requirement inventory approves them; verify the inventory has no coverage gap.
- [x] 3.3 Remove duplicate helpers, dead mocks, obsolete maintenance scripts, and unused test configuration; verify the complete test suite still discovers all remaining levels.

## 4. Browser and Maintenance Cleanup

- [x] 4.1 Remove host Playwright install guidance, duplicate browser Docker targets, stale `1.66.1` references, and obsolete CI steps after the pinned `1.66.0-noble` path passes; verify repository and workflow guards pass.
- [x] 4.2 Remove stale package dependencies and update the lockfile only after dead-code and package-reference searches prove they are unused; verify a frozen Docker install succeeds.
- [x] 4.3 Update README and maintenance documentation to list only supported commands and active test levels; verify documentation command tests pass.

## 5. Final Inventory and Full Proof

- [x] 5.1 Re-run the requirement-to-test inventory and compare it with the baseline; verify no active behavior scenario disappeared and every removed artifact has replacement proof.
- [x] 5.2 Run `pnpm exec openspec validate prune-obsolete-ui-and-tests --strict` and all dependent strict validations; verify they pass.
- [x] 5.3 Run `pnpm exec astro check`, build, Impeccable detection, full unit suite, full integration suite, all Playwright 1.66.0 browser E2E/a11y suites, and Compose smoke suite; verify every command exits successfully.

## Workflow follow-up

- Archive this change last, after all four behavior and reference changes are complete.
- Verify the archived inventory and final suite before closing the five-change sequence.
