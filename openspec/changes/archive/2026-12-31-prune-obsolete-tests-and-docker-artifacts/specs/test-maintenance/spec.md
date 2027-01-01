# Spec Delta

## ADDED Requirements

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
