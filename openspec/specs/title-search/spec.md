# title-search Specification

## Purpose
Lets PC and TV visitors find movie or TV titles by name when clipboard or direct-link input is unavailable, while keeping requests, results, identity resolution, and focus behavior bounded.

## Requirements

### Requirement: Title search query is bounded and intentional
The Add movies search field SHALL accept at most 60 characters. The application SHALL submit only after the visitor requests search and the normalized query contains at least two characters.

#### Scenario: Search query is accepted
- **WHEN** the visitor submits a query from 2 through 60 characters
- **THEN** one search request may start and the query is shown in the dialog

#### Scenario: Query is too short
- **WHEN** the query has fewer than two non-whitespace characters
- **THEN** no network request starts and the field explains the minimum

#### Scenario: Query exceeds the limit
- **WHEN** the field receives more than 60 characters
- **THEN** the application prevents or rejects the excess and the board remains unchanged

### Requirement: Search results cover movies and TV without fabrication
TMDB title search SHALL return bounded, normalized movie and TV candidates. Each candidate SHALL contain a media type, TMDB id, title, optional year, poster, and score, and malformed records SHALL be omitted rather than invented.

#### Scenario: Mixed results normalize
- **WHEN** TMDB returns movie and TV results
- **THEN** each valid result keeps its media type and normalized display fields

#### Scenario: Malformed result is omitted
- **WHEN** a result lacks a valid TMDB id or title
- **THEN** the result is not rendered and no placeholder is treated as a selectable title

### Requirement: Result count is bounded
The search controller SHALL expose at most eight ranked results to the UI and SHALL stop mapping or rendering excess entries.

#### Scenario: TMDB returns many matches
- **WHEN** the response contains more than eight valid results
- **THEN** exactly eight or fewer candidates reach the result list

#### Scenario: No matches remain
- **WHEN** the response has no valid candidates
- **THEN** the dialog shows an explicit no-results state without creating DOM placeholders

### Requirement: Only the latest search may update the dialog
Starting a new query SHALL cancel or invalidate the previous request. A stale response MUST NOT replace the latest loading, result, empty, or error state.

#### Scenario: Query changes during request
- **WHEN** a second query is submitted while the first is active
- **THEN** the first response is ignored or aborted and only the second query may update the results

#### Scenario: Dialog closes during request
- **WHEN** the visitor closes Search while a request is active
- **THEN** the request is canceled or its response is ignored and no focus or board state changes later

### Requirement: Selection resolves to the existing board identity
Activating a search result SHALL resolve its TMDB media type and id to an IMDb id before using the existing board add pipeline. A result with no valid IMDb id SHALL remain unadded and SHALL explain the failure.

#### Scenario: Search result resolves
- **WHEN** a selected movie or TV result has a valid IMDb id
- **THEN** the existing board pipeline adds that IMDb identity once and enqueues normal metadata hydration

#### Scenario: Search result is a duplicate
- **WHEN** the selected result resolves to a movie already on the board
- **THEN** no second card is created and the duplicate outcome is announced

#### Scenario: Search result has no IMDb id
- **WHEN** a selected TMDB result has no usable external IMDb id
- **THEN** no card is added and the dialog remains available with a specific error

### Requirement: Search failures are explicit and non-destructive
Search or identity resolution failure SHALL NOT mutate board, vote, or persistence state. Keyless builds SHALL explain that TMDB search is unavailable while preserving direct IMDb links and Gist import.

#### Scenario: TMDB request fails
- **WHEN** TMDB returns an error, timeout, or oversized response
- **THEN** the dialog shows a retryable search error and the board remains unchanged

#### Scenario: Build has no TMDB key
- **WHEN** search is opened in a keyless build
- **THEN** search reports unavailability and direct link/Gist options remain reachable

### Requirement: Search list is D-pad operable
The result list SHALL use one full-row focus target per result. Up and Down SHALL move selection, Enter SHALL add the focused result, and Back SHALL return to query entry without activating a result.

#### Scenario: Result navigation
- **WHEN** search results are visible and Down is activated
- **THEN** focus moves to the next result with a visible focus indicator

#### Scenario: Result activation
- **WHEN** Enter is activated on a focused valid result
- **THEN** selection resolution starts once and duplicate activation does not schedule parallel additions

### Requirement: LG WebOS remote keys traverse title search
The Add title-search flow SHALL recognize standardized arrow, Enter, Escape, and Back names plus LG WebOS legacy numeric representations for Up 38, Down 40, Left 37, Right 39, Enter 13, and Back 461. Each recognized key SHALL perform the same transition as its standardized representation.

#### Scenario: WebOS Enter advances
- **WHEN** the LG WebOS remote emits numeric Enter from the focused Search action
- **THEN** the title search starts once and focus remains on a visible dialog control

#### Scenario: WebOS directional keys traverse results
- **WHEN** search results are visible and the LG WebOS remote emits numeric Down or Up
- **THEN** focus moves to the adjacent result without returning to the board behind the dialog

#### Scenario: WebOS Back returns one level
- **WHEN** the LG WebOS remote emits numeric Back while a search result owns focus
- **THEN** the dialog cancels or leaves the result level according to the current screen and does not add the result

### Requirement: Text editing owns remote directional keys
While the title field is editing, Up and Down SHALL remain owned by text entry and SHALL NOT be used for spatial result navigation unless the browser leaves or ends editing.

#### Scenario: Query remains editable
- **WHEN** the title input owns focus and the remote emits directional keys
- **THEN** the dialog does not move focus to a result and the query field remains active
