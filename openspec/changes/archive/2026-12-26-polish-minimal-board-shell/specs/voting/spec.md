# Spec Delta

## ADDED Requirements

### Requirement: Budget presentation no longer uses a progress bar
The vote-budget controls SHALL communicate the current budget through the visible value and remaining-vote readiness state. The page SHALL NOT expose a budget progressbar or a fill element for votes given.

#### Scenario: Budget changes without a progress element
- **WHEN** a visitor increments or decrements the vote budget
- **THEN** the numeric value and remaining-vote state update without creating a progressbar or fill node

### Requirement: Winner readiness remains derived and D-pad reachable
Winner readiness SHALL continue to derive from the allocated total and available loaded movies, but the actionable state SHALL be reachable through the board D-pad route without changing focus ownership automatically.

#### Scenario: Last vote keeps vote-control focus
- **WHEN** a visitor assigns the final vote with Enter or D-pad activation
- **THEN** focus remains on the vote control, readiness is announced, and `Show winner` becomes reachable

#### Scenario: Readiness is incomplete
- **WHEN** votes remain unallocated
- **THEN** the winner action is absent from the focus path and no reveal can occur
