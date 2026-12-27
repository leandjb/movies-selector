# Spec Delta

## ADDED Requirements

### Requirement: Test cleanup uses a requirement-to-test inventory
Before any test removal, automation SHALL map active OpenSpec requirements and scenarios to unit, integration, and accessibility test locations. A candidate SHALL be removable only when its active scenario is absent, superseded, or covered by an explicit replacement.

#### Scenario: Inventory is complete
- **WHEN** the cleanup inventory runs after all behavior changes
- **THEN** every active scenario has at least one automated test location or the inventory fails

#### Scenario: A candidate lacks replacement coverage
- **WHEN** an obsolete-test candidate has no active replacement
- **THEN** the candidate remains and the cleanup task fails

### Requirement: Cleanup preserves coverage while reducing duplication
The final cleanup SHALL remove or merge redundant coverage without removing active scenarios. Pure logic and parser behavior SHALL remain at the lowest sufficient test level, while browser-only rendering, focus, contrast, and motion SHALL remain in the accessibility level.

#### Scenario: Coverage is superseded
- **WHEN** an old route or shell assertion duplicates a new panel or shell scenario
- **THEN** the old assertion MAY be removed after the inventory names its replacement

#### Scenario: A test belongs at a lower level
- **WHEN** a browser test duplicates deterministic module behavior already covered at unit or integration level
- **THEN** the browser case is consolidated or removed without dropping the browser-specific assertion

### Requirement: Per-level suite stays bounded
The cleanup SHALL record test counts and command duration for unit, integration, and accessibility before and after removal. It MUST NOT move unrelated slow scenarios into the browser level or leave duplicate fixtures that increase repeated setup work.

#### Scenario: Cleanup is measured
- **WHEN** the cleanup report compares before and after suite runs
- **THEN** active scenario coverage is unchanged or increased and per-level count/duration evidence is emitted

#### Scenario: A suite grows without new behavior
- **WHEN** a cleanup edit increases a test level's count or repeated fixture setup without new active scenarios
- **THEN** the cleanup gate fails until the work is deduplicated

### Requirement: Cleanup is the final verified change
Obsolete-test removal SHALL occur only after all preceding behavior changes pass their unit, integration, accessibility, build, detector, and strict OpenSpec checks. Cleanup completion MUST be proven again by the full suites after removal.

#### Scenario: Cleanup starts too early
- **WHEN** a predecessor behavior change is incomplete or failing
- **THEN** cleanup SHALL NOT remove tests

#### Scenario: Cleanup finishes
- **WHEN** final inventory and post-removal full-suite commands pass
- **THEN** obsolete tests are removed without manual verification or active-scenario loss
