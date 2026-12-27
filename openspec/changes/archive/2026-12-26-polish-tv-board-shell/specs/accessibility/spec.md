# Spec Delta

## ADDED Requirements

### Requirement: Vote readiness remains accessible in both states
The passive remaining-votes state SHALL be announced through a live status region, and the completed state SHALL expose a keyboard- and D-pad-operable button. Focusing a vote control MUST remain stable when readiness changes.

#### Scenario: The last vote is allocated by keyboard
- **WHEN** a keyboard user assigns the last vote
- **THEN** focus remains on a valid vote control and a live message announces that `Show winner` is ready

#### Scenario: Winner becomes reachable
- **WHEN** readiness is complete
- **THEN** keyboard and D-pad navigation can reach and activate the winner button with a visible focus indicator

### Requirement: Readiness state preserves contrast
The incomplete and complete states SHALL meet WCAG 2.2 AA contrast over the rendered glass background. The incomplete state MUST NOT use low opacity to create the subdued treatment.

#### Scenario: Incomplete state contrast is measured
- **WHEN** pixel-sampled contrast checks inspect the remaining-votes state
- **THEN** normal text and non-text boundaries meet the applicable AA threshold

#### Scenario: Complete state contrast is measured
- **WHEN** the gold winner action and focus outline render
- **THEN** text and the focus indicator meet the applicable AA threshold
