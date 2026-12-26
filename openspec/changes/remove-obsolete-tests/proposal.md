
# Proposal

## Why

The planned UI, limits, search, and Details changes will supersede several existing assertions and fixtures. Leaving redundant or implementation-specific tests would increase suite time and make legitimate refactors fail for obsolete reasons.

## What Changes

- Audit unit, integration, accessibility, and repository-guard tests after the four feature changes are applied.
- Remove duplicate tests that prove the same externally observable behavior through the same state transition and boundary.
- Remove or rewrite obsolete assertions tied to the old vertical grid, hero control column, 3/2/1 layout, per-card vote controls, separate Details page-only behavior, 99-vote maximum, and confirmation-based Clear all.
- Preserve focused tests for every normative scenario, failure path, security bound, accessibility state, and compatibility migration.
- Consolidate shared fixtures and test helpers without creating broad catch-all tests.
- Require every retained test body to contain explicit `Arrange`, `Act`, and `Assert` comments.
- Verify that removed tests are not the only proof for a requirement by running focused suites, the full Vitest suite, type checking, build, accessibility audit, and impeccable detection.
- This change SHALL NOT change runtime behavior.

## Capabilities

### New Capabilities
- `test-maintenance`: A repository contract for identifying, removing, consolidating, and verifying redundant or obsolete automated tests without reducing normative coverage.

### Modified Capabilities
- `agent-guidelines`: The TDD contract SHALL require redundant or obsolete tests to be removed in a dedicated final cleanup after behavior supersession, with automated proof that every retained requirement still has coverage.

## Impact

This change SHALL affect `tests/unit/`, `tests/integration/`, `tests/a11y/`, shared test support, and guard tests only, unless test cleanup exposes an actual source defect. It SHALL be applied last, after the foundations, TV board shell, title search, and watch panel changes are complete.
