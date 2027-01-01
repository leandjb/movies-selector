# Spec Delta

## MODIFIED Requirements

### Requirement: Visitor sets the number of votes (vote budget)
The top status bar SHALL include a Voters control where the visitor chooses an integer total from 1 through 16, with a default of 4. The total represents one vote per voter without identifying or tracking individual voters. The total allocated across all movies SHALL never exceed the chosen budget. No vote-budget dialog SHALL exist.

#### Scenario: Set the vote budget
- **WHEN** the visitor activates More voters or Fewer voters within 1 through 16
- **THEN** the available vote budget updates to that value

#### Scenario: Default budget
- **WHEN** no valid vote state exists for the browser
- **THEN** the initial vote budget is 4

#### Scenario: Allocation is capped by the budget
- **WHEN** the visitor tries to allocate more votes than the chosen budget allows
- **THEN** the extra vote is not applied and the total stays within the budget

#### Scenario: Lowering the budget previews excess votes
- **WHEN** the visitor lowers the voter count below the currently allocated total
- **THEN** no preview dialog opens
- **AND** the remaining-vote status reflects the new total immediately

#### Scenario: Lowering the budget trims excess votes
- **WHEN** the visitor applies a budget below the currently allocated total
- **THEN** excess allocations are removed until the total fits the new budget

#### Scenario: Migration copy uses the voter term
- **WHEN** restored vote state is migrated to the 1-16 range
- **THEN** the toast reads "Voters reset to 16 and extra votes were removed."
