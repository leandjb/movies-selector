# Spec Delta

## MODIFIED Requirements

### Requirement: Cleanup preserves automated coverage
The final cleanup SHALL verify unit, integration, accessibility, type, build, impeccable, and strict OpenSpec gates. Human visual review SHALL NOT substitute for a removed automated assertion. The requirement-to-test inventory SHALL link each retained scenario to at least one retained test through an exact title match or an explicit alias.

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
