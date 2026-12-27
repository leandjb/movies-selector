# Spec Delta

## MODIFIED Requirements

### Requirement: Test service runs the automated suite
The `test` service MUST run the project's full default automated test suite and MUST exit with the suite's exit status. Its build context SHALL include archived completed OpenSpec changes used by repository guards.

#### Scenario: Passing suite exits zero
- **WHEN** `docker compose run --rm test` runs against a tree whose tests pass
- **THEN** the command exits with status 0

#### Scenario: Failing suite exits non-zero
- **WHEN** `docker compose run --rm test` runs and at least one test fails
- **THEN** the command exits with a non-zero status

#### Scenario: Archived change context is available
- **WHEN** the test image build context is prepared
- **THEN** archived completed OpenSpec changes remain available to repository guards
- **AND** host dependencies, secrets, coverage output, and distribution output remain excluded

#### Scenario: Missing archived context fails the guard
- **WHEN** the Docker test context omits completed archived changes required by a repository guard
- **THEN** the test-maintenance guard reports the missing context
- **AND** the Docker test service exits non-zero
