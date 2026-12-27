# Spec Delta

## ADDED Requirements

### Requirement: Search result failures preserve a useful focus
After a selected result cannot be added, the dialog SHALL keep focus within the search screen and SHALL return focus to the selected result after controls are re-enabled. The board and persisted shortlist SHALL remain unchanged for that failure.

#### Scenario: A result cannot be added
- **WHEN** the selected result has no addable IMDb identity, is duplicated, is blocked by a full board, is keyless, or fails to resolve
- **THEN** a plain-English status is announced and focus returns to that result

#### Scenario: Network resolution times out
- **WHEN** result identity resolution reaches its bounded timeout
- **THEN** the error is announced, the result is usable again, and focus remains in the result list

### Requirement: Result-list boundaries lead to Back
The title-search list SHALL connect its lower boundary to the visible Back action. Down from the last result SHALL focus Back, and Up from Back SHALL focus the last result.

#### Scenario: Six results reach Back
- **WHEN** six results are visible and the visitor presses Down from the sixth
- **THEN** focus moves to Back

#### Scenario: Eight results reach Back
- **WHEN** the maximum eight results are visible and the visitor presses Down from the eighth
- **THEN** focus moves to Back

### Requirement: Search keeps the bounded result model
Title search SHALL accept 2 through 60 characters, return at most eight valid candidates, and SHALL NOT paginate or create DOM rows beyond the bounded result set.

#### Scenario: Search results reach the cap
- **WHEN** TMDB returns more than eight valid candidates
- **THEN** the UI renders eight candidates and no unbounded continuation list

#### Scenario: Search is keyless
- **WHEN** no valid TMDB key is configured
- **THEN** no search request is sent, a plain-English unavailable state is shown, and other Add methods remain reachable

### Requirement: Search errors use plain English
Search, empty, duplicate, no-identity, full-board, and keyless messages SHALL explain the problem in short English and name a useful next step without exposing internal identifier or request terminology.

#### Scenario: A title lacks an addable identity
- **WHEN** a selected title cannot produce an addable identity
- **THEN** the status says the title cannot be added and asks the visitor to choose another result

#### Scenario: Search finds nothing
- **WHEN** a valid query returns no candidates
- **THEN** the status asks the visitor to try another name
