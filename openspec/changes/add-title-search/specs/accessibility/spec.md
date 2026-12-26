# Spec Delta

## ADDED Requirements

### Requirement: Search dialog is keyboard and D-pad operable
The Add dialog search path SHALL be fully operable through keyboard and D-pad events, with the input, Search action, result rows, Back action, and Add outcome each reachable in deterministic order.

#### Scenario: Search flow uses arrow navigation
- **WHEN** a visitor completes title entry, receives results, moves Down, and activates Enter
- **THEN** the focused result is added through the existing board pipeline

#### Scenario: Search text owns arrow keys
- **WHEN** the title input is active
- **THEN** spatial navigation is suspended so arrow keys do not select a carousel card behind the dialog

### Requirement: Search state is announced
Loading, result count, empty, failure, duplicate, and successful-add states SHALL be exposed in an accessible live status without forcing focus away from the current control.

#### Scenario: Loading state is announced
- **WHEN** a search starts
- **THEN** an assistive-technology status announces that search is in progress

#### Scenario: Result count is announced
- **WHEN** search completes
- **THEN** the number of bounded results is announced and the first result becomes reachable

### Requirement: Search failure preserves focus
Search and identity-resolution errors SHALL leave focus on a useful control within the dialog and SHALL restore focus to the Add trigger after the dialog closes.

#### Scenario: Search request fails
- **WHEN** TMDB returns an error
- **THEN** focus remains on the Search or Retry control and the board is unchanged

#### Scenario: Dialog returns after add
- **WHEN** a result is added and the dialog closes
- **THEN** focus returns to the newly selected card or the Add trigger according to the documented result state
