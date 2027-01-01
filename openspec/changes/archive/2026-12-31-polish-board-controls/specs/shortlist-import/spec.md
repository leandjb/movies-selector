# Spec Delta

## MODIFIED Requirements

### Requirement: Board controls live in the navbar and hero control column
The page SHALL present global status, the Voters control, and the Show winner control in the sticky top status bar and SHALL present Add movies, selected-card actions, and Clear all in a symmetric sticky bottom command rail. The old hero control column MUST NOT remain. Import interactions SHALL open focused dialogs from the appropriate command control, and the voter count SHALL be adjusted directly in the top bar without a dialog.

#### Scenario: Navbar holds brand, count, pill, and reveal
- **WHEN** the page loads
- **THEN** the top bar shows the brand, board count, Voters control, and Show winner

#### Scenario: Hero column stacks the three controls
- **WHEN** the board renders
- **THEN** the old hero column is absent and the bottom rail shows Add movies, selected-card actions, and Clear all in equal-height zones

#### Scenario: Budget progress is visible
- **WHEN** the visitor activates More voters or Fewer voters in the top bar
- **THEN** the value updates in place, no dialog opens, and focus stays on the activated control

#### Scenario: Clear all sits at the board edge
- **WHEN** the board has movies
- **THEN** Clear all is visible as a red control in the bottom board zone

#### Scenario: Add opens as a dialog
- **WHEN** the visitor activates Add movies
- **THEN** the Add dialog opens with title search, Gist import, and direct-link entry choices

#### Scenario: Vote progress remains visible while the dialog is closed
- **WHEN** votes are allocated or returned
- **THEN** the top vote-status control updates its allocated and remaining count immediately
