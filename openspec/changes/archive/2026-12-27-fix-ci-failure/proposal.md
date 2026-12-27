# Proposal

## Why

The latest push to `dev` fails CI because the test-maintenance guard reports 12 spatial-navigation scenarios as uncovered and the Docker test context omits archived OpenSpec changes used by cleanup guards.

The fix is needed now because the CI and Compose gates are the release barrier for unit, integration, accessibility, and test-maintenance verification.

## What Changes

- Restore archived OpenSpec changes to the Docker build context while keeping host dependencies, secrets, and generated output excluded.
- Reconcile the requirement-to-test inventory with the existing spatial-navigation integration and accessibility coverage.
- Add aliases or more precise test titles only where a test already proves the scenario and exact title matching is insufficient.
- Strengthen the Docker guard so it does not pass when archived change metadata is absent.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dev-environment`: The test service must receive the complete repository context required by repository guards, including archived completed OpenSpec changes.
- `test-maintenance`: The requirement inventory must report all retained spatial-navigation scenarios as covered by retained tests without weakening missing-scenario detection.

## Impact

- `.dockerignore`
- `tests/maintenance/aliases.json` or equivalent retained test titles
- Unit and Compose smoke tests that guard Docker context and scenario coverage
- No application runtime behavior or UI copy
