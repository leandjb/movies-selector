# Tasks

## 1. Add failing coverage for the CI regressions

- [x] 1.1 Add Arrange/Act/Assert unit coverage that proves the cleanup guard fails when `openspec/changes/archive` is absent and the Docker test context must retain archived changes; verify the unit test is red before the fix.
- [x] 1.2 Add Arrange/Act/Assert Compose smoke coverage that inspects the built test image for `openspec/changes/archive/remove-obsolete-tests/tasks.md`; verify `pnpm test:compose` is red before the Docker context fix.
- [x] 1.3 Add or update scenario inventory mappings for the 12 reported spatial-navigation scenarios; verify `pnpm test:maintenance` remains red until every alias or test-title match is valid.

## 2. Restore archived OpenSpec context

- [x] 2.1 Remove `openspec/changes/archive` from `.dockerignore` and verify a test-image build contains the archive while dependencies, secrets, coverage output, and distribution output remain excluded.
- [x] 2.2 Make the cleanup repository guard tolerate a truly absent archive by failing with an explicit missing-context assertion rather than an `ENOENT`; verify `pnpm test:unit -- tests/unit/spec-coverage.test.ts` passes on the repaired tree.

## 3. Reconcile spatial scenario coverage

- [x] 3.1 Link the Add dialog scenarios for advanced choices, advanced route order, main D-pad movement, and main choice boundaries to the retained spatial integration test that proves them; verify the inventory reports no missing Add-dialog scenarios.
- [x] 3.2 Link the Details scenarios for Down, Up, Enter, body boundaries, source-action return, and preserved panel state to retained integration or accessibility tests that prove each behavior; verify the inventory reports no missing Details scenarios.
- [x] 3.3 Link readiness with one control identity to the retained DOM or integration test that proves exactly one winner control; verify the inventory reports no missing readiness scenario.
- [x] 3.4 Run `pnpm test:maintenance` and verify all 610 scenarios are linked, no stale aliases exist, and the command exits zero.

## 4. Integration and CI verification

- [x] 4.1 Run `pnpm test:unit` and `pnpm test:integration`; verify both commands exit zero.
- [x] 4.2 Run `pnpm test:a11y` or `docker compose run --rm browser-test`; verify the pinned Chromium accessibility suite exits zero.
- [x] 4.3 Run `pnpm test:compose`; verify the test image, archive context, preview, dev, and browser smoke scenarios pass.
- [x] 4.4 Run `pnpm exec openspec validate fix-ci-failure --strict`; verify the proposal and all delta specs are strict-valid.

## Workflow follow-up

- Run `/openspec-apply-change` to implement this change after the artifacts are reviewed.
