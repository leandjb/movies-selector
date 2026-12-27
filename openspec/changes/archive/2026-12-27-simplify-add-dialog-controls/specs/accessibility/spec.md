# Spec Delta

## ADDED Requirements

### Requirement: Add title search completes without pointer input
The Add title-search path SHALL be operable from the Add trigger through query entry, Search, results, result activation, cancellation, and focus return using keyboard or D-pad events.

#### Scenario: WebOS remote adds a search result
- **WHEN** a visitor uses the Add dialog, enters a valid query, searches, focuses a result, and activates Enter using remote-equivalent events
- **THEN** one valid title is added through the existing pipeline and the dialog closes with focus on the declared result target

#### Scenario: WebOS remote cancels search
- **WHEN** the visitor activates Back or Escape from a search screen
- **THEN** the previous screen receives focus and no board state changes

### Requirement: Search focus exits are visible and bounded
Loading, errors, results, and cancellation SHALL keep focus on a visible enabled control inside the Add dialog or on the valid return target outside it.

#### Scenario: Request fails
- **WHEN** a title search request fails before results render
- **THEN** Search or Retry remains the focused useful control and the failure is announced

