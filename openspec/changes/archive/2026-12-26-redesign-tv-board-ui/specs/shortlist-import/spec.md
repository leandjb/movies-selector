# Spec Delta

## MODIFIED Requirements

### Requirement: Remove a single movie from the board
The selected-card command rail SHALL provide a visible red `Remove` control with an accessible name identifying the selected movie. Activating it SHALL immediately remove only that movie and its votes without a confirmation dialog, persist the removal, and move focus to the next relevant card or Add movies.

#### Scenario: Remove control deletes only its card
- **WHEN** the visitor activates Remove for the selected card
- **THEN** that card is removed and the other cards and their votes remain unchanged

#### Scenario: Votes are freed
- **WHEN** a movie with allocated votes is removed
- **THEN** its votes are deleted and the remaining vote budget increases accordingly

#### Scenario: Removal persists across reload
- **WHEN** the visitor removes a movie and reloads the page
- **THEN** the movie and its votes remain removed

#### Scenario: Removed movie can be added again
- **WHEN** the visitor submits a valid title for a movie that was previously removed
- **THEN** a new card is created instead of being rejected as a duplicate

#### Scenario: Last removal restores the empty state
- **WHEN** the last card on the board is removed
- **THEN** the board shows its empty state and focus moves to Add movies

#### Scenario: Accessible remove control
- **WHEN** the selected-card command rail renders
- **THEN** Remove names the selected movie and is operable by keyboard and D-pad

### Requirement: Board controls live in the navbar and hero control column
The page SHALL present global status and the Show winner control in the sticky top status bar and SHALL present Add movies, selected-card actions, and Clear all in a symmetric sticky bottom command rail. The old hero control column MUST NOT remain; import and budget interactions SHALL open focused dialogs from the appropriate command or status control.

#### Scenario: Navbar holds brand, count, pill, and reveal
- **WHEN** the page loads
- **THEN** the top bar shows the brand, board count, vote status/budget control, and Show winner

#### Scenario: Hero column stacks the three controls
- **WHEN** the board renders
- **THEN** the old hero column is absent and the bottom rail shows Add movies, selected-card actions, and Clear all in equal-height zones

#### Scenario: Budget progress is visible
- **WHEN** the visitor activates the vote-status control in the top bar
- **THEN** the Vote Budget dialog opens and traps focus until it is dismissed

#### Scenario: Clear all sits at the board edge
- **WHEN** the board has movies
- **THEN** Clear all is visible as a red control in the bottom board zone

#### Scenario: Add opens as a dialog
- **WHEN** the visitor activates Add movies
- **THEN** the Add dialog opens with title search, Gist import, and direct-link entry choices

#### Scenario: Vote progress remains visible while the dialog is closed
- **WHEN** votes are allocated or returned
- **THEN** the top vote-status control updates its allocated and remaining count immediately

## ADDED Requirements

### Requirement: Clear all erases the board immediately
The visible red Clear all control SHALL remove every movie and allocated vote immediately without a confirmation dialog. The application SHALL announce the result and move focus to Add movies when the board becomes empty.

#### Scenario: Clear all erases everything
- **WHEN** the visitor activates Clear all
- **THEN** all cards and allocated votes are removed, persistence is cleared, and the empty state is shown

#### Scenario: Clear all restores valid focus
- **WHEN** Clear all empties the board
- **THEN** focus moves to Add movies rather than remaining on a removed action

#### Scenario: Clear all is inert on an empty board
- **WHEN** the board has no movies
- **THEN** Clear all is disabled and cannot mutate storage

## REMOVED Requirements

### Requirement: Clear all erases the board after confirmation
The page SHALL provide a "Clear all" control that opens a confirmation dialog before any data is destroyed. Confirming the dialog SHALL remove every movie card and the votes allocated to them. Dismissing the dialog (cancel button, Esc key, or activating the backdrop) SHALL leave the board unchanged. The dialog SHALL trap keyboard focus while open and restore focus to the "Clear all" control when closed.

**Reason**: The landscape command rail uses immediate destructive actions and the user explicitly selected no confirmation for Remove or Clear all.

**Migration**: Replace confirmation-dialog tests with immediate-clear, focus-return, persistence, and empty-state tests.

#### Scenario: Confirming erases everything
- **WHEN** the visitor activates "Clear all" and confirms the dialog
- **THEN** all movie cards and their votes are removed and the board shows its empty state

#### Scenario: Canceling keeps the board
- **WHEN** the visitor opens the confirmation dialog and dismisses it with cancel, Esc, or the backdrop
- **THEN** every movie card and its votes remain unchanged

#### Scenario: Clear all is inert on an empty board
- **WHEN** the board has no movies
- **THEN** the "Clear all" control is disabled
