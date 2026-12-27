# Spec Delta

## ADDED Requirements

### Requirement: Vote budget is controlled from the top bar
The vote budget SHALL be adjustable directly from the top sticky bar without opening a modal. Its value, remaining count, and allocation progress SHALL update immediately while the same 1-16 budget constraints and trimming behavior remain in force.

#### Scenario: Budget changes in the top bar
- **WHEN** the visitor activates Fewer or More in the top bar
- **THEN** the displayed budget and remaining-vote region update immediately
- **AND** the existing budget range and excess-vote trimming rules remain applied

#### Scenario: No budget modal is required
- **WHEN** the visitor changes the budget
- **THEN** no vote-budget dialog opens
- **AND** focus remains on the activated budget control

### Requirement: Remaining-vote status and reveal action share one stable slot
The top bar SHALL reserve one fixed-size region for vote readiness. While votes remain, the region SHALL show a passive remaining-vote chip; at full allocation, the same region SHALL show an enabled `Show winner` button.

#### Scenario: Votes remain
- **WHEN** one or more votes are unallocated
- **THEN** the readiness slot shows `X votes left`
- **AND** the slot does not expose a winner action

#### Scenario: Full allocation enables reveal
- **WHEN** the last available vote is allocated to a loaded movie
- **THEN** the readiness slot changes to `Show winner`
- **AND** the slot dimensions do not change

#### Scenario: A vote is returned after readiness
- **WHEN** a vote is removed after the budget was fully allocated
- **THEN** the winner action is replaced by the remaining-vote chip
- **AND** the live status announces the new remaining count

### Requirement: Readiness changes preserve focus
Changing from remaining-vote status to `Show winner` SHALL NOT move focus automatically. The vote control that caused the change SHALL remain focused, and the winner action SHALL become reachable through the normal top-bar keyboard and D-pad order.

#### Scenario: Last vote is assigned by keyboard
- **WHEN** a keyboard user assigns the last vote
- **THEN** focus remains on the vote control
- **AND** a live region announces that `Show winner` is ready

#### Scenario: Winner is reachable after completion
- **WHEN** the visitor navigates from the completed voting controls
- **THEN** the winner action is reachable with visible focus and Enter activation
