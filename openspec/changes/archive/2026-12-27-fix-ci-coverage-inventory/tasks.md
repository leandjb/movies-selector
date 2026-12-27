# Tasks

## 1. Add failing inventory regression proof

- [x] 1.1 Add an Arrange/Act/Assert unit test proving a valid alias reconciles a differently titled retained test; run the focused `test-maintenance` test and observe the existing behavior is distinguishable from an invalid alias.
- [x] 1.2 Add an Arrange/Act/Assert unit test proving an unlinked active scenario exits non-zero and is named in both the JSON report and command diagnostics; run the focused test and observe the missing diagnostic assertion fail before implementation.
- [x] 1.3 Add an Arrange/Act/Assert unit test proving a stale alias exits non-zero and identifies the unresolved scenario and test target; run the focused test and observe the missing diagnostic assertion fail before implementation.

## 2. Prove archived-context behavior

- [x] 2.1 Add Compose smoke coverage proving the current test image retains the archived cleanup tasks; run the focused Compose test and verify the retained-context assertion passes with the existing image.
- [x] 2.2 Add Compose smoke coverage that removes archived context inside an isolated test container, runs the repository guard, expects non-zero status, and checks the output for the explicit missing-context message; run the focused test red before diagnostic improvements.
- [x] 2.3 Preserve nested stdout and stderr in Compose assertion failures so a failed `docker compose run --rm test` shows the guard cause; verify the updated Compose test output contains the inner failure diagnostic.

## 3. Repair inventory mappings and diagnostics

- [x] 3.1 Update the inventory command to print a concise failure summary of all missing scenarios and invalid aliases while preserving the JSON report and exit status; verify the regression tests from group 1 pass.
- [x] 3.2 Add explicit validated aliases for `Archived change context is available` and `Spatial scenario title is reconciled` to the retained tests that prove them; verify each target file and title exists.
- [x] 3.3 Add negative retained tests and aliases for `Missing archived context fails the guard` and `Unlinked scenario remains a failure`; verify each alias resolves and the complete inventory contains no missing scenarios or errors.
- [x] 3.4 Update the scenario-coverage unit assertion to include the generated report summary in a failing assertion; verify an intentionally broken temporary alias exposes the missing target instead of only process status 1.

## 4. Guard CI execution semantics

- [x] 4.1 Strengthen the CI workflow test to require `pnpm test:unit` before `pnpm test:integration` in the pinned Node job; verify the focused workflow test passes and rejects reversed or omitted commands.
- [x] 4.2 Run `pnpm test:unit` and verify all unit tests, including the maintenance inventory and CI workflow guards, exit zero.
- [x] 4.3 Run `pnpm test:integration` separately after the unit gate and verify all integration files pass.

## 5. Verify the complete release gates

- [x] 5.1 Run `pnpm test:maintenance` and verify the command reports zero missing scenarios, zero errors, and exits zero.
- [x] 5.2 Run `docker compose run --rm test` and `pnpm test:compose`; verify the Node test service and Compose smoke suite pass with retained archive diagnostics.
- [x] 5.3 Run `pnpm exec astro check`, `pnpm build`, and `pnpm exec impeccable detect dist`; verify type, build, and design-detector gates pass.
- [x] 5.4 Run `pnpm test:a11y` in the pinned Playwright container and verify the Chromium suite exits zero.
- [x] 5.5 Run `pnpm exec openspec validate fix-ci-coverage-inventory --strict`; verify the change and all deltas are strict-valid.

## Workflow follow-up

- Apply the change with `/openspec-apply-change` only after the planning artifacts are reviewed.
- Archive the completed change after all tracked tasks are proven by automated commands.
