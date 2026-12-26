# Spec Delta

## MODIFIED Requirements

### Requirement: Visitor sets the number of votes (vote budget)
The page SHALL include a Vote Budget dialog where the visitor chooses an integer total from 1 through 16, with a default of 4. The interface SHALL explain that the total represents one vote per voter without identifying or tracking individual voters. The total allocated across all movies SHALL never exceed the chosen budget.

#### Scenario: Set the vote budget
- **WHEN** the visitor applies a new value from 1 through 16
- **THEN** the available vote budget updates to that value

#### Scenario: Default budget
- **WHEN** no valid vote state exists for the browser
- **THEN** the initial vote budget is 4

#### Scenario: Allocation is capped by the budget
- **WHEN** the visitor tries to allocate more votes than the chosen budget allows
- **THEN** the extra vote is not applied and the total stays within the budget

#### Scenario: Lowering the budget previews excess votes
- **WHEN** the visitor selects a budget below the currently allocated total
- **THEN** the dialog identifies how many votes will be removed before the visitor applies the change

#### Scenario: Lowering the budget trims excess votes
- **WHEN** the visitor applies a budget below the currently allocated total
- **THEN** excess allocations are removed until the total fits the new budget

### Requirement: Votes persist per browser
Votes and the vote budget SHALL persist across page reloads and browser sessions using local storage under the key `movieVotes.v1`, with no backend or user account. Vote state saved by compatible earlier versions SHALL be restored within the new 1-16 constraint. Background enrichment of a restored movie MUST NOT free, reset, or move its votes, including when enrichment fails.

#### Scenario: Votes survive a reload
- **WHEN** the visitor votes on movies and reloads the page
- **THEN** the migrated votes and resulting scores are restored

#### Scenario: Votes are per-browser
- **WHEN** a different browser loads the page
- **THEN** it starts with no votes from the first browser

#### Scenario: Votes saved by the previous version are restored
- **WHEN** the page loads compatible `movieVotes.v1` data with a budget from 1 through 16
- **THEN** the budget and every allocated vote are restored, and the missing-votes indicator reflects them from first paint

#### Scenario: Budget above the new maximum is migrated
- **WHEN** the page loads a legacy stored budget from 17 through 99
- **THEN** the budget is migrated to 16, excess allocated votes are trimmed, and a one-time notice explains the migration

#### Scenario: Invalid stored budget falls back to the default
- **WHEN** the stored budget is malformed, not an integer, or below 1
- **THEN** the budget falls back to 4 and valid allocations remain bounded by 4

#### Scenario: Failed enrichment keeps votes
- **WHEN** a restored ready movie holding votes fails background TMDB enrichment
- **THEN** the movie stays ready, keeps its votes, and the vote total is unchanged
