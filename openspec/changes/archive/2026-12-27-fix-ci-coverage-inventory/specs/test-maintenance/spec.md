# Spec Delta

## MODIFIED Requirements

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
