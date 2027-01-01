# Spec Delta

## ADDED Requirements

### Requirement: Cleanup is the tenth and final dependency
`prune-obsolete-tests-and-docker-artifacts` SHALL be the last listed implementation change and SHALL start only after the preceding nine changes are archived or otherwise proven complete with their required automated commands. The cleanup change MUST own obsolete component, test, and Docker-artifact removal exclusively.

#### Scenario: Cleanup starts in order
- **WHEN** a contributor starts the final cleanup
- **THEN** every predecessor change in the approved sequence is complete and its focused suites are green

#### Scenario: Cleanup starts before its predecessor
- **WHEN** a predecessor change remains incomplete or failing
- **THEN** cleanup SHALL stop before removing files or Docker configuration

### Requirement: Cleanup decisions are automated and recorded
The guide SHALL require a before inventory, per-candidate superseding requirement, retained replacement proof, after inventory, and full post-removal command evidence for every removed test or Docker artifact. Human inspection SHALL NOT replace those automated gates.

#### Scenario: Removal decision is complete
- **WHEN** a candidate is removed
- **THEN** the maintenance record identifies its category, superseding requirement, replacement, focused command, and post-cleanup result

#### Scenario: Manual inspection is proposed alone
- **WHEN** a cleanup task depends only on reading files or manually opening a browser
- **THEN** the task is incomplete and SHALL add an automated inventory or verification command

### Requirement: Cleanup preserves English and AAA policy
All cleanup-authored documentation, configuration, scripts, and test bodies SHALL be English. Every retained, moved, or rewritten test SHALL use explicit Arrange, Act, and Assert phase comments, and every normative cleanup rule SHALL use RFC 2119 keywords consistently in uppercase.

#### Scenario: Cleanup adds a test
- **WHEN** cleanup adds or rewrites an automated test
- **THEN** its comments identify Arrange, Act, and Assert in order and its contract wording is English

#### Scenario: Cleanup documentation is checked
- **WHEN** repository guards inspect changed planning and contributor documentation
- **THEN** normative requirements use uppercase RFC 2119 keywords and no cleanup-specific non-English prose is introduced
