# test-maintenance Specification

## Purpose
Defines how redundant or obsolete automated tests are identified, removed, consolidated, and verified after a superseding behavior change without reducing normative requirement coverage.

## Requirements

### Requirement: Redundant tests require evidence before removal
A test SHALL be considered redundant only when another retained test proves the same externally observable behavior through the same boundary and failure class, or when the asserted behavior is removed by an approved requirement change.

#### Scenario: Duplicate behavior is proven elsewhere
- **WHEN** two tests assert the same state transition, output, and accessibility boundary
- **THEN** maintainers may remove one after the retained test is identified in the cleanup record

#### Scenario: Similar setup is not sufficient evidence
- **WHEN** tests share fixtures or rendering setup but assert different requirements
- **THEN** neither test is removed merely because their arrangement is similar

### Requirement: Obsolete tests follow superseded requirements
A test SHALL be removed or rewritten only when its assertion maps to an intentionally removed or modified behavior in the completed OpenSpec changes.

#### Scenario: Old grid assertion is obsolete
- **WHEN** the horizontal carousel requirement replaces the vertical grid requirement
- **THEN** tests for the removed 3/2/1 grid behavior may be replaced by carousel and focus tests

#### Scenario: Active behavior lacks replacement proof
- **WHEN** a runtime behavior remains normative but no retained test covers it
- **THEN** the old test MUST remain or be replaced before cleanup is complete

### Requirement: Every retained test follows Arrange Act Assert
Every retained or rewritten Vitest test SHALL contain explicit `// Arrange`, `// Act`, and `// Assert` phase comments in that order.

#### Scenario: Retained test is checked
- **WHEN** a changed or retained test is inspected by the repository guard
- **THEN** all three phase comments are present in the expected order

#### Scenario: Helper-only setup remains out of test body
- **WHEN** reusable setup is moved into a fixture or helper
- **THEN** the test body still identifies its Arrange, Act, and Assert phases

### Requirement: Cleanup preserves automated coverage
The final cleanup SHALL verify unit, integration, accessibility, type, build, impeccable, and strict OpenSpec gates. Human visual review SHALL NOT substitute for a removed automated assertion. The requirement-to-test inventory SHALL link each retained scenario to at least one retained test through an exact title match or an explicit alias. When the inventory fails, it SHALL expose every missing scenario and invalid alias in its report and failure output.

#### Scenario: Focus behavior retains proof
- **WHEN** an obsolete click-focused test is removed
- **THEN** a retained or new automated keyboard/D-pad test proves the same normative behavior

#### Scenario: Design behavior retains proof
- **WHEN** old layout geometry tests are removed
- **THEN** new automated geometry, contrast, and detector tests prove the replacement layout

#### Scenario: Spatial scenario title is reconciled
- **WHEN** a spatial-navigation scenario is already proved by a retained integration or accessibility test but has a different test title
- **THEN** the inventory retains exact title matching or an explicit alias for that test
- **AND** the scenario is reported as covered instead of missing

#### Scenario: Unlinked scenario remains a failure
- **WHEN** a retained scenario has neither an exact title match nor a valid alias
- **THEN** the inventory reports the scenario as missing
- **AND** cleanup SHALL NOT proceed until replacement proof or a valid alias exists

#### Scenario: Inventory failure identifies missing coverage
- **WHEN** one or more active scenarios have neither an exact title match nor a valid alias
- **THEN** the inventory process exits non-zero
- **AND** its report and CI-visible failure output name every missing scenario

#### Scenario: Inventory failure identifies stale aliases
- **WHEN** an alias names a test file or title that is not retained
- **THEN** the inventory process exits non-zero
- **AND** its report and CI-visible failure output identify the scenario and alias target that could not be resolved

### Requirement: Cleanup is non-behavioral
The cleanup change SHALL not alter runtime behavior unless a pre-existing defect is exposed. Any required source change SHALL be separated into the earlier applicable feature change or a new change with its own proposal.

#### Scenario: Cleanup finds a defect
- **WHEN** a removed or consolidated test exposes an unplanned runtime defect
- **THEN** production code is not changed silently inside cleanup; the defect is tracked through a separate or earlier change

#### Scenario: Runtime output is unchanged
- **WHEN** cleanup is complete
- **THEN** all normative user-visible behavior is identical to the four completed predecessor changes

### Requirement: Cleanup is performed last
The test-maintenance audit SHALL run after foundations, TV board UI, title search, and watch availability have completed and their focused suites are green.

#### Scenario: Predecessor is incomplete
- **WHEN** an earlier behavior change is still unapplied or failing
- **THEN** final test removal is blocked

#### Scenario: All predecessors are complete
- **WHEN** the four predecessor changes are applied and passing
- **THEN** duplicate and obsolete tests may be removed with full-suite verification

### Requirement: Cleanup inventories every automated test level
The final cleanup inventory SHALL discover and classify tests, helpers, fixtures, projects, and scripts used by unit, integration, accessibility, regression assertions, Compose smoke, toolchain smoke, end-to-end, and live-smoke levels. Regression SHALL be treated as a logical classification even when its assertions remain in an existing physical level.

#### Scenario: Inventory covers every maintained level
- **WHEN** the maintenance inventory runs after all predecessor changes are complete
- **THEN** its report identifies the active coverage and removal candidates for every listed automated test level

#### Scenario: Regression is classified without a duplicate level
- **WHEN** an active regression assertion remains in a unit, integration, accessibility, or end-to-end file
- **THEN** the inventory records its regression classification and retained requirement without creating a duplicate test project

### Requirement: Removal records replaceable proof
Every removed or consolidated test SHALL map to a completed superseding requirement and to at least one retained test that proves the same active externally observable behavior through an adequate boundary. The inventory MUST fail before removal when either link is absent or stale.

#### Scenario: Replacement evidence is valid
- **WHEN** a removal candidate names a completed requirement and a retained exact test title or valid alias
- **THEN** the candidate may be removed after the focused replacement command passes

#### Scenario: Replacement evidence is stale
- **WHEN** the retained file, test title, alias, or requirement no longer resolves
- **THEN** the inventory exits non-zero and names every stale link

### Requirement: Every retained test remains AAA-compliant
Every retained, moved, or rewritten test body under `tests/` SHALL contain explicit `// Arrange`, `// Act`, and `// Assert` phases in that order. Refactoring or consolidation SHALL NOT bypass the automated AAA guard.

#### Scenario: Cleanup rewrites a test
- **WHEN** an obsolete or duplicated test is consolidated into another test body
- **THEN** the resulting test retains ordered Arrange, Act, and Assert comments and passes the AAA guard

#### Scenario: A phase is lost during cleanup
- **WHEN** a retained test lacks an ordered phase comment after cleanup
- **THEN** the test-maintenance gate fails and identifies the file, line, and test title

### Requirement: Cleanup preserves all active scenarios
The post-cleanup inventory SHALL cover every active OpenSpec scenario at an appropriate retained level. It SHALL fail if a scenario becomes unlinked, a removal has no replacement, a test level disappears without superseding evidence, or a requirement still depends on a deleted component.

#### Scenario: Active scenario remains covered
- **WHEN** cleanup removes duplicate assertions
- **THEN** every active scenario still resolves to retained automated coverage

#### Scenario: Active behavior depends on a removed component
- **WHEN** an active scenario still names or exercises a component selected for deletion
- **THEN** cleanup SHALL retain the component or fail until an approved predecessor change replaces that dependency
