# Spec Delta

## ADDED Requirements

### Requirement: Guide mandates final obsolete-test cleanup
The root guide SHALL require a final cleanup pass after coordinated behavior changes to remove tests that are duplicated or obsolete only when the normative requirement that they prove has moved or been removed.

#### Scenario: Cleanup rule is stated
- **WHEN** the automated repository guard reads the Test-Driven Development section
- **THEN** it finds a rule requiring evidence-based removal of obsolete tests after predecessor changes

#### Scenario: Cleanup cannot remove the only proof
- **WHEN** no retained automated test proves a still-active requirement
- **THEN** the cleanup fails and a replacement test MUST be retained or added

### Requirement: Guide mandates AAA phase preservation during cleanup
The root guide SHALL require every retained, consolidated, or rewritten Vitest test to keep explicit Arrange, Act, Assert comments and automated verification of that structure.

#### Scenario: Cleanup guard is stated
- **WHEN** the Test-Driven Development rules are checked
- **THEN** they mention Arrange, Act, Assert and prohibit test cleanup without automated full-suite proof
