# Spec Delta

## ADDED Requirements

### Requirement: Add dialog hierarchy is keyboard and D-pad operable
Every first-level choice, advanced route, form, result, and Back action SHALL be reachable with keyboard and D-pad equivalents. Enter SHALL activate, Escape SHALL close the dialog, and Back SHALL return one level.

#### Scenario: Main choices use spatial navigation
- **WHEN** a keyboard or D-pad user opens Add movies
- **THEN** Up and Down or Tab move between Search by title and Advanced imports
- **AND** Enter opens the focused branch with visible focus

#### Scenario: Advanced Back returns one level
- **WHEN** the visitor activates Back inside an advanced route
- **THEN** focus returns to Advanced imports on the prior level
- **AND** the dialog remains open

#### Scenario: Close restores the trigger
- **WHEN** the visitor closes Add movies from any level
- **THEN** the dialog closes
- **AND** focus returns to `#add-movies`

### Requirement: Add dialog reports bounded async states honestly
Search, username discovery, and direct Gist loading SHALL expose loading, empty, failure, duplicate, full-board, and successful-result states through accessible status text without losing the active focus location.

#### Scenario: Async loading is announced
- **WHEN** search or import work starts
- **THEN** a polite live region announces the loading state
- **AND** the focused input or action remains stable

#### Scenario: Empty or failed state is reachable
- **WHEN** an advanced flow returns no importable items or fails
- **THEN** the visitor receives a plain-English status and a visible recovery action
- **AND** the focus path can return to the prior level

### Requirement: Add result areas remain internally bounded
Search results and Gist picklists SHALL scroll inside the dialog rather than moving header, Close, or Back outside the viewport. Focused results SHALL remain visible and reachable.

#### Scenario: Long result list scrolls inside dialog
- **WHEN** a search or username flow renders more results than fit
- **THEN** only the result region scrolls
- **AND** Close and the relevant Back action remain visible

#### Scenario: Focused result remains visible
- **WHEN** D-pad navigation reaches a result near a scroll boundary
- **THEN** the result is scrolled into view
- **AND** its focus indicator remains visible
