# Proposal

## Why

CI still fails on `dev` because the test-maintenance inventory cannot link four active scenarios to retained automated proof. The job name obscures the failure: `unit-integration` stops during the unit guard, while the integration suite never starts and no direct diagnostic identifies the missing mappings in CI.

The change is needed now because the previous CI fix added aliases and a Compose assertion without covering every requirement introduced by that change, leaving the repository's own release gates red.

## What Changes

- Reconcile the four missing OpenSpec scenarios with retained tests that prove their required behavior through exact titles or explicit, validated aliases.
- Add regression proof that the inventory reports missing scenarios and invalid aliases as actionable failures.
- Make the CI guard's failure output expose missing scenarios and alias errors instead of only returning a non-zero status.
- Verify the existing `unit-integration` workflow reaches `pnpm test:integration` after the unit guard is green without changing the Node, pnpm, Playwright, or Corepack versions.
- Keep missing archived-context and Compose-service failures visible instead of masking them with coverage-only fixes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dev-environment`: The automated environment checks MUST prove that archived context is available to repository guards and that its absence makes the Docker test service fail.
- `test-maintenance`: The scenario inventory MUST link every active requirement to retained proof and MUST emit the missing scenarios or invalid aliases that caused a failure.

## Impact

- `tests/maintenance/aliases.json`
- Unit tests for scenario inventory, alias validation, and archived-context guards
- Compose smoke assertions for the test service and its failure output
- CI workflow assertions that preserve the unit-to-integration execution contract
- Test-maintenance and dev-environment delta specifications
- No application runtime behavior, UI copy, dependencies, package-manager versions, or network behavior
