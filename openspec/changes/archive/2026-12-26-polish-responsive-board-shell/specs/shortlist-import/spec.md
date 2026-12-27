# Spec Delta

## ADDED Requirements

### Requirement: Add action reflects board capacity
The board-level `Add movies` action SHALL be enabled while fewer than nine cards exist and SHALL be disabled at exactly nine cards. The action SHALL keep the same position and dimensions while its state changes.

#### Scenario: Free capacity keeps Add enabled
- **WHEN** the board contains zero through eight cards
- **THEN** `Add movies` is enabled and can open the Add dialog

#### Scenario: Nine cards disable Add
- **WHEN** the ninth card is successfully added
- **THEN** `Add movies` becomes disabled
- **AND** pointer, keyboard, or D-pad activation cannot open the Add dialog

#### Scenario: Removing a card restores Add
- **WHEN** a ninth-card board returns to eight cards
- **THEN** `Add movies` becomes enabled without a reload
